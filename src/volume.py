import numpy as np,sys,pickle,time
from common import *; from keys import outline,K
from skimage.measure import marching_cubes
import fast_simplification
MODELS=sys.argv[1]
t0=time.time()
P,F,UV,_=body_mesh(MODELS+'/angus.glb')
# ---- skin signed distance by parity along z
nx,ny,nz=N; zfull=np.arange(-0.48,0.4801,H); 
cross=[[] for _ in range(nx*ny)]
T=P[F]
for tri in T:
    a,b,c=tri; lo=np.ceil((tri.min(0)[:2]-O[:2])/H).astype(int); hi=np.floor((tri.max(0)[:2]-O[:2])/H).astype(int)
    lo=np.maximum(lo,0); hi=np.minimum(hi,[nx-1,ny-1])
    if (hi<lo).any(): continue
    X,Y=np.meshgrid(O[0]+H*np.arange(lo[0],hi[0]+1)+1e-7,O[1]+H*np.arange(lo[1],hi[1]+1)+1e-7,indexing='ij')
    den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(den)<1e-14: continue
    l1=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den; l2=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den; l3=1-l1-l2
    m=(l1>=0)&(l2>=0)&(l3>=0)
    if m.any():
        Z=l1*a[2]+l2*b[2]+l3*c[2]
        for i,j in zip(*np.nonzero(m)): cross[(lo[0]+i)*ny+lo[1]+j].append(Z[i,j])
occ=np.zeros((nx,ny,len(zfull)),bool)
for k,c in enumerate(cross):
    if len(c)>1:
        c=np.sort(c); occ[k//ny,k%ny]=(np.searchsorted(c,zfull)%2)==1
occ|=occ[:,:,::-1]
sd=(ndi.distance_transform_edt(~occ)-ndi.distance_transform_edt(occ))*H
sd=ndi.gaussian_filter(sd,.9); k0=int(round((O[2]-zfull[0])/H)); SK=sd[:,:,k0:k0+nz].astype(np.float32)   # <0 inside; z idx aligned
z0=zfull[k0]; print('skin',time.time()-t0, 'zoff',z0-O[2]); O[2]=z0
DEP=-SK
Xg,Yg,Zg=[ax(i) for i in range(3)]
XX,YY=np.meshgrid(Xg,Yg,indexing='ij')
# ---- rib cage: superelliptic loft
def halfw(x,y):  # skin half width at (x,y)
    i=int(round((x-O[0])/H)); j=int(round((y-O[1])/H)); r=np.nonzero(SK[i,j]<0)[0]; return Zg[r[-1]] if len(r) else 0
CG=np.array([ # X, halfwidth, ylow, yhigh
 [.66,.05,.06,.33],[.60,.085,-.03,.34],[.52,.125,-.11,.365],[.42,.175,-.165,.385],[.32,.225,-.19,.395],[.22,.268,-.195,.40],[.12,.298,-.19,.405],[.02,.315,-.18,.41],[-.08,.318,-.17,.413],[-.18,.31,-.16,.415],[-.32,.29,-.15,.415]])
def cage_par(x): return [np.interp(x,CG[::-1,0],CG[::-1,k]) for k in (1,2,3)]
w,yl,yh=cage_par(Xg); cy=(yl+yh)/2; hh=(yh-yl)/2
yy=(Yg[None,:]-cy[:,None])/hh[:,None]; ex=2.25
rho=(np.abs(yy)[:,:,None]**ex+np.abs(Zg[None,None,:]/w[:,None,None])**ex)**(1/ex)
CAGE=((rho-1)*np.minimum(w,hh)[:,None,None]).astype(np.float32)
g=np.gradient(CAGE,H); gm=np.sqrt(sum(a*a for a in g)); CAGE=CAGE/np.clip(gm,.35,3)
for x in (.4,.3,.2,.1,0,-.1,-.3): print('X%.1f skin %.3f cage %.3f'%(x,halfw(x,.1),cage_par(x)[0]))
# ---- parts
parts={}
def crop(lo,hi):
    a=np.clip(np.floor((np.array(lo)-O)/H).astype(int)-3,0,N-4); b=np.clip(np.ceil((np.array(hi)-O)/H).astype(int)+4,a+3,N); return tuple(slice(i,j) for i,j in zip(a,b))
def add(name,sl,f,pr=0,fib=(1,0,0),tris=3000,gap=.0045,sm=.9): parts[name]=dict(sl=sl,f=f.astype(np.float32),pr=pr,fib=fib,tris=tris,gap=gap,sm=sm)
def patch(name,poly,d=(.012,.06),z=None,cage=None,k=.028,**kw):
    C=chaikin(poly); lo=C.min(0)-.01; hi=C.max(0)+.01; zr=(0,.46) if z is None else z
    sl=crop((*lo,max(0,zr[0]-.01)),(*hi,min(.47,zr[1]+.01)))
    s=poly_sdf(C,XX[sl[:2]],YY[sl[:2]])[:,:,None]*np.ones((1,1,sl[2].stop-sl[2].start)); D=DEP[sl]; Z=Zg[sl[2]][None,None,:]
    lat=d[0]-D
    if d[1] is not None: lat=smax(lat,D-d[1],k*.6)
    if z is not None: lat=smax(lat,np.maximum(z[0]-Z,Z-z[1]),k*.6)
    if cage is not None:
        c=CAGE[sl]; 
        if cage[0] is not None: lat=smax(lat,cage[0]-c,.006)
        if cage[1] is not None: lat=smax(lat,c-cage[1],k*.5)
    add(name,sl,np.maximum(smax(s,lat,k),.0025-Z),**kw)
def sweep(name,pts,rad,up=(0,0,1),d0=.012,cage=None,n=160,**kw):
    pts=np.array(pts,float); rad=np.array(rad,float); m=len(pts); u=np.linspace(0,m-1,n)
    from scipy.interpolate import CubicSpline
    C=CubicSpline(np.arange(m),pts)(u) if m>2 else np.stack([np.interp(u,range(m),pts[:,i]) for i in range(3)],1)
    R=np.stack([np.interp(u,range(m),rad[:,i]) for i in range(2)],1); rm=R.max()
    T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    U=np.array(up,float)[None]-(T@np.array(up,float))[:,None]*T; U/=np.linalg.norm(U,axis=1)[:,None]; V=np.cross(T,U)
    sl=crop(C.min(0)-rm-.01,C.max(0)+rm+.01); G=np.stack(np.meshgrid(*[ax(i,sl[i].start,sl[i].stop) for i in range(3)],indexing='ij'),-1)
    _,ix=cKDTree(C).query(G.reshape(-1,3)); dlt=G.reshape(-1,3)-C[ix]; r=R[ix]
    a=(dlt*U[ix]).sum(1); b=(dlt*V[ix]).sum(1); c=(dlt*T[ix]).sum(1); mn=r.min(1)
    q=np.sqrt((a/r[:,0])**2+(b/r[:,1])**2+(c/np.maximum(mn,.006))**2); f=((q-1)*mn).reshape(G.shape[:3])
    f=smax(f,d0-DEP[sl],.012)
    if cage is not None:
        cg=CAGE[sl]; f=np.maximum(f,cage[0]-cg) if cage[0] is not None else f; f=np.maximum(f,cg-cage[1]) if len(cage)>1 else f
    fib=tuple((C[-1]-C[0])/np.linalg.norm(C[-1]-C[0]))
    add(name,sl,np.maximum(f,.0025-G[...,2]),**{'fib':fib,**kw})
def loft(name,key,s0,s1,**kw):
    x1,x0=Xs(s0),Xs(s1); ps=[outline(key,s) for s in np.linspace(max(s0,min(K[key])),min(s1,max(K[key])),20)]; A=np.vstack([p for p in ps if p is not None])/100
    ys=[Y0(s0),Y0(s1)]; sl=crop((x0-.01,min(ys)+A[:,1].min()-.02,0),(x1+.01,max(ys)+A[:,1].max()+.02,A[:,0].max()+.015))
    xs=ax(0,sl[0].start,sl[0].stop); y=ax(1,sl[1].start,sl[1].stop); z=ax(2,sl[2].start,sl[2].stop); f=np.full((len(xs),len(y),len(z)),.05)
    lo,hi=min(K[key]),max(K[key]); ZZ,YYy=np.meshgrid(z,y); 
    for i,x in enumerate(xs):
        s=float(sX(x)); sc=np.clip(s,lo,hi); pol=outline(key,sc)/100
        cut=max(x-x1,x0-x); end=max((lo-s),(s-hi),0)*.05
        f[i]=np.maximum(poly_sdf(pol,ZZ,YYy-Y0(s))+end,cut)
    add(name,sl,np.maximum(f,.008-DEP[sl]),**{'gap':.003,'pr':.012,'sm':.7,**kw})
exec(open('parts.py').read())
# ---- competition
print('fields',len(parts),time.time()-t0)
m1=np.full(N,9,np.float32); m2=np.full(N,9,np.float32); arg=np.full(N,-1,np.int16)
for i,(n,p) in enumerate(parts.items()):
    g=p['f']-p['pr']; a=m1[p['sl']]; b=m2[p['sl']]; q=arg[p['sl']]
    win=g<a; b[:]=np.where(win,a,np.minimum(b,g)); q[win]=i; a[:]=np.where(win,g,a)
out={}
for i,(n,p) in enumerate(parts.items()):
    g=p['f']-p['pr']; o=np.where(arg[p['sl']]==i,m2[p['sl']],m1[p['sl']]); f=np.maximum(p['f'],(g-o)/2+p['gap']/2)
    f=ndi.gaussian_filter(f,p['sm']); f=np.pad(f,1,constant_values=.05)
    lab,c=ndi.label(f<0)
    if c==0: print('EMPTY',n); continue
    if c>1:
        sz=ndi.sum(np.ones_like(lab),lab,range(1,c+1)); keep=1+np.nonzero(sz>max(sz)*p.get('keep',.25))[0]; f=np.where((lab>0)&~np.isin(lab,keep),.01,f)
    v,fc,_,_=marching_cubes(f,0); vol=(f<0).sum()*H**3
    v=v.astype(np.float32); fc=fc[:,::-1]
    if len(fc)>p['tris']: v,fc=fast_simplification.simplify(v.astype(np.float32),fc.astype(np.int32),target_reduction=1-p['tris']/len(fc))
    st=np.array([s.start for s in p['sl']]); v=(v-1+st)*H+O
    out[n]=dict(v=v,f=fc,fib=p['fib'],vol=vol); print('%-14s v%5d f%5d  %.2f L  c%s'%(n,len(v),len(fc),vol*1000,np.round(v.mean(0),2)))
pickle.dump(out,open('parts.pkl','wb')); np.savez('fields.npz',O=O,CG=CG)
# cage/skin samples for bones
np.save('cage_skin.npy',np.array([[x,*cage_par(x)] for x in Xg]))
print('done',time.time()-t0)
