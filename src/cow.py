"""Turns the anatomical cow model into this site's cuts: python3 cow.py <folder of the cow-anatomy project>
Real muscles are split along the butcher's lines, grouped under the names used in cuts.js, simplified and packed into data.json.
Run it with the model project's own Python: ../../cow-anatomy/tools/venv/bin/python cow.py ../../cow-anatomy

Axes: metres, X towards the head, Y up with the ground at -0.8, Z towards the animal's right. Paired parts are stored once and mirrored."""
import numpy as np,json,sys,re,zlib,base64,os
from scipy.spatial import cKDTree; from scipy import ndimage as ndi; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra
from skimage.measure import marching_cubes; import manifold3d as m3
ROOT=os.path.abspath(sys.argv[1]); sys.path.insert(0,ROOT+'/pipeline'); import export_light as XL
from keys import face_keys,NP
FACES=int(sys.argv[2]) if len(sys.argv)>2 else 262000
W={p['id']:p for p in XL.load(ROOT+'/out/final')}
for p in W.values(): p['v']=p['v'].astype(float)-[0,.8,0]
V=lambda n:W[n]['v']
# ---------- stations along the back: 1..13 chest, 14..19 loin vertebrae; whole numbers are the middle of a vertebra, .5 is a cut between two
def body(n): v=V(n); return v[v[:,1]<v[:,1].min()+.05][:,0].mean()
def rib_x(i): v=V(f'rib{i}'); q=v[np.abs(v[:,2]-.06)<.006]; return q[q[:,1]>q[:,1].max()-.05][:,0].mean()
ST=[body('C7')]+[(body(f'T{i}')+rib_x(i))/2 for i in range(1,14)]+[body(f'L{i}') for i in range(1,7)]; ST+=[2*ST[-1]-ST[-2]]
st=lambda s:float(np.interp(s,range(len(ST)),ST))
cord=V('spinal_cord'); CANAL=[float(cord[np.abs(cord[:,0]-x)<.012][:,1].mean()) for x in ST]; canal=lambda s:float(np.interp(s,range(len(ST)),CANAL))
# ---------- the butcher's cuts, as half spaces (normal, offset); a piece keeps the side the normal points to
KNIFE=.0008
class Cut:
    def __init__(s,n,p): s.n=np.array(n,float)/np.linalg.norm(n); s.d=float(s.n@np.array(p,float))
    front=property(lambda s:(s.n,s.d+KNIFE)); back=property(lambda s:(-s.n,-s.d+KNIFE))
across=lambda s:Cut((1,0,0),(st(s),0,0))                     # straight across the back
low=lambda i:(lambda v:v[v[:,1]<v[:,1].min()+.01].mean(0))(V(f'rib{i}'))
def between(i):                                              # between rib i and the next, following the slope of the ribs
    a=np.array([st(i+.5),canal(i+.5)]); b=(low(i)+low(i+1))[:2]/2; d=a-b; return Cut((d[1],-d[0],0),(*a,0))
def line(p,q): d=np.subtract(p,q); return Cut((-d[1],d[0],0),(*p,0))  # side view line, p in front of q; front = above
C5,C12=across(5.5),across(12.5); NECK=across(.3); R5,R10,R12=between(5),between(10),between(12)
RIBLINE=line((st(6),canal(6)-.21),(st(12),canal(12)-.21))    # where the ribs are sawn: back ribs above, short ribs below
def pl(h): return tuple(float(x) for x in h[0]),float(h[1])
def solid(p): return m3.Manifold(m3.Mesh(p['v'].astype(np.float32),p['f'].astype(np.uint32)))
# the sirloin cap: in front of the hip joint and above it, where loin and round are parted. The exact line is set so that it weighs about 1.4 kg
hip=V('femur'); hip=hip[hip[:,1]>hip[:,1].max()-.05].mean(0); up=(hip-V('patella').mean(0))*[1,1,0]; HIP=Cut(up,hip-[0,.03,0]); lo,hi=hip[0]-.2,hip[0]+.1; BF=solid(W['biceps_femoris']).trim_by_plane(*pl(HIP.front))
for _ in range(30): x=(lo+hi)/2; lo,hi=(lo,x) if BF.trim_by_plane((1,0,0),x).volume()<1.3e-3 else (x,hi)
RUMP=Cut((1,0,0),(x,0,0)); print('rump cut at x=%.3f, hip joint %.3f'%(x,hip[0]))
RIB=('intercostales_ext','intercostales_int')
CUTS={
'long_chuck':[('longissimus',C5.front)],'long_rib':[('longissimus',C5.back,C12.front)],'long_loin':[('longissimus',C12.back)],
'spin_chuck':[('spinalis',C5.front,NECK.back)],'spin_rib':[('spinalis',C5.back)],
'comp_chuck':[('semispinalis_capitis',C5.front,NECK.back)],'comp_rib':[('semispinalis_capitis',C5.back)],
'mult_chuck':['+mult'],'mult_rib':[('multifidus',C5.back,C12.front)],'mult_loin':[('multifidus',C12.back)],
'ilio_chuck':[('iliocostalis',C5.front)],'ilio_rib':[('iliocostalis',C5.back,C12.front)],'ilio_loin':[('iliocostalis',C12.back)],
'psoas':['psoas_major','psoas_minor','iliacus'],
'neck':[('spinalis',NECK.front),('semispinalis_capitis',NECK.front),('serratus_cerv',across(0).front)]+'splenius longissimus_capitis longissimus_cervicis multifidus_cerv obliquus_caudalis obliquus_cranialis rectus_capitis_dorsalis intertransversarii longus_colli longus_capitis scalenus sternohyoideus sternomandibularis sternomastoideus cleidooccipitalis cleidomastoideus cleidobrachialis omotransversarius rhomboideus_cerv'.split(),
'supra':['supraspinatus'],'infra':['infraspinatus'],'teres':['teres_major'],
'triceps':'triceps_longum triceps_laterale triceps_mediale anconeus tfa teres_minor deltoideus_acr'.split(),'arm':'biceps_brachii brachialis coracobrachialis'.split(),
'serratus':[('serratus_cerv',across(0).back),('serratus_thor',R5.front)],
'shank_f':'ecr edc edl_fore ecu apl fcr fcu fds fdp'.split(),
'brisket_pt':['pect_descendens','pect_transversus'],'brisket_fl':[('pect_profundus',R5.front)],'brisket_nb':[('pect_profundus',R5.back)],
'shortribs':[('serratus_thor',R5.back,RIBLINE.back)]+[(n,R5.back,R10.front,RIBLINE.back) for n in RIB],'backribs':[(n,R5.back,R12.front,RIBLINE.front) for n in RIB],
'flank':[('rectus_abd',across(11).back)],'bavette':['obliquus_int'],'skirt_in':['transversus_abd'],'skirt_out':['+skirt'],'hanger':['+hanger'],
'sirloin':['gluteus_medius','gluteus_accessorius','gluteus_profundus'],'tritip':['tfl'],'picanha':[('biceps_femoris',RUMP.front,HIP.front)],'bicep_f':[('biceps_femoris','without',RUMP.front,HIP.front)],
'eye_round':['semitendinosus'],'top_round':['semimembranosus','adductor','gracilis','pectineus','sartorius'],'knuckle':['rectus_femoris','vastus_lateralis','vastus_medialis','vastus_intermedius'],
'shank_h':'gastroc_lat gastroc_med sdf_hind fdp_lat fdp_med tibialis_caudalis popliteus peroneus_tertius edl_hind tibialis_cranialis peroneus_longus edl_lat_hind'.split(),
'cheek':['masseter'],'oxtail':['+oxtail'],
# muscles without a cut of their own, and the thin sheets that would hide everything else
'rest':[('rectus_abd',across(11).front),('serratus_thor',R5.back,RIBLINE.front)]+[(n,R5.front) for n in RIB]+[(n,R5.back,R10.back,R12.front,RIBLINE.back) for n in RIB]+[(n,R12.back) for n in RIB]+'subscapularis subclavius rhomboideus_thor serratus_dors_cran serratus_dors_caud rectus_thoracis quadratus_lumborum obturator_ext obturator_int quadratus_femoris gemelli coccygeus levator_ani temporalis pterygoideus buccinator levator_nasolabialis levator_labii zygomaticus depressor_labii digastricus mylohyoideus geniohyoideus'.split()+['+tail'],
'cover':'trapezius_cerv trapezius_thor deltoideus_scap latissimus obliquus_ext cutaneus_omobr cutaneus_trunci'.split()}
# ---------- shapes the model does not hold as separate muscles
def field_mesh(f,lo,h): v,t,_,_=marching_cubes(np.pad(f,1,constant_values=-.01),0); return v*h+lo-h,t[:,::-1]
def extra(id,name,latin,v,f,fib,w,mirror=True):
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]
    if np.einsum('ij,ij->i',a-v.mean(0),np.cross(b-v.mean(0),c-v.mean(0))).sum()<0: f=f[:,::-1]
    W[id]=dict(id=id,en=name,latin=latin,system='muscle',v=v,f=f.astype(np.int64),mirror=mirror,w=w,uv=fib,ten=np.zeros(len(v)))
def tube(P,ra,rb,up,h=.003):
    """solid along points P with half axes ra (along up) and rb"""
    T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; U=up-(T@up)[:,None]*T; U/=np.linalg.norm(U,axis=1)[:,None]; S=np.cross(T,U); m=max(ra.max(),rb.max())+.01
    lo=P.min(0)-m; n=np.ceil((P.max(0)+m-lo)/h).astype(int)+1; G=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1).reshape(-1,3); d,j=cKDTree(P).query(G); x=G-P[j]
    q=np.sqrt(((x*U[j]).sum(1)/ra[j])**2+((x*S[j]).sum(1)/rb[j])**2+((x*T[j]).sum(1)/np.minimum(ra,rb)[j])**2); return ((1-q)*np.minimum(ra,rb)[j]).reshape(n),lo,h
along=lambda P:np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
def curve_uv(v,P,S): _,j=cKDTree(P).query(v); return np.c_[along(P)[j],((v-P[j])*S).sum(1)]
def skirts():
    """outside skirt: the muscular rim of the diaphragm. hanger: its pillars, from the loin vertebrae down along the midline"""
    p=W['diaphragm']; v,f=p['v'],p['f']; n=np.zeros_like(v); fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); [np.add.at(n,f[:,k],fn) for k in range(3)]; n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
    e=np.r_[f[:,:2],f[:,1:],f[:,[2,0]]]; l=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1); mid=v-n*.0021
    t=cKDTree(mid); nb=t.query_ball_point(mid,.010); rim=np.array([np.linalg.norm(mid[q].mean(0)-m) for q,m in zip(nb,mid)])>.0033   # at the rim all neighbours lie on one side
    g=dijkstra(coo_matrix((l,(e[:,0],e[:,1])),shape=(len(v),)*2).tocsr(),directed=False,indices=np.where(rim)[0],min_only=True,limit=.14); g[~np.isfinite(g)]=.14
    keep=(mid[:,2]>.004)&~((mid[:,2]<.07)&(mid[:,1]>.17)); M,gm=mid[keep],g[keep]; h=.0025; lo=M.min(0)-.012; N=np.ceil((M.max(0)+.012-lo)/h).astype(int)+1
    G=np.stack(np.meshgrid(*[lo[i]+h*np.arange(N[i]) for i in range(3)],indexing='ij'),-1).reshape(-1,3); d,j=cKDTree(M).query(G,distance_upper_bound=.014); F=np.full(len(G),-.01); ok=np.isfinite(d); F[ok]=.0056*np.clip((.098-gm[j[ok]])/.03,-1,1)-d[ok]+.001; F=ndi.gaussian_filter(F.reshape(N),.9)
    lab,c=ndi.label(F>0); s=np.bincount(lab.ravel()); s[0]=0; F[(lab>0)&(lab!=s.argmax())]=-.004; sv,sf=field_mesh(F,lo,h); _,j=cKDTree(M).query(sv); a=np.arctan2(sv[:,1]-sv[:,1].mean(),sv[:,2]-.02); extra('+skirt','Diaphragm, rib part','Diaphragma, pars costalis',sv,sf,np.c_[gm[j],a*.24],W['diaphragm']['w']*.8)
    mm=mid[np.abs(mid[:,2])<.02]; ys=np.linspace(.385,.15,24); L=np.array([[mm[np.abs(mm[:,1]-y)<.008][:,0].mean(),y,0] for y in ys]); top=np.array([[st(15.2),canal(15)-.075,0],[st(14.3),canal(14)-.078,0]]); P=np.r_[top,L[2:]]; s=along(P); u=np.linspace(0,s[-1],140); P=np.stack([ndi.gaussian_filter1d(np.interp(u,s,P[:,k]),5,mode='nearest') for k in range(3)],1); P[:,2]=.017; q=u/u[-1]
    P[:,0]+=.006; ra=np.interp(q,[0,.2,.5,.8,1],[.006,.012,.017,.015,.006]); rb=np.interp(q,[0,.2,.5,.8,1],[.009,.018,.026,.024,.008]); f3,lo,h=tube(P,ra,rb,np.array([1.,.35,0])); z=lo[2]+h*np.arange(f3.shape[2]); f3=np.minimum(f3,z-.0025); hv,hf=field_mesh(f3,lo,h); extra('+hanger','Diaphragm, pillars','Diaphragma, pars lumbalis',hv,hf,curve_uv(hv,P,np.array([0,0,1.])),40**.72*.012)
def oxtail():
    c=np.array([V(f'Ca{i}').mean(0) for i in range(3,19)]); s=along(c); u=np.linspace(0,s[-1]-.012,260); P=np.stack([ndi.gaussian_filter1d(np.interp(u,s,c[:,k]),4,mode='nearest') for k in range(3)],1); P[:,2]=0
    r=np.interp(u,s,[max(.0125,.8*np.linalg.norm(V('skin')-q,axis=1).min()) for q in c]); mids=(s[1:]+s[:-1])/2; r=ndi.gaussian_filter1d(r,6)*(1-.13*np.exp(-(np.abs(u[:,None]-mids[None]).min(1)/.0045)**2)); r*=np.clip((u[-1]-u)/.02+.35,0,1)
    f,lo,h=tube(P,r,r,np.array([0,0,1.]),.0022); v,t=field_mesh(f,lo,h); T=np.gradient(P,axis=0); _,j=cKDTree(P).query(v); x=v-P[j]; extra('+oxtail','Tail muscles','Musculi caudae',v,t,np.c_[u[j],np.arctan2(x[:,2],(x*np.cross(T[j]/np.linalg.norm(T[j],axis=1)[:,None],[0,0,1.])).sum(1))*.02],.12**.72*1.3,False)
    end=Cut((1,0,0),(V('Ca3')[:,0].max(),0,0)); W['+tail_d'],W['+tail_v']=(dict(W[n]) for n in ('sacrocaudalis_dors','sacrocaudalis_ventr')); return end
def multifidus_front():
    """the model's multifidus stops at rib 6. In a chuck eye it goes on beside the spines of vertebrae 2 to 5, as a strip seen on the labelled sections"""
    q=np.linspace(0,1,70); a=5.5-3.6*q; P=np.stack([[st(x) for x in a],[canal(x)+.040 for x in a],np.full(70,.0095)],1); P[0,0]-=KNIFE; e=np.clip(q/.04,.35,1)*np.clip((1-q)/.2,.3,1)
    f,lo,h=tube(P,np.interp(a,[1.9,5,5.5],[.026,.036,.034])*e,np.full(70,.0046)*e,np.array([0,1.,0]),.0018); v,t=field_mesh(f,lo,h); extra('+mult','Multifidus','multifidus',v,t,curve_uv(v,P,np.array([0,1.,0])),.03**.72)
skirts(); multifidus_front(); TAIL=oxtail(); CUTS['rest'].pop(); CUTS['rest']+=[(n,TAIL.front) for n in ('sacrocaudalis_dors','sacrocaudalis_ventr')]
# ---------- budget, simplify, cut
SKULL='skull mandible hyoid'.split(); GRP={}
def grp(id,ids): GRP.setdefault(id,[]).extend(ids)
for p in list(W.values()):
    s,i,m=p['system'],p['id'],p['mirror']; k='ribs' if i.startswith(('rib','costal','scapula')) else 'limb' if m else 'axial'
    if s=='bone': grp('b:skull' if i in SKULL else 'b:'+k,[i])
    elif s=='cartilage': grp('c:'+k,[i])
    elif s=='tendon': grp('t:'+k,[i])
    elif i.startswith(('hoof','dewclaw')): grp('h:hoof',[i])
for a,b in dict(skin='skin',ear='ear',tail_switch='switch',eyeball='eye',udder='udder').items(): grp('h:'+b,[a])
ORG=dict(lungs='lung_left_cranial_cr lung_left_cranial_ca lung_left_caudal lung_right_cranial_cr lung_right_cranial_ca lung_right_middle lung_right_caudal',heart='heart',windpipe='trachea bronchus_sin bronchus_dex bronchus_trachealis larynx',gullet='oesophagus',tongue='tongue',diaphragm='diaphragm',rumen='rumen',reticulum='reticulum',omasum='omasum',abomasum='abomasum',smallint='duodenum jejunum',largeint='caecum colon_spiral colon_desc',liver='liver',gall='gallbladder',spleen='spleen',kidneys='kidney_left kidney_right',bladder='urinary_bladder ureters',womb='uterus_vagina ovaries',brain='brain cranial_nerves spinal_cord',arteries='arteries',veins='veins')
for k,v in ORG.items(): grp('o:'+k,v.split())
HERO='longissimus spinalis semispinalis_capitis multifidus iliocostalis psoas_major infraspinatus supraspinatus teres_major gluteus_medius biceps_femoris tfl semitendinosus triceps_longum pect_profundus pect_descendens masseter'.split()
for i,x in dict(dict.fromkeys(HERO,2.4),arteries=1.9,veins=1.9,obliquus_int=1.1,obliquus_ext=1.1,transversus_abd=.9,rectus_abd=1.4,cutaneus_trunci=.6,cutaneus_omobr=.6,cranial_nerves=.3,spinal_cord=.5,skin=1.5,ear=1.6,skull=1.5,mandible=1.3).items(): W[i]['w']*=x/XL.WEIGHT.get(i,1)
used=[i for g in GRP.values() for i in g]+sorted({(x if isinstance(x,str) else x[0]) for c in CUTS.values() for x in c}); L=[W[i] for i in dict.fromkeys(used)]; [p.update(agg=3) for p in L if p['system'] in('vessel','nerve')]; T=dict(zip([p['id'] for p in L],XL.budget(L,FACES))); R={i:XL.reduce(W[i],t) for i,t in T.items()}
left=[p['id'] for p in W.values() if p['system']=='muscle' and p['id'] not in T]; assert not left,left
def piece(x):
    """one muscle, or the part of it between some cuts, with the cut faces kept apart so they get a sharp edge"""
    if isinstance(x,str): return R[x]
    p,hs=R[x[0]],[h for h in x[1:] if h!='without']; M=A_=solid(p); assert M.status()==m3.Error.NoError,x[0]
    for h in hs: M=M.trim_by_plane(*pl(h))
    if 'without' in x: hs=[(a,d-2*KNIFE) for a,d in hs]; M=A_; Q=A_; [Q:=Q.trim_by_plane(*pl(h)) for h in hs]; M=A_-Q
    G=M.to_mesh(); v,f=np.asarray(G.vert_properties)[:,:3].astype(float),np.asarray(G.tri_verts).astype(np.int64)
    if len(f)==0: return None
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); A=np.linalg.norm(n,axis=1); ok=A>1e-12; f,n=f[ok],n[ok]/A[ok][:,None]; cap=np.zeros(len(f),bool)
    for a,d in hs: cap|=(np.abs(v[f]@a-d).max(1)<2e-6)&(np.abs(n@a)>.99)
    c=f[cap]; u,inv=np.unique(c,return_inverse=True); nv=np.r_[v,v[u]]; nf=np.r_[f[~cap],inv.reshape(-1,3)+len(v)]; _,j=cKDTree(p['v']).query(nv); ten=p['ten'][j]; ten[len(v):]=16
    return dict(p,v=nv,f=nf,uv=p['uv'][j],ten=ten)
def join(id,ps,sys,mirror):
    v=[];f=[];uv=[];ten=[];mus=[];o=0;t=0
    for k,p in enumerate(ps):
        if p is None: continue
        v.append(p['v']); f.append(p['f']+o); o+=len(p['v']); t+=len(p['f']); name=re.sub(r'\s*\(.*\)','',p['en']); latin=re.sub(r'^Mm?\. ','',p['latin']); latin=latin[0].upper()+latin[1:]
        if 'uv' in p: uv.append(p['uv']+[0,k*.731]); ten.append(p['ten'])
        if mus and mus[-1][0]==name: mus[-1][1]=t
        else: mus.append([name,t,latin])
    if not v: print('EMPTY',id); return None
    q=dict(id=id,system=sys,mirror=mirror,v=np.vstack(v),f=np.vstack(f),mus=mus)
    if uv: q['uv']=np.vstack(uv); q['ten']=np.concatenate(ten); q['uv']-=q['uv'].min(0)
    return q
OUT=[join('m:'+k,[piece(x) for x in c],'muscle',k!='oxtail') for k,c in CUTS.items()]+[join(k,[R[i] for i in g],'',R[g[0]]['mirror']) for k,g in GRP.items()]; OUT=[q for q in OUT if q]
vol=lambda q:abs(np.einsum('ij,ij->i',q['v'][q['f'][:,0]],np.cross(q['v'][q['f'][:,1]],q['v'][q['f'][:,2]])).sum()/6*1e6)
P,B=XL.encode(OUT,lambda q:dict(id=q['id'],**({'mus':q['mus']} if q['id'][:2]=='m:' else {})))
z=zlib.compressobj(9,zlib.DEFLATED,-15); buf=z.compress(B)+z.flush()
def label(i): v=V(f'rib{i}'); y=np.quantile(v[:,1],.42); q=v[np.abs(v[:,1]-y)<.006]; return [round(float(x),3) for x in (q[:,0].mean(),y,q[:,2].max())]
D=dict(np=NP,keys=face_keys(),st=[round(x,4) for x in ST],canal=[round(x,4) for x in CANAL],ribs={str(i):label(i) for i in range(1,14)},raw=len(B),parts=P,buf=base64.b64encode(buf).decode())
s=json.dumps(D,separators=(',',':')); open('data.json','w').write(s); open('decode.js','w').write(XL.DECODER)
for q in OUT: print('%-12s %6d tri  %6.0f ml  %s'%(q['id'],len(q['f']),vol(q),'' if q['id'][:2]!='m:' else np.round(q['v'].mean(0),2)))
print(sum(len(q['f']) for q in OUT),'triangles,',sum(len(q['f'])*(1+q['mirror']) for q in OUT),'on screen; data.json %.2f MB, geometry %.2f MB'%(len(s)/1e6,len(buf)/1e6))
