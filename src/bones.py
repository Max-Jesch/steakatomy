import numpy as np,sys,pickle,json,base64,io
from scipy.interpolate import CubicSpline
from common import *
CP=np.load('cage_skin.npy')
def cp(x): return [np.interp(x,CP[:,0],CP[:,k]) for k in (1,2,3)]
M=[]  # (v,f,mirror,group)
def tube(pts,ra,rb,up=(0,1,0),n=None,seg=12,mirror=True,grp='limb',pw=2.0):
    pts=np.array(pts,float); m=len(pts); n=n or max(8,(m-1)*6); u=np.linspace(0,m-1,n)
    C=CubicSpline(np.arange(m),pts)(u) if m>2 else np.stack([np.interp(u,range(m),pts[:,i]) for i in range(3)],1)
    f=lambda r: np.interp(u,np.linspace(0,m-1,len(np.atleast_1d(r))),np.atleast_1d(r)) if np.size(r)>1 else np.full(n,float(np.squeeze(r)))
    A,B=f(ra),f(rb); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; up=np.array(up,float)
    U=up[None]-(T@up)[:,None]*T; U/=np.maximum(np.linalg.norm(U,axis=1),1e-6)[:,None]; V=np.cross(T,U)
    a=np.linspace(0,2*np.pi,seg,endpoint=False); ca,sa=np.cos(a),np.sin(a); e=2/pw
    ca=np.sign(ca)*np.abs(ca)**e; sa=np.sign(sa)*np.abs(sa)**e
    v=[]; 
    # rounded ends
    rings=[(0,.45,-.6)]+[(i,1,0) for i in range(n)]+[(n-1,.45,.6)]
    for i,k,o in rings: 
        mn=min(A[i],B[i]); v.append(C[i]+T[i]*o*mn+k*(A[i]*ca[:,None]*U[i]+B[i]*sa[:,None]*V[i]))
    c0=C[0]-T[0]*.8*min(A[0],B[0]); c1=C[-1]+T[-1]*.8*min(A[-1],B[-1]); R=len(rings)
    v=np.vstack(v+[c0[None],c1[None]]); fc=[]
    for i in range(R-1):
        for j in range(seg):
            p,q=i*seg+j,i*seg+(j+1)%seg; fc+=[(p,q,p+seg),(q,q+seg,p+seg)]
    for j in range(seg): fc+=[(R*seg,(j+1)%seg,j),(R*seg+1,(R-1)*seg+j,(R-1)*seg+(j+1)%seg)]
    M.append((v,np.array(fc),mirror,grp))
# ---- vertebrae
def vert(c,t,L,r,sp=None,spw=.012,tp=None,grp='spine'):
    c=np.array(c); t=np.array(t)/np.linalg.norm(t)
    tube([c-t*L*.42,c,c+t*L*.42],[r*1.08,r*.86,r*1.08],[r*1.12,r*.9,r*1.12],n=7,mirror=False,grp=grp)
    tube([c-t*L*.40+[0,r*1.2,0],c+t*L*.40+[0,r*1.2,0]],[r*.55,r*.6,r*.55],[r*.95,r*.8,r*.95],n=5,mirror=False,grp=grp)
    if sp is not None: tube([c+[0,r*1.1,0],(c+[0,r*1.1,0]+sp)/2+[-.004,0,0],sp],[spw*1.25,spw,spw*1.15],[.0062,.0042,.0055],up=(1,0,0),n=8,mirror=False,grp=grp)
    if tp is not None: tube(tp[0],tp[1],tp[2],up=(1,0,0),n=8,grp=grp)
tip={1:.525,2:.548,3:.555,4:.553,5:.548,6:.54,7:.532,8:.522,9:.512,10:.503,11:.497,12:.493,13:.491}
for s in range(1,14):
    x=float(Xs(s)); y=float(Y0(s))-.024; lean=np.interp(s,[1,6,10,11,13],[.045,.06,.035,.008,-.002])
    vert([x,y,0],[1,-.05,0],.049,.0195,sp=[x-lean,tip[s],0],spw=.0125 if s<11 else .016,tp=([[x,y+.02,.018],[x-.004,y+.028,.040]],[.009,.008],[.009,.008]))
for s in range(14,20):
    x=float(Xs(s)); y=float(Y0(s))-.026; w=np.interp(s,[14,16,17,19],[.085,.115,.12,.095])
    vert([x,y,0],[1,0,0],.062,.0215,sp=[x-.002,.492,0],spw=.021,tp=([[x,y+.012,.018],[x+.004,y+.010,.06],[x+.012,y+.002,w]],[.014,.013,.016],[.0055,.0045,.004]))
# sacrum: fused
sx=[float(Xs(s)) for s in (19.7,21,22.5,24)]
tube([[sx[0],.383,0],[sx[1],.386,0],[sx[2],.390,0],[sx[3],.394,0]],[.022,.02,.016,.012],[.05,.038,.026,.016],n=16,mirror=False,grp='spine')
for s,h in zip((20,21,22,23,24),(.485,.487,.482,.472,.458)): x=float(Xs(s)); tube([[x,.39,0],[x-.004,h,0]],[.02,.022],[.007,.007],up=(1,0,0),mirror=False,grp='spine')
# tail: 18 caudals following the hide
tp=np.array([[-.665,.405,0],[-.72,.44,0],[-.78,.43,0],[-.84,.375,0],[-.885,.30,0],[-.91,.2,0],[-.915,.08,0],[-.912,-.04,0],[-.905,-.16,0]]); C=CubicSpline(np.arange(9),tp)
q=np.linspace(0,8,20)
for i in range(18):
    a,b=C(q[i]+.03),C(q[i+1]-.03); r=np.interp(i,[0,17],[.0145,.005]); tube([a,(a+b)/2,b],[r*1.1,r*.75,r*1.1],[r*1.25,r*.8,r*1.25],up=(1,0,0),n=6,seg=10,mirror=False,grp='tail')
C_t=[C(x) for x in np.linspace(1.0,6.3,9)]; tube(C_t,[.030,.031,.030,.027,.024,.021,.018,.016,.010],[.030,.034,.034,.031,.028,.024,.020,.017,.010],up=(1,0,0),n=40,seg=18,mirror=False,grp='oxtail')
# neck: C7..C1
nk=CubicSpline(np.arange(8),[[.615,.318,0],[.66,.322,0],[.705,.342,0],[.75,.378,0],[.792,.425,0],[.828,.478,0],[.862,.535,0],[.885,.588,0]])
for i in range(7):
    a=nk(i+.55); t=nk(i+1.0)-nk(i+.05); hgt=[.12,.085,.06,.05,.045,.045,.02][i]; nrm=np.array([-t[1],t[0],0])/np.linalg.norm(t)
    vert(a,t,.052,.021,sp=a+nrm*hgt,spw=.012,tp=([a+[0,-.005,.018],a+[0,-.018,.045 if i<6 else .062]],[.013,.014 if i<6 else .024],[.007,.006]))
# ---- ribs: 13 pairs lying on the cage
RIBS={}
ex=2.25
def cagept(x,th,off=0):
    w,yl,yh=cp(x); cy,h=(yl+yh)/2,(yh-yl)/2; s,c=np.sin(th),np.cos(th)
    return np.array([x,cy+(h+off)*np.sign(c)*abs(c)**(2/ex),(w+off)*abs(s)**(2/ex)])
for i in range(1,14):
    x0=float(Xs(i)); back=np.interp(i,[1,3,6,9,13],[.0,.045,.115,.165,.17]); te=np.interp(i,[1,5,8,9,13],[2.55,2.5,2.42,2.30,1.72])
    ts=np.linspace(.16,te,9); pts=[]
    for t in ts: u=(t-ts[0])/(2.6-ts[0]); pts.append(cagept(x0-back*u**.9,t,-.006))
    pts=np.array(pts); head=np.array([[x0+.004,float(Y0(i))-.018,.022]]); pts=np.vstack([head,pts]); wd=np.interp(i,[1,2,4,7,10,13],[.0125,.012,.014,.0165,.013,.009])
    RIBS[i]=pts.tolist(); tube(pts,[.008,.008,wd*.8,wd,wd,wd,wd*1.1,wd*1.12],[.008,.0075,.0065,.0058,.0056,.0056,.006,.0065],up=(1,0,0),n=30,seg=10,grp='ribs')
    # costal cartilage
    if i<=8:
        xs_=np.interp(i,[1,8],[.655,.235]); ye=np.interp(xs_,[.2,.4,.66],[-.205,-.175,-.0]); a=pts[-1]; tube([a,(a+[xs_,ye,.03])/2+[-.008,-.012,.02],[xs_,ye,.026]],[wd*.9,wd*.7,wd*.7],[.006,.006,.006],up=(1,0,0),n=9,seg=8,grp='cart')
    else:
        a=pts[-1]; b=cagept(a[0]+.06+.006*(i-9),np.interp(i,[9,13],[2.72,2.1]),-.008); tube([a,(a+b)/2+[-.01,-.012,.004],b],[wd*.8,wd*.6,.005],[.0055,.005,.004],up=(1,0,0),n=8,seg=8,grp='cart')
# sternum
tube([[.695,.03,0],[.62,-.045,0],[.52,-.12,0],[.40,-.178,0],[.28,-.205,0],[.18,-.208,0]],[.013,.013,.012,.012,.011,.006],[.014,.016,.022,.030,.036,.028],n=26,mirror=False,grp='cart')
# ---- scapula: blade lofted between borders
def plate(A,B,th,bow,grp='limb',n=14,m=9):
    A=CubicSpline(np.linspace(0,1,len(A)),A)(np.linspace(0,1,n)); B=CubicSpline(np.linspace(0,1,len(B)),B)(np.linspace(0,1,n)); t=np.linspace(0,1,m)
    nr=np.cross(A[-1]-A[0],B[n//2]-A[n//2]); nr/=np.linalg.norm(nr); nr*=np.sign(nr[2]) or 1
    v=[];
    for side in (1,-1):
        for i in range(n):
            for k in range(m): pr=np.sin(np.pi*min(max(t[k],.04),.96))**.5; v.append(A[i]*(1-t[k])+B[i]*t[k]+nr*(bow*np.sin(np.pi*t[k])+side*th*pr))
    f=[]; o=n*m
    for i in range(n-1):
        for k in range(m-1): p=i*m+k; f+=[(p,p+1,p+m),(p+1,p+m+1,p+m),(o+p,o+p+m,o+p+1),(o+p+1,o+p+m,o+p+m+1)]
    for i in range(n-1):
        for k in (0,m-1): p=i*m+k; f+=[(p,p+m,o+p),(p+m,o+p+m,o+p)]
    for k in range(m-1):
        for i in (0,n-1): p=i*m+k; f+=[(p,o+p,p+1),(p+1,o+p,o+p+1)]
    M.append((np.array(v),np.array(f),True,grp))
plate([[.475,.475,.125],[.515,.36,.175],[.555,.23,.215],[.585,.125,.232]],[[.325,.455,.135],[.40,.33,.185],[.49,.21,.220],[.553,.105,.232]],.0055,.004)
tube([[.45,.47,.135],[.485,.36,.198],[.525,.24,.238],[.555,.165,.255]],[.004,.013,.02,.010],[.004,.0045,.0045,.005],up=(0,0,1),n=16)
tube([[.565,.135,.232],[.572,.105,.232]],[.018,.027],[.016,.022],up=(1,0,0),n=6)
# humerus, radius/ulna, carpus, cannon, digits
tube([[.575,.075,.225],[.545,.045,.228],[.47,-.035,.215],[.415,-.095,.200],[.395,-.120,.196]],[.034,.034,.020,.021,.027],[.034,.032,.019,.021,.032],n=22,seg=16)
tube([[.405,-.145,.196],[.425,-.20,.196],[.438,-.31,.190],[.432,-.42,.184],[.430,-.468,.182]],[.022,.0165,.016,.018,.022],[.031,.022,.020,.022,.028],up=(1,0,0),n=22,seg=16)
tube([[.335,-.075,.205],[.355,-.125,.202],[.395,-.20,.198],[.418,-.30,.196]],[.017,.020,.010,.005],[.009,.011,.007,.004],up=(1,0,0),n=16)
for dz in (-.014,.014): tube([[.43,-.478,.182+dz],[.43,-.50,.182+dz]],[.021,.021],[.014,.014],up=(1,0,0),n=5)
tube([[.43,-.505,.182],[.432,-.53,.182],[.435,-.62,.185],[.440,-.685,.188]],[.020,.0145,.0135,.019],[.026,.019,.017,.027],up=(1,0,0),n=18,seg=14)
for dz in (-.019,.019):
    tube([[.445,-.70,.189+dz],[.462,-.728,.190+dz*1.1]],[.014,.012],[.013,.011],up=(1,0,0),n=6); tube([[.468,-.737,.190+dz*1.15],[.482,-.758,.190+dz*1.25]],[.013,.012],[.012,.011],up=(1,0,0),n=6)
    tube([[.486,-.767,.190+dz*1.3],[.515,-.80,.190+dz*1.4]],[.014,.007],[.013,.012],up=(1,0,0),n=6)
# pelvis
tube([[-.405,.435,.205],[-.425,.445,.165],[-.455,.462,.10],[-.47,.463,.065]],[.022,.02,.026,.018],[.010,.007,.007,.008],up=(1,0,0),n=18)
plate([[-.41,.435,.20],[-.49,.385,.145],[-.60,.305,.125]],[[-.48,.465,.06],[-.53,.40,.085],[-.625,.335,.105]],.006,-.004)
tube([[-.55,.345,.112],[-.61,.30,.118],[-.66,.27,.118]],[.020,.018,.030],[.012,.013,.022],n=12)
tube([[-.66,.27,.112],[-.74,.285,.105],[-.82,.315,.105],[-.85,.325,.11]],[.026,.017,.022,.026],[.018,.010,.010,.018],n=16)
tube([[-.66,.255,.10],[-.655,.215,.05],[-.67,.200,.006]],[.018,.012,.012],[.018,.012,.03],up=(1,0,0),n=12)
tube([[-.70,.198,.012],[-.78,.225,.03],[-.835,.29,.085]],[.010,.009,.014],[.018,.016,.014],n=12)
# femur, patella, tibia, tarsus, cannon, digits
tube([[-.665,.262,.130],[-.668,.258,.150],[-.672,.245,.178]],[.024,.018,.02],[.024,.018,.02],n=8)
tube([[-.690,.275,.198],[-.672,.215,.196],[-.635,.08,.192],[-.600,-.03,.186],[-.585,-.065,.184]],[.022,.024,.019,.024,.034],[.020,.026,.0195,.024,.037],up=(1,0,0),n=26,seg=16)
tube([[-.545,-.015,.186],[-.545,-.062,.186]],[.012,.010],[.020,.014],up=(1,0,0),n=7)
tube([[-.595,-.115,.184],[-.625,-.17,.182],[-.70,-.285,.174],[-.762,-.375,.168]],[.034,.022,.0155,.020],[.037,.022,.017,.026],up=(1,0,0),n=22,seg=16)
tube([[-.838,-.365,.172],[-.815,-.385,.172],[-.785,-.425,.170]],[.015,.012,.014],[.012,.010,.012],n=10)
tube([[-.765,-.395,.168],[-.775,-.43,.168],[-.780,-.462,.168]],[.024,.021,.022],[.026,.022,.025],up=(1,0,0),n=8)
tube([[-.780,-.475,.168],[-.780,-.51,.168],[-.775,-.62,.169],[-.765,-.685,.170]],[.022,.0155,.0145,.019],[.024,.0175,.016,.026],up=(1,0,0),n=18,seg=14)
for dz in (-.019,.019):
    tube([[-.762,-.70,.172+dz],[-.748,-.728,.173+dz*1.1]],[.014,.012],[.013,.011],up=(1,0,0),n=6); tube([[-.742,-.737,.173+dz*1.15],[-.730,-.758,.173+dz*1.25]],[.013,.012],[.012,.011],up=(1,0,0),n=6)
    tube([[-.726,-.767,.173+dz*1.3],[-.695,-.80,.173+dz*1.4]],[.014,.007],[.013,.012],up=(1,0,0),n=6)
# ---- skull via SDF union (polled)
from skimage.measure import marching_cubes
import fast_simplification
h=.0045; xa=np.arange(.84,1.21,h); ya=np.arange(.30,.81,h); za=np.arange(-.16,.1601,h); G=np.stack(np.meshgrid(xa,ya,za,indexing='ij'),-1)
def ell(c,r,rot=0):
    d=G-np.array(c); cs,sn=np.cos(rot),np.sin(rot); x=d[...,0]*cs+d[...,1]*sn; y=-d[...,0]*sn+d[...,1]*cs; q=np.sqrt((x/r[0])**2+(y/r[1])**2+(d[...,2]/r[2])**2); return (q-1)*min(r)
def cone(a,b,ra,rb,fl=1.0):
    a=np.array(a);b=np.array(b); e=b-a; d=G-a; t=np.clip((d@e)/(e@e),0,1); p=d-t[...,None]*e; p=np.sqrt(p[...,0]**2+p[...,1]**2+(p[...,2]/fl)**2); return p-(ra+(rb-ra)*t)
def smn(a,b,k): return -smax(-a,-b,k)
sk=ell((.935,.665,0),(.085,.075,.088),-.6)
sk=smn(sk,cone((.985,.66,0),(1.135,.475,0),.058,.034,1.25),.03)
sk=smn(sk,ell((.945,.735,0),(.055,.035,.075),-.7),.02)
A=np.abs(G[...,2]); G2=G.copy(); G2[...,2]=A; G0=G; G=G2
sk=smn(sk,cone((1.02,.60,.092),(.915,.60,.105),.013,.011),.012)
jaw=cone((.915,.585,.088),(.925,.455,.075),.018,.026,.5); jaw=smn(jaw,cone((.925,.452,.072),(1.02,.415,.045),.030,.020,.45),.015); jaw=smn(jaw,cone((1.02,.415,.045),(1.13,.405,.012),.020,.012,.6),.015)
sk=np.minimum(sk,jaw); sk=smax(sk,-ell((1.005,.635,.098),(.030,.030,.034)),.008); sk=smax(sk,-ell((1.13,.49,.0),(.04,.02,.016),-.8),.008); G=G0
sk=smn(sk,ell((.90,.60,0),(.03,.025,.045)),.015)
v,f,_,_=marching_cubes(ndi.gaussian_filter(sk,.8),0); v=v*h+[xa[0],ya[0],za[0]]; v,f=fast_simplification.simplify(v.astype(np.float32),f[:,::-1].astype(np.int32),target_reduction=1-5000/len(f)); M.append((v,f,False,'skull'))
# merge by group
G_={}
for v,f,mi,g in M:
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]
    if np.einsum('ij,ij->i',a-v.mean(0),np.cross(b-v.mean(0),c-v.mean(0))).sum()<0: f=f[:,::-1]
    d=G_.setdefault(g,[[],[],0]); 
    if np.linalg.det(np.eye(3))>0: pass
    d[0].append(v); d[1].append(f+d[2]); d[2]+=len(v)
    if mi: w=v*[1,1,-1]; d[0].append(w); d[1].append(f[:,::-1]+d[2]); d[2]+=len(v)
B={g:dict(v=np.vstack(d[0]).astype(np.float32),f=np.vstack(d[1])) for g,d in G_.items()}
import trimesh
for g,b in B.items(): print(g,b['v'].shape,b['f'].shape)
pickle.dump(dict(bones=B,ribs=RIBS),open('bones.pkl','wb'))
