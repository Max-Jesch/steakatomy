import numpy as np,pickle,json,base64,io,sys
from common import *; from keys import R,NP
P,F,UV,m=body_mesh(sys.argv[1]+'/angus.glb')
parts=pickle.load(open('parts.pkl','rb')); bb=pickle.load(open('bones.pkl','rb')); bones=bb['bones']
buf=bytearray(); meta={}
def put(a):
    global buf
    while len(buf)%4: buf.append(0)
    o=len(buf); buf+=a.tobytes(); return o
def mesh(n,v,f,fib=None,uv=None):
    v=np.asarray(v,float); f=np.asarray(f); c=v.mean(0); A,B,C=v[f[:,0]]-c,v[f[:,1]]-c,v[f[:,2]]-c
    if np.einsum('ij,ij->i',A,np.cross(B,C)).sum()<0: f=f[:,::-1]; print('flip',n)
    lo=v.min(0); sc=(v.max(0)-lo)/65535; q=np.round((v-lo)/sc).astype('<u2')
    d=dict(n=len(v),t=len(f),lo=[round(float(x),6) for x in lo],sc=[float('%.8g'%x) for x in sc],p=put(q),i=put(np.asarray(f).astype('<u2')))
    assert len(v)<65536
    if fib is not None: d['fib']=[round(float(x),3) for x in fib]
    if uv is not None: d['uv']=put(np.round(np.clip(uv,0,1)*65535).astype('<u2'))
    meta[n]=d
for n,p in parts.items(): mesh('m:'+n,p['v'],p['f'],p['fib'])
o=bones.pop('oxtail'); mesh('m:oxtail',o['v'],o['f'],(-.5,-.8,0))
for n,b in bones.items(): mesh('b:'+n,b['v'],b['f'])
mesh('hide',P,F,uv=UV)
im=m.visual.material.baseColorTexture.convert('RGB').resize((1024,1024)); bio=io.BytesIO(); im.save(bio,'JPEG',quality=82)
keys={k:dict(s=[float(x) for x in S],p=[np.round(q,2).ravel().tolist() for q in Pn]) for k,(S,Pn) in R.items()}
ribs={str(k):[[round(c,3) for c in v[j]] for j in (3,5)] for k,v in bb['ribs'].items()}
D=dict(meta=meta,keys=keys,np=NP,ribs=ribs,tex='data:image/jpeg;base64,'+base64.b64encode(bio.getvalue()).decode(),buf=base64.b64encode(bytes(buf)).decode())
s=json.dumps(D,separators=(',',':')); open('data.json','w').write(s); print('data MB',len(s)/1e6,'tex KB',len(bio.getvalue())/1e3)
