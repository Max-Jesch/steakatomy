import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
H=0.006
O=np.array([-1.0,-0.86,-0.03]); N=np.array([385,290,84])   # X,y,z grid
def smooth(t): t=np.clip(t,0,1); return t*t*(3-2*t)
def warpX(z):
    t=np.clip((z+0.5)/0.6,0,1); return z+0.25*(0.55*t+0.45*smooth(t))
def warpW(z): # lateral slimming of the barrel
    return 1-0.10*np.exp(-((z+0.2)/0.22)**2)
def body_mesh(path):
    import trimesh
    m=trimesh.load(path).to_geometry(); v=np.asarray(m.vertices,float); f=np.asarray(m.faces)
    p=np.stack([warpX(v[:,2]),v[:,1],v[:,0]*warpW(v[:,2])],1)  # X fwd, y up, z lateral
    return p,f[:,[0,2,1]],np.asarray(m.visual.uv),m
def ax(i,lo=0,hi=None):
    hi=N[i] if hi is None else hi; return O[i]+H*np.arange(lo,hi)
def chaikin(P,n=3):
    P=np.asarray(P,float)
    for _ in range(n):
        Q=np.roll(P,-1,0); P=np.stack([.75*P+.25*Q,.25*P+.75*Q],1).reshape(-1,P.shape[1])
    return P
def poly_sdf(P,x,y):
    """signed distance (neg inside) of points x,y (any shape) to closed polygon P"""
    sh=np.broadcast(x,y).shape; x=np.broadcast_to(x,sh).ravel(); y=np.broadcast_to(y,sh).ravel()
    d=np.full(x.size,1e9); ins=np.zeros(x.size,bool); Q=np.roll(P,-1,0)
    for a,b in zip(P,Q):
        e=b-a; wx=x-a[0]; wy=y-a[1]; L=e@e+1e-12
        t=np.clip((wx*e[0]+wy*e[1])/L,0,1); d=np.minimum(d,(wx-t*e[0])**2+(wy-t*e[1])**2)
        c=((a[1]>y)!=(b[1]>y)); 
        if c.any():
            xi=a[0]+(y-a[1])*(e[0]/(e[1] if abs(e[1])>1e-12 else 1e-12)); ins^=c&(x<xi)
    return (np.sqrt(d)*np.where(ins,-1,1)).reshape(sh)
def smax(a,b,k):
    h=np.clip(k-np.abs(a-b),0,None)/k; return np.maximum(a,b)+h*h*k*.25
def resample(P,n=40):
    """closed Catmull-Rom through P, n pts, start at P[0]"""
    P=np.asarray(P,float); m=len(P); out=[]
    for i in range(m):
        p0,p1,p2,p3=P[i-1],P[i],P[(i+1)%m],P[(i+2)%m]
        t=np.linspace(0,1,12,endpoint=False)[:,None]
        out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    C=np.vstack(out); C=np.vstack([C,C[:1]]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]
    q=np.linspace(0,s[-1],n,endpoint=False); return np.stack([np.interp(q,s,C[:,k]) for k in range(2)],1)
# --- spine stations -------------------------------------------------------
def Xs(s):
    s=np.asarray(s,float)
    return np.where(s<=13,.585-.0505*(s-1),np.where(s<=19,-.021-.0655*(s-13),-.414-.05*(s-19)))
def sX(X):
    q=np.linspace(-1,26,2701); return np.interp(-np.asarray(X),-Xs(q),q)
YS=np.array([[-1,.29],[1,.325],[3,.355],[5,.375],[7,.387],[9.5,.396],[12,.403],[14,.407],[17,.410],[19,.408],[21,.405],[24,.39]])
def Y0(s): return np.interp(s,YS[:,0],YS[:,1])
