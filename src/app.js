(function(){
const $=q=>document.querySelector(q), stage=$('#stage'), cv=$('#gl');
if(!window.THREE){stage.insertAdjacentHTML('beforeend','<p class="err">The 3D library did not load. Check the connection and reload.</p>');return}
const D=JSON.parse($('#data').textContent), bin=atob(D.buf), U8=new Uint8Array(bin.length);
for(let i=0;i<bin.length;i++)U8[i]=bin.charCodeAt(i);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, small=matchMedia('(max-width:860px)');
let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:false})}catch(e){stage.insertAdjacentHTML('beforeend','<p class="err">This browser has 3D graphics switched off, so the cow cannot be drawn.</p>');return}
R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.outputEncoding=THREE.LinearEncoding;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(30,1,.05,20);
// ---------- spine stations: 1..13 thoracic, 14..19 lumbar
const Xs=s=>s<=13?.585-.0505*(s-1):s<=19?-.021-.0655*(s-13):-.414-.05*(s-19);
const YT=[[-1,.29],[1,.325],[3,.355],[5,.375],[7,.387],[9.5,.396],[12,.403],[14,.407],[17,.410],[19,.408],[21,.405]];
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const interp=(T,x)=>{for(let i=1;i<T.length;i++)if(x<=T[i][0])return lerp(T[i-1][1],T[i][1],clamp((x-T[i-1][0])/(T[i][0]-T[i-1][0]),0,1));return T[T.length-1][1]};
const Y0=s=>interp(YT,s);
// ---------- geometry
function geo(k){const m=D.meta[k],p=new Uint16Array(U8.buffer,m.p,m.n*3),P=new Float32Array(m.n*3);
  for(let i=0;i<m.n*3;i++)P[i]=p[i]*m.sc[i%3]+m.lo[i%3];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(new Uint16Array(U8.buffer,m.i,m.t*3),1));
  if(m.uv!=null){const u=new Uint16Array(U8.buffer,m.uv,m.n*2);g.setAttribute('uv',new THREE.BufferAttribute(u,2,true))}
  g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g}
function weld(g){ // smooth normals over uv seams
  const p=g.attributes.position,n=g.attributes.normal,M=new Map();
  for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*2e3)+'_'+Math.round(p.getY(i)*2e3)+'_'+Math.round(p.getZ(i)*2e3);const a=M.get(k)||[0,0,0,[]];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);a[3].push(i);M.set(k,a)}
  M.forEach(a=>{const l=Math.hypot(a[0],a[1],a[2])||1;a[3].forEach(i=>n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l))})}
const NOISE=`
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*ns(p)+.27*ns(p*2.03+7.)+.15*ns(p*4.1+3.)+.08*ns(p*8.3+1.);}
`;
const VS=`varying vec3 vP,vN,vE;varying vec2 vU;void main(){vP=position;vU=uv;vN=normalMatrix*normal;vec4 e=modelViewMatrix*vec4(position,1.);vE=e.xyz;gl_Position=projectionMatrix*e;}`;
const LIT=`
vec3 light(vec3 c,vec3 n,vec3 v,float gloss,float spec){
 vec3 k=normalize(vec3(-.35,.75,.62)),f=normalize(vec3(.8,.1,.45));
 float d=clamp(dot(n,k)*.62+.38,0.,1.),d2=clamp(dot(n,f)*.5+.5,0.,1.),up=n.y*.5+.5;
 vec3 o=c*(d*d*.92+d2*.22+up*.14+.06);
 vec3 h=normalize(k+v);o+=spec*pow(max(dot(n,h),0.),gloss)*vec3(1.,.97,.95);
 return o;}
`;
const meatFS=`precision highp float;varying vec3 vP,vN,vE;uniform vec3 uF,uG,uTint;uniform float uSolid,uHov,uBand,uBandOn,uXray;uniform vec2 uRg;`+NOISE+LIT+`
void main(){vec3 n=normalize(vN),v=normalize(-vE);if(dot(n,v)<0.)n=-n;
 float fr=pow(1.-abs(dot(n,v)),2.2);
 if(uXray>.5){gl_FragColor=vec4(.80,.16,.18,.30+.25*fr);return;}
 vec3 f=normalize(uF),a=normalize(cross(f,vec3(.31,.2,.93))),b=cross(f,a);
 float w=fbm(vP*11.)*.05;vec3 q=vec3(dot(vP,a)+w,dot(vP,b)+w*.8,dot(vP,f));
 float s1=ns(vec3(q.xy*420.,q.z*14.)),s2=ns(vec3(q.xy*150.,q.z*7.)),s3=ns(vec3(q.xy*46.,q.z*5.));
 float big=fbm(vP*17.+4.);
 float st=s1*.35+s2*.4+s3*.25;
 vec3 c=mix(vec3(.40,.055,.075),vec3(.80,.24,.215),smoothstep(.2,.82,st));
 c=mix(c,vec3(.93,.70,.62),smoothstep(.70,.92,s2*.6+s3*.5)*.55);
 float film=smoothstep(.56,.74,big)*.5;c=mix(c,vec3(.90,.76,.70),film*(.35+.65*s2));
 c*=uTint;
 float in_=smoothstep(uRg.x-.004,uRg.x+.004,vP.x)*(1.-smoothstep(uRg.y-.004,uRg.y+.004,vP.x));
 c=mix(mix(c,vec3(dot(c,vec3(.33)))*1.25+.12,.75),c,in_);
 float bd=uBandOn*(1.-smoothstep(.0105,.0135,abs(vP.x-uBand)));
 n=normalize(n+(s2-.5)*.22*a+(s1-.5)*.16*b);
 vec3 o=light(c,n,v,34.,.30*(.5+s2));
 o=mix(o,o*1.15+vec3(.10,.09,.09),uHov);
 o=mix(o,vec3(1.,.93,.88)*(.55+.45*n.y)+.12,bd*.72);
 float ga=.028+.20*fr+uHov*.16;vec3 gc=mix(uG,vec3(.72,.18,.2),uHov*.8);
 gl_FragColor=vec4(mix(gc,o,smoothstep(0.,.6,uSolid)),mix(ga,1.,uSolid)*mix(1.,in_*.62+.38,uSolid*step(-5.,uRg.x)));}`;
const boneFS=`precision highp float;varying vec3 vP,vN,vE;uniform float uA;uniform vec3 uC;`+NOISE+LIT+`
void main(){vec3 n=normalize(vN),v=normalize(-vE);if(dot(n,v)<0.)n=-n;float g=fbm(vP*vec3(55.,55.,55.));
 vec3 c=uC*mix(.86,1.06,g);n=normalize(n+(g-.5)*.25);gl_FragColor=vec4(light(c,n,v,26.,.10),uA);}`;
// hide: solid on head, feet and tail switch; peeled over the meat
const PEEL=`float peel(vec3 p){float w=(ns(p*22.)-.5)*.022;
 float front=.885+.10*min(p.y-.5,0.)-.42*max(p.y-.5,0.)+w; float t=1.-smoothstep(front-.001,front+.001,p.x);
 t*=smoothstep(-.462+w-.001,-.462+w+.001,p.y);
 float tail=step(p.x,-.868)*step(abs(p.z),.056)*(1.-step(-.05+w,p.y));t*=1.-tail;
 float ck=length((p.xy-vec2(.952,.498))*vec2(1.,.95))-.098-w*.5;t=max(t,(1.-step(.0,ck))*step(.055,abs(p.z))*step(.5,uCheek));return t;}`;
const hideFS=`precision highp float;varying vec3 vP,vN,vE;varying vec2 vU;uniform sampler2D uT;uniform float uPeel,uPass,uCheek;uniform vec3 uG;`+NOISE+LIT+PEEL+`
void main(){vec3 n=normalize(vN),v=normalize(-vE);float back=gl_FrontFacing?0.:1.;if(back>.5)n=-n;
 float reach=smoothstep(0.,1.,clamp((uPeel*1.35-(.95-vP.x)/2.0*.35),0.,1.));float pe=peel(vP)*step(.5,reach);
 if(uPass<.5){if(pe>.5)discard;
  if(back>.5){gl_FragColor=vec4(light(vP.x<-.85?vec3(.10):vec3(.86,.76,.72),n,v,10.,.0),1.);return;}
  vec3 c=texture2D(uT,vU).rgb;float l=dot(c,vec3(.33));c=mix(c*.42,c*.95,smoothstep(.42,.62,l));
  float fur=ns(vec3(vP.xy*190.,vP.z*190.)*vec3(.35,1.,1.));c*=.82+.36*fur;
  gl_FragColor=vec4(light(c,normalize(n+(fur-.5)*.12),v,16.,.10),1.);
 }else{if(pe<.5||back>.5)discard;float fr=pow(1.-abs(dot(n,v)),2.6);gl_FragColor=vec4(uG,.02+.42*fr);}}`;
const G0=new THREE.Vector3(.36,.42,.52), root=new THREE.Group();scene.add(root);
const mk=(fs,u,o)=>new THREE.ShaderMaterial(Object.assign({vertexShader:VS,fragmentShader:fs,uniforms:u,side:THREE.DoubleSide},o));
const parts={}, pick=[], V=k=>({value:k});
Object.keys(D.meta).filter(k=>k.startsWith('m:')).forEach((k,i)=>{const id=k.slice(2),g=geo(k),h=Math.sin(i*12.9898)*.5+.5,h2=Math.sin(i*78.233+1)*.5+.5;
  const u={uF:V(new THREE.Vector3(...D.meta[k].fib)),uG:V(G0),uTint:V(new THREE.Vector3(.90+.2*h,.88+.22*h2,.88+.2*h2)),uSolid:V(0),uHov:V(0),uBand:V(0),uBandOn:V(0),uXray:V(0),uRg:V(new THREE.Vector2(-9,9))};
  const ux=Object.assign({},u,{uXray:V(1)}), mat=mk(meatFS,u,{transparent:true,depthWrite:false}), xm=mk(meatFS,ux,{transparent:true,depthWrite:false,depthFunc:THREE.GreaterDepth,side:THREE.FrontSide});
  const p=parts[id]={id,g,u,mat,to:0,xr:[],ms:[]};
  (id==='oxtail'?[1]:[1,-1]).forEach(sg=>{const m=new THREE.Mesh(g,mat);m.scale.z=sg;m.userData.p=id;m.renderOrder=3;root.add(m);p.ms.push(m);pick.push(m);
    const x=new THREE.Mesh(g,xm);x.scale.z=sg;x.renderOrder=1;x.visible=false;root.add(x);p.xr.push(x)});
});
const bones={};Object.keys(D.meta).filter(k=>k.startsWith('b:')).forEach(k=>{const id=k.slice(2);const c=id==='cart'?[.80,.84,.86]:[.93,.89,.79];
  const m=new THREE.Mesh(geo(k),mk(boneFS,{uA:V(1),uC:V(new THREE.Vector3(...c))},{}));m.renderOrder=1;root.add(m);bones[id]=m});
const hg=geo('hide');weld(hg);const tx=new THREE.TextureLoader().load(D.tex,()=>{dirty=true});tx.flipY=true;tx.anisotropy=4;
const peelU=V(1), hideU=(p)=>({uT:V(tx),uPeel:peelU,uCheek:parts.cheek.u.uSolid,uPass:V(p),uG:V(G0)});
const h0=new THREE.Mesh(hg,mk(hideFS,hideU(0),{})),h1=new THREE.Mesh(hg,mk(hideFS,hideU(1),{transparent:true,depthWrite:false}));h0.renderOrder=0;h1.renderOrder=5;root.add(h0,h1);
// ground shadow
const shU={uS:V(.2)};const sh=new THREE.Mesh(new THREE.PlaneGeometry(3.6,1.9),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:shU,vertexShader:VS,fragmentShader:`varying vec2 vU;uniform float uS;void main(){vec2 q=(vU-.5)*2.;float a=exp(-dot(q*vec2(1.5,2.),q*vec2(1.5,2.)));vec2 f=vec2(abs(q.y)-.19,0.);float l=0.;l+=exp(-(pow((q.x-.27)*9.,2.)+pow(f.x*9.,2.)));l+=exp(-(pow((q.x+.38)*9.,2.)+pow(f.x*9.,2.)));gl_FragColor=vec4(.05,.08,.14,uS*(a*.8+l*.9)*(1.-smoothstep(.8,1.,length(q))));}`}));
sh.rotation.x=-Math.PI/2;sh.position.y=-.822;sh.renderOrder=-1;root.add(sh);
// ---------- steak face
const NM=['long','spin','comp','mult','ilio','psoas','glut'],NP=D.np;let WW=24,WH=18;
function outline(k,s){const K=D.keys[k],S=K.s;if(s<S[0]||s>S[S.length-1])return null;let i=0;while(i<S.length-2&&s>=S[i+1])i++;const t=(s-S[i])/(S[i+1]-S[i]),a=K.p[i],b=K.p[i+1],o=[];for(let j=0;j<NP;j++)o.push([lerp(a[2*j],b[2*j],t),lerp(a[2*j+1],b[2*j+1],t)]);return o}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const L=[],U=[];for(const p of P){while(L.length>1&&x(L[L.length-2],L[L.length-1],p)<=0)L.pop();L.push(p)}for(const p of P.reverse()){while(U.length>1&&x(U[U.length-2],U[U.length-1],p)<=0)U.pop();U.push(p)}U.pop();L.pop();return L.concat(U)}
function resamp(P,n){const S=[0];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];S.push(S[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}const T=S[P.length],o=[];let i=0;for(let k=0;k<n;k++){const q=T*k/n;while(S[i+1]<q)i++;const a=P[i],b=P[(i+1)%P.length],t=(q-S[i])/((S[i+1]-S[i])||1);o.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}return o}
const ROWS=11,tex=new Float32Array(NP*ROWS*4),dt=new THREE.DataTexture(tex,NP,ROWS,THREE.RGBAFormat,THREE.FloatType);dt.minFilter=dt.magFilter=THREE.NearestFilter;
const FW=small.matches?800:1040,FH=FW*.75,rt=new THREE.WebGLRenderTarget(FW,FH,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
const fU={uD:V(dt),uB:V(NM.concat('hull').map(()=>new THREE.Vector4())),uC:V(new THREE.Vector2()),uBone:V(0),uSear:V(0),uT:V(0),uHl:V(-1),uPx:V(WW/FW),uW:V(new THREE.Vector2(24,18))};
const faceM=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:fU,depthTest:false,depthWrite:false,vertexShader:`out vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`precision highp float;in vec2 q;out vec4 oc;uniform sampler2D uD;uniform vec4 uB[8];uniform vec2 uC;uniform float uBone,uSear,uT,uHl,uPx;uniform vec2 uW;`+NOISE+`
vec2 P(int r,int j){return texelFetch(uD,ivec2(j,r),0).xy;}
float sd(int r,vec2 p){vec4 b=uB[r];if(b.z<0.)return 50.;vec2 z=abs(p-b.xy)-b.zw;float o=max(z.x,z.y);if(o>4.)return o;
 vec2 v0=P(r,${NP-1});float d=1e9,s=1.;for(int j=0;j<${NP};j++){vec2 a=P(r,j),e=v0-a,w=p-a,c=w-e*clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.);d=min(d,dot(c,c));bvec3 k=bvec3(p.y>=a.y,p.y<v0.y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;v0=a;}return s*sqrt(d);}
float pl(int r,int n,vec2 p){float d=1e9;for(int j=1;j<n;j++){vec2 a=P(r,j-1),e=P(r,j)-a,w=p-a;d=min(d,length(w-e*clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.)));}return d;}
vec2 cell(vec2 x){vec2 i=floor(x),f=fract(x);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec2 g=vec2(z,y);vec2 o=vec2(h3(vec3(i+g,1.)),h3(vec3(i+g,7.)));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
float vein(vec2 p,float f,float w){vec2 c=cell(p*f);return 1.-smoothstep(0.,w,c.y-c.x);}
void main(){vec2 p=uC+(q-.5)*uW;
 vec2 wob=vec2(fbm(vec3(p*.9,uT*.35))-.5,fbm(vec3(p*.9+9.,uT*.35))-.5);
 vec2 pp=p+wob*.38+(vec2(ns(vec3(p*4.,3.)),ns(vec3(p*4.,8.)))-.5)*.05;
 float md=50.,sm_=0.;int mi=-1;for(int i=0;i<7;i++){float d=sd(i,pp);sm_+=exp(-d/.62);if(d<md){md=d;mi=i;}}
 md-=.19;
 float hu=sd(7,p+wob*.25)-.42;
 float top=smoothstep(-.2,.7,(p.y-uB[7].y)/max(uB[7].w,1.));
 float un=-.62*log(max(sm_,1e-9));float g_=max(hu-top*.45,un-(uT>13.4?1.9:.62+top*.25)),e_=clamp(.5-.5*(hu-top*.45-un+(uT>13.4?1.9:.62+top*.25))/.5,0.,1.);float out_=g_+.5*e_*(1.-e_);
 float rib=pl(8,12,p)-.52-.05*wob.x*4.,sp=pl(9,2,p)-.33,bdy=length(max(abs(p-vec2(0.,-3.1))-vec2(1.6,1.0),0.))-.75;
 float bone=min(min(rib,sp),bdy);
 float shape=out_;if(uBone>.5)shape=min(out_,bone-.12);
 shape=max(shape,-(p.x+.02));
 float al=1.-smoothstep(-uPx,uPx,shape);if(al<=0.){oc=vec4(0.);return;}
 // fat
 float fn=fbm(vec3(p*2.2,uT));vec3 fat=mix(vec3(.93,.84,.74),vec3(.985,.945,.885),fn);
 fat=mix(fat,vec3(.93,.70,.62),smoothstep(.62,.8,fbm(vec3(p*3.7,uT+5.)))*.35);
 fat*=.95+.07*ns(vec3(p*26.,2.));
 vec3 col=fat;float isM=0.;
 if(md<.0){isM=1.;
  float coarse=mi==1?2.6:mi==5?6.2:mi==3?3.2:4.2, amt=mi==0?.52:mi==1?.80:mi==2?.60:mi==5?.12:mi==6?.32:.38;
  vec3 dk=mi==1?vec3(.50,.065,.075):mi==5?vec3(.60,.095,.10):mi==2||mi==3?vec3(.52,.07,.08):vec3(.62,.10,.105);
  vec3 lt=mi==1?vec3(.70,.14,.13):mi==5?vec3(.76,.19,.17):vec3(.80,.20,.18);
  vec2 w2=p+wob*1.6;vec2 c=cell(w2*coarse);float gr=c.y-c.x;
  float id=h3(vec3(floor(w2*coarse),3.));
  col=mix(dk,lt,.35+.45*fbm(vec3(p*1.3,uT*.5+float(mi)))+.25*(fbm(vec3(p*7.,1.))-.4));
  col=mix(col*1.13,col,smoothstep(0.,.16,gr));col*=.95+.10*ns(vec3(p*34.,4.));
  // marbling: thin branching threads that fade in and out
  vec2 m1=p*vec2(1.,1.12)+wob*2.6+float(mi)*3.;float z=uT*.55;
  float th=smoothstep(.36,.66,fbm(vec3(p*.62+float(mi)*5.,z))+amt*.26);
  float r1=1.-abs(2.*fbm(vec3(m1*.85,z))-.98);float r2=1.-abs(2.*fbm(vec3(m1*2.0+4.,z+2.))-.98);
  float mv=smoothstep(.945,.985,r1)*th*1.0+smoothstep(.955,.99,r2)*th*(.45+amt*.6);
  mv+=smoothstep(.80,.88,ns(vec3(m1*3.1,z*2.)))*th*amt*.75;
  col=mix(col,vec3(.955,.86,.79),clamp(mv*(.35+amt*.8),0.,.93));
  if(mi==1){float lm=smoothstep(.62,.92,vein(p*vec2(.55,1.6)+wob*1.4,1.25,.16));col=mix(col,vec3(.94,.82,.75),lm*.5);}
  col=mix(col,col*.80,1.-smoothstep(0.,.22,-md));col=mix(col,vec3(.93,.80,.74),1.-smoothstep(0.,.055,-md));
 }
 if(uBone>.5&&bone<0.){isM=0.;float bn=fbm(vec3(p*9.,2.));col=mix(vec3(.80,.55,.46),vec3(.90,.72,.60),bn);col=mix(col,vec3(.96,.92,.83),1.-smoothstep(.10,.2,-bone));
  if(length(p-vec2(0.,-1.25))<.62)col=vec3(.95,.90,.76);}
 // surface wetness
 float hx=fbm(vec3(p*5.+vec2(.05,0.),2.))-fbm(vec3(p*5.-vec2(.05,0.),2.)),hy=fbm(vec3(p*5.+vec2(0.,.05),2.))-fbm(vec3(p*5.-vec2(0.,.05),2.));
 float sp_=pow(clamp(.5+hx*3.2+hy*3.6,0.,1.),5.);col+=sp_*.16*(1.-uSear*.6);
 if(uSear>0.){float cr=fbm(vec3(p*1.7+20.,1.)),cf=fbm(vec3(p*9.,6.));float l=dot(col,vec3(.4,.4,.2));
  vec3 sm=mix(vec3(.17,.075,.035),vec3(.53,.29,.15),smoothstep(.25,.75,cr*.6+cf*.4));sm=mix(sm,vec3(.80,.57,.31),smoothstep(.42,.75,l)*.75);
  vec3 sf=mix(vec3(.50,.29,.11),vec3(.90,.70,.40),smoothstep(.15,.85,cr*.6+cf*.4));
  vec3 s=mix(sf,sm,isM);if(isM>.5)s=mix(s,vec3(.12,.05,.03),(1.-smoothstep(0.,.13,-md))*.55);
  if(uBone>.5&&bone<0.)s=mix(vec3(.45,.28,.16),vec3(.85,.72,.52),cf);s+=sp_*.12;col=mix(col,s,uSear);}
 col*=.80+.20*smoothstep(0.,.30,-shape);
 if(uHl>=0.){float on=(mi==int(uHl+.5)&&isM>.5)?1.:0.;col=mix(mix(vec3(dot(col,vec3(.33))),col,.35)*.55+.28,col*1.06,on);}
 oc=vec4(clamp(col,0.,1.),al);}`});
const fs=new THREE.Scene(),fc=new THREE.Camera();const fq=new THREE.Mesh(new THREE.PlaneGeometry(2,2),faceM);fq.frustumCulled=false;fs.add(fq);
const fctx=$('#face').getContext('2d');$('#face').width=FW;$('#face').height=FH;const px=new Uint8Array(FW*FH*4),img=fctx.createImageData(FW,FH);
let cur={}, fcx=0,fcy=0;
function setFace(){const s=S.s;cur={};let all=[],top=[];NM.forEach((k,i)=>{let P=outline(k,s);if(k==='comp'&&P&&s>8.4)P=null;if(k==='psoas'&&s<13.4||k==='glut'&&s<17.7||k==='spin'&&s>12.95)P=null;const b=fU.uB.value[i];if(!P){b.set(0,0,-1,-1);return}
    cur[k]=P;put(i,P,b);all=all.concat(P);if(k!=='psoas')top=top.concat(P)});
  // rib or transverse process follows the underside of the top muscles
  const L=[],n=12,um=s<13.4?Math.max(...top.map(p=>p[0]))+.9:interp([[13.4,8],[16,11.5],[18.8,9.5]],s);
  for(let j=0;j<n;j++){const u=lerp(1.4,um,j/(n-1));let lo=9;for(let k=0;k<top.length;k++)if(Math.abs(top[k][0]-u)<1.3)lo=Math.min(lo,top[k][1]);L.push([u,lo===9?null:lo])}
  for(let j=0;j<n;j++)if(L[j][1]===null)L[j][1]=j?L[j-1][1]:0;
  for(let r=0;r<3;r++)for(let j=1;j<n-1;j++)L[j][1]=Math.min(L[j][1],(L[j-1][1]+L[j+1][1])/2+.05);
  L.forEach((p,j)=>{const o=(8*NP+j)*4;tex[o]=p[0];tex[o+1]=p[1]-(s<13.4?.78:.62)});
  const tip=interp([[5,16.6],[7,13.6],[9.5,11],[12,8.8],[14,8],[19,7.6]],s);[[0,-1],[0,tip]].forEach((p,j)=>{const o=(9*NP+j)*4;tex[o]=p[0];tex[o+1]=p[1]});
  let H=all.slice();H.push([.1,Math.min(...top.map(p=>p[1]))+.6],[.1,Math.max(...top.map(p=>p[1]))-.3]);H=resamp(hull(H),NP);for(let q=0;q<4;q++)H=H.map((p,j)=>{const a=H[(j+NP-1)%NP],b=H[(j+1)%NP];return[(a[0]+2*p[0]+b[0])/4,(a[1]+2*p[1]+b[1])/4]});put(7,H,fU.uB.value[7]);
  if(S.bone)H=H.concat(L.map(p=>[p[0],p[1]-1.2]),[[0,-4.4],[2,-4.4]]);
  const xs=H.map(p=>p[0]),ys=H.map(p=>p[1]);fcx=(Math.min(...xs)+Math.max(...xs))/2-(s<13.4?.6:.2);fcy=(Math.min(...ys)+Math.max(...ys))/2;WH=Math.max(18,Math.max(...ys)-Math.min(...ys)+5.2);WW=WH*4/3;fU.uW.value.set(WW,WH);fU.uPx.value=WW/FW;
  dt.needsUpdate=true;fU.uC.value.set(fcx,fcy);fU.uT.value=s;fU.uBone.value=S.bone;fU.uSear.value=S.sear;fU.uHl.value=S.mus?NM.indexOf(S.mus):-1;faceDirty=true;labels()}
function put(r,P,b){let a=1e9,c=1e9,d=-1e9,e=-1e9;P.forEach((p,j)=>{const o=(r*NP+j)*4;tex[o]=p[0];tex[o+1]=p[1];a=Math.min(a,p[0]);d=Math.max(d,p[0]);c=Math.min(c,p[1]);e=Math.max(e,p[1])});b.set((a+d)/2,(c+e)/2,(d-a)/2,(e-c)/2)}
let faceDirty=true;
function drawFace(){faceDirty=false;R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(fs,fc);R.readRenderTargetPixels(rt,0,0,FW,FH,px);R.setRenderTarget(null);
  const o=img.data,row=FW*4;for(let y=0;y<FH;y++)o.set(px.subarray((FH-1-y)*row,(FH-y)*row),y*row);fctx.putImageData(img,0,0)}
const cen=P=>{let x=0,y=0;P.forEach(p=>{x+=p[0];y+=p[1]});return[x/P.length,y/P.length]};
function labels(){const X=u=>200+(u-fcx)/WW*400,Y=v=>150-(v-fcy)/WH*300;let h='';const L=(k,a,b,anc)=>{const t=FACE[k].n;h+=`<line x1="${X(a[0]).toFixed(1)}" y1="${Y(a[1]).toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/><text x="${(b[0]+(anc==='end'?-4:anc==='start'?4:0)).toFixed(1)}" y="${(b[1]+(anc==='middle'?-5:4)).toFixed(1)}" text-anchor="${anc}">${t}</text>`};
  const c=cur;['long','psoas','glut'].forEach(k=>{if(!c[k])return;const m=cen(c[k]),w=fU.uB.value[NM.indexOf(k)];if(w.w>1.05)h+=`<text class="on" text-anchor="middle" x="${X(m[0]).toFixed(1)}" y="${(Y(m[1])+5).toFixed(1)}">${FACE[k].n}</text>`;else L(k,m,[X(m[0])+58,Y(m[1])+24],'start')});
  if(c.spin&&S.s<12.95){const P=c.spin,a=P.reduce((q,p)=>p[1]>q[1]?p:q),m=cen(P);const at=[lerp(a[0],m[0],.6),lerp(a[1],m[1],.55)];L('spin',at,[X(at[0])+34,Y(a[1])-19],'start')}
  const lx=X(0)-10;
  if(c.mult){const m=cen(c.mult);L('mult',m,[lx,Y(m[1])+(c.comp?30:8)],'end')}
  if(c.comp){const m=cen(c.comp);L('comp',m,[lx,Y(m[1])-6],'end')}
  if(c.ilio&&S.s<15.2){const m=cen(c.ilio);L('ilio',m,[Math.min(X(m[0])+16,338),Y(m[1])+(S.bone?52:36)],'middle0');}
  h=h.replace(/text-anchor="middle0"/,'text-anchor="middle" dy="13"');
  h+=`<line class="bar" x1="14" x2="${(14+5/WW*400).toFixed(1)}" y1="286" y2="286"/><text x="14" y="279">5 cm</text>`;$('#facel').innerHTML=h}
function inside(P,x,y){let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!==(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])r=!r;return r}
// ---------- floating slice: real size, lifted out of the back
const slab=new THREE.Group(),slabM=[];for(let i=0;i<15;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(.24,.18),new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,uniforms:{t:V(rt.texture),k:V(i===14?1:.62+.02*i),o:V(1)},vertexShader:VS,fragmentShader:`varying vec2 vU;uniform sampler2D t;uniform float k,o;void main(){vec4 c=texture2D(t,vU);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb*k,o);}`}));m.position.z=-.028+i*.002;m.renderOrder=8;slab.add(m);slabM.push(m)}
slab.visible=false;scene.add(slab);
// ---------- state
const S={cut:'ribeye',view:'cut',s:9.2,bone:0,sear:0,mus:null,hov:null}, byId=Object.fromEntries(CUTS.map(c=>[c.id,c])), owner={};
CUTS.slice().reverse().forEach(c=>{if(c.id!=='t-bone'&&c.id!=='porterhouse')c.p.forEach(p=>owner[p]=c.id)});owner.long_loin=owner.mult_loin=owner.ilio_loin='strip';owner.psoas='tenderloin';
const ZN=[['chuck-eye',5,5.5],['ribeye',5.5,12.5],['strip',12.5,13.4],['t-bone',13.4,15.25],['porterhouse',15.25,18.8]];
const zone=s=>ZN.find(z=>s<z[2])||ZN[4], onBack=()=>ZN.some(z=>z[0]===S.cut);
const PM={long:s=>s<5.5?'long_chuck':s<12.5?'long_rib':'long_loin',spin:s=>s<5.5?'spin_chuck':'spin_rib',comp:s=>s<5.5?'comp_chuck':'comp_rib',mult:s=>s<12.5?'mult_rib':'mult_loin',ilio:s=>s<12.5?'ilio_rib':'ilio_loin',psoas:()=>'psoas',glut:()=>'sirloin'};
let dirty=true;const wake=()=>{dirty=true};
function targets(){const c=byId[S.cut],sel=new Set(c.p.map(p=>p==='glut'?'sirloin':p));const only=S.mus&&onBack()?PM[S.mus](S.s):null;
  for(const k in parts){const p=parts[k];let to=S.view==='hide'?0:S.view==='all'?1:sel.has(k)?(only&&only!==k?.0:1):0;if(S.cut==='porterhouse'&&k==='sirloin'&&!only&&S.view==='cut')to=0;
    p.to=to;const rg=c.rg&&S.view==='cut'&&sel.has(k)?[Xs(c.rg[1]),Xs(c.rg[0])]:[-9,9];p.u.uRg.value.set(...rg);p.xr.forEach(x=>x.visible=S.view!=='all'&&k!=='neck'&&k!=='cheek'&&sel.has(k)&&(!only||only===k)&&!(c.id==='porterhouse'&&k==='sirloin'));
    p.vis=S.view!=='hide'||sel.has(k);const b=onBack()&&S.view==='cut'&&sel.has(k);p.u.uBandOn.value=b?1:0;p.u.uBand.value=Xs(S.s)}
  peelTo=S.view==='hide'?0:1;wake()}
let peelTo=1;
// ---------- camera
const C={az:38,el:24,d:3,t:new THREE.Vector3(.16,.3,0)},T={az:38,el:24,d:3,t:new THREE.Vector3(.16,.3,0)};
// distance at which the whole animal fits beside the cut list, for a given turn
function fit(az,el){const w=stage.clientWidth,h=stage.clientHeight,t=Math.tan(Math.PI/12),c=Math.abs(Math.cos(az*Math.PI/180)),s=Math.abs(Math.sin(az*Math.PI/180)),W=2.1*c+.84*s,H=(back()?2.05:1.8)+.35*Math.abs(Math.sin(el*Math.PI/180)),fw=small.matches?w-20:w-205,fh=small.matches?h-64:h-40;
  return Math.max(W/(2*t*fw/h),H/(2*t*fh/h))+.34*c+.85*s}
const back=()=>onBack()&&S.view==='cut';
function flyTo(v){let az=v[0];while(az-C.az>180)az-=360;while(az-C.az<-180)az+=360;T.az=az;T.el=v[1];T.d=fit(v[0],v[1]);T.t.set(.115,back()?.10:-.0,0);wake()}
function goView(){touched=false;if(S.view==='cut')flyTo(byId[S.cut].v);else flyTo([32,14])}
const size=()=>{const w=stage.clientWidth,h=stage.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;
  const l=small.matches?0:Math.min(170,w*.2);cam.setViewOffset(w,h,-l*.56,small.matches?h*.03:0,w,h);cam.updateProjectionMatrix();wake()};
let touched=false;new ResizeObserver(()=>{size();if(!touched)goView()}).observe(stage);
const ptr=new Map();let moved=0,pinch=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);moved=0;cv.classList.add('drag')});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p){hover(e);return}const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);if(moved>6)touched=true;
  if(ptr.size===2){const[a,b]=[...ptr.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)T.d=clamp(T.d*pinch/q,.7,7);pinch=q}else{T.az-=dx*.32;T.el=clamp(T.el+dy*.28,-60,85)}wake()});
const up=e=>{const had=ptr.delete(e.pointerId);pinch=0;if(!ptr.size)cv.classList.remove('drag');if(had&&moved<7&&e.type==='pointerup'){const h=ray(e);if(h){if(S.view==='hide')S.view='cut';choose(h,false)}}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{S.hov=null;hovTag();wake()});
cv.addEventListener('wheel',e=>{e.preventDefault();T.d=clamp(T.d*Math.exp(e.deltaY*.0012),.7,7);wake()},{passive:false});
cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,6],ArrowDown:[0,-6]}[e.key];if(k){T.az+=k[0];T.el=clamp(T.el+k[1],-60,85);e.preventDefault();wake()}else if(e.key==='+'||e.key==='-'){T.d=clamp(T.d*(e.key==='+'?.9:1.1),.7,7);wake()}});
const rc=new THREE.Raycaster(),mp=new THREE.Vector2();
function ray(e){const r=cv.getBoundingClientRect();mp.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);rc.setFromCamera(mp,cam);const h=rc.intersectObjects(pick,false);if(!h.length)return null;
  if(S.view==='cut'){const c=byId[S.cut],s=h.find(x=>c.p.includes(x.object.userData.p));if(s)return S.cut}return owner[h[0].object.userData.p]}
let hq=null;function hover(e){if(e.pointerType==='touch')return;hq=e;wake()}
// ---------- tags
const tags=$('#tags'),mkTag=c=>{const d=document.createElement('div');d.className='tag '+c;d.innerHTML='<span></span>';d.hidden=true;tags.append(d);return d},tCut=mkTag('cut'),tHov=mkTag('hov'),tA=mkTag(''),tB=mkTag(''),v3=new THREE.Vector3();
const proj=(x,y,z)=>{v3.set(x,y,z).project(cam);const w=stage.clientWidth,h=stage.clientHeight;return[(v3.x*.5+.5)*w,(.5-v3.y*.5)*h]};
const place=(t,p,txt)=>{t.hidden=!p;if(p){t.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;if(txt!=null&&t.firstChild.textContent!==txt)t.firstChild.textContent=txt}};
let hxy=[0,0];function hovTag(){const c=S.hov&&byId[S.hov];place(tHov,c&&!(S.hov===S.cut&&S.view==='cut')?hxy:null,c?c.n:'');cv.style.cursor=c&&!ptr.size?'pointer':''}
function overlay(){const back=onBack()&&S.view==='cut',ln=$('#leadl'),c=byId[S.cut],near=Math.cos(C.az*Math.PI/180)>=0?1:-1;
  if(back){const a=proj(Xs(S.s),Y0(S.s)+.10,.02*near),b=proj(slab.position.x,slab.position.y,slab.position.z);
    place(tCut,null);ln.style.display='';ln.setAttribute('x1',a[0]);ln.setAttribute('y1',a[1]);ln.setAttribute('x2',b[0]);ln.setAttribute('y2',b[1]+18);
    const rr=S.cut==='ribeye'?[6,12]:S.cut==='chuck-eye'?[1,5]:null;const f=(t,i)=>{const q=D.ribs[i][1];place(t,proj(q[0],q[1],(q[2]+.03)*near),'Rib '+i)};
    if(rr&&!small.matches){f(tA,rr[0]);f(tB,rr[1])}else{place(tA,null);place(tB,null)}
  }else{place(tA,null);place(tB,null);
    if(S.view==='all'){place(tCut,null);ln.style.display='none';return}
    const p=parts[c.p[0]],bb=p.g.boundingBox,bs=p.g.boundingSphere.center,a=proj(bs.x,bs.y,bs.z*near);const b=[a[0],Math.max(a[1]-stage.clientHeight*.27,small.matches?64:44)];
    place(tCut,b,c.n);ln.style.display='';ln.setAttribute('x1',a[0]);ln.setAttribute('y1',a[1]);ln.setAttribute('x2',b[0]);ln.setAttribute('y2',b[1]+14)}}
// ---------- frame loop, draws only when something changed
let lt=0;function frame(t){requestAnimationFrame(frame);const dtm=Math.min((t-lt)/1000,.05);lt=t;if(document.hidden)return;
  if(hq){const e=hq;hq=null;const r=cv.getBoundingClientRect();hxy=[e.clientX-r.left,e.clientY-r.top];const h=ptr.size?null:ray(e);if(h!==S.hov){S.hov=h;dirty=true}hovTag()}
  if(!dirty&&!faceDirty)return;dirty=false;
  if(faceDirty)drawFace();
  const k=calm||BOOT?1:1-Math.exp(-dtm*6.5);let mv=0;const ap=(o,f,to,e)=>{const d=to-o[f];if(Math.abs(d)>e){o[f]+=d*k;mv=1}else o[f]=to};
  ['az','el'].forEach(f=>ap(C,f,T[f],.02));ap(C,'d',T.d,.0008);['x','y','z'].forEach(f=>ap(C.t,f,T.t[f],.0003));
  const hp=S.hov?byId[S.hov].p:[];
  for(const n in parts){const p=parts[n],u=p.u;ap(u.uSolid,'value',p.to,.012);ap(u.uHov,'value',S.hov&&hp.includes(n)&&owner[n]===S.hov&&!(S.view==='cut'&&S.hov===S.cut)?1:0,.02);const so=u.uSolid.value>.45,vis=p.vis!==false||u.uSolid.value>.02;
    p.mat.depthWrite=so;p.ms.forEach(m=>{m.visible=vis;m.renderOrder=so?2:4})}
  ap(peelU,'value',peelTo,.004);for(const b in bones)bones[b].visible=peelU.value>.03;
  const a=C.az*Math.PI/180,e=C.el*Math.PI/180;cam.position.set(C.t.x+C.d*Math.cos(e)*Math.sin(a),C.t.y+C.d*Math.sin(e),C.t.z+C.d*Math.cos(e)*Math.cos(a));cam.lookAt(C.t);cam.updateMatrixWorld();
  slab.visible=onBack()&&S.view==='cut';if(slab.visible){const x=Xs(S.s);slab.position.set(x+.02,Y0(S.s)+.36,0);const sc=small.matches?1.15:1.25;slab.scale.set(sc*WH/18,sc*WH/18,sc);slab.rotation.set(0,0,0);const w=((C.az%360)+360)%360,face=w>270?w-360:w;slab.rotation.order='YXZ';slab.rotation.y=(face+(Math.sin(a)>=0?-1:1)*-16)*Math.PI/180;slab.rotation.x=-(C.el*.55)*Math.PI/180}
  R.render(scene,cam);overlay();if(mv)dirty=true}
// ---------- panel
const rn=s=>{const i=Math.round(s);return s<13.45?'Rib '+i:'Lumbar vertebra '+clamp(i-13,1,6)};
function tell(){const s=S.s;if(S.cut!=='ribeye')return'';return s<8?'<b>Is this yours?</b> A big cap, a small extra muscle near the spine and a rounder eye point to the <b>shoulder end</b>, ribs 6 to 8. It is the fattier, more varied end.':s<10.7?'<b>Is this yours?</b> A clear cap, a wide eye and no extra muscle near the spine point to the <b>middle</b>, around ribs 8 to 10.':'<b>Is this yours?</b> A long eye with only a thin cap left on top points to the <b>loin end</b>, ribs 11 and 12. It is leaner and close to a strip steak.'}
function panel(full){const c=byId[S.cut],bk=onBack();$('#name').textContent=c.n;$('#de').innerHTML=c.de?'At a German butcher: <b>'+c.de+'</b>':'No fixed name at a German butcher';
  $('#steak').hidden=!bk;$('#partsec').hidden=!bk;
  if(bk){$('#so').textContent=rn(S.s);const ks=NM.filter(k=>cur[k]&&!(k==='ilio'&&S.s>15.2)&&!(k==='spin'&&S.s>12.95)),key=ks.join()+S.mus;if($('#parts').dataset.k!==key){$('#parts').dataset.k=key;const f=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.m:null;$('#parts').innerHTML=ks.map(k=>`<li><button type="button" data-m="${k}" aria-pressed="${S.mus===k}"><span><b>${FACE[k].n}</b>${FACE[k].lat!==FACE[k].n?`<i>${FACE[k].lat}</i>`:''}</span><span>${FACE[k].t}</span></button></li>`).join('');if(f){const b=$(`#parts [data-m=${f}]`);b&&b.focus()}}
    document.querySelectorAll('#zones button').forEach(b=>b.classList.toggle('on',b.dataset.z===S.cut))}
  const t=tell();$('#tell').hidden=!t;$('#tell').innerHTML=t;
  if(full){$('#facts').innerHTML=[['Where',c.w],['Its job',c.j],['On the plate',c.l],['Cook it',c.c]].map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');rank(c);
    document.querySelectorAll('#cuts button').forEach(b=>{const on=b.dataset.c===c.id;b.setAttribute('aria-pressed',on);if(on&&(small.matches||BOOT)){const n=$('#cuts');small.matches?n.scrollTo({left:b.offsetLeft-60,behavior:BOOT||calm?'auto':'smooth'}):0}})}
  document.querySelectorAll('#view button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.view))}
function rank(c){const el=$('#rank'),W=400,x=v=>6+(v-6.5)/(15-6.5)*(W-12),hit=SHEAR.map(r=>{const same=SHEAR.filter(q=>q[1]===r[1]);return[...r,(same.length>1?'tied for rank ':'rank ')+(SHEAR.indexOf(same[0])+1)+' of 40']}).filter(r=>c.sh.includes(r[0]));
  if(!hit.length){el.innerHTML='<h3 class="h">Tenderness</h3><p>This cut was not part of the 40-muscle tenderness ranking.</p>';return}
  let h='',y0=20;const pos=hit.map(r=>({t:r[0],x:x(r[1]),v:r[1]}));const rows=[];pos.forEach(p=>{const w=p.t.length*6.5;let a=clamp(p.x-w/2,0,W-w),r=0;while(rows[r]!=null&&a<rows[r]+10)r++;rows[r]=a+w;p.a=a;p.r=r;p.w=w});const nr=rows.length,base=nr*17+6;
  SHEAR.forEach(r=>h+=`<line class="t" x1="${x(r[1])}" x2="${x(r[1])}" y1="${base+6}" y2="${base+20}"/>`);
  pos.forEach(p=>{const y=base-(nr-1-p.r)*0-(p.r)*17;h+=`<line class="k" x1="${p.x}" x2="${p.x}" y1="${y+3}" y2="${base+22}" ${p.r?'style="stroke-width:1.2"':''}/><line class="k" x1="${p.x}" x2="${p.x}" y1="${base+4}" y2="${base+22}"/><text class="k" x="${p.a+p.w/2}" y="${y-2}" text-anchor="middle">${p.t}</text>`});
  h+=`<text x="0" y="${base+38}">Most tender</text><text x="${W}" y="${base+38}" text-anchor="end">Toughest</text>`;
  el.innerHTML=`<h3 class="h">Tenderness</h3><svg viewBox="0 0 ${W} ${base+42}" role="img" aria-label="${hit.map(r=>r[0]+', '+r[2]).join('; ')}">${h}</svg><p>${hit.map(r=>`${r[0]}: ${r[1].toFixed(2)} lb, ${r[2]}`).join('. ')}. Each tick is one beef muscle, placed by the force needed to cut through it after dry cooking. Slow braising changes the picture for tough cuts.</p>`}
function choose(id,setS=true,fly=true){const c=byId[id],same=S.cut===id;S.cut=id;S.mus=null;if(S.view!=='cut')S.view='cut';if(setS&&c.s||(!same&&c.s&&zone(S.s)[0]!==id)){S.s=c.s;if(id==='t-bone'||id==='porterhouse')setBone(1);else if(id==='ribeye'||id==='strip'||id==='chuck-eye')setBone(0)}$('#s').value=S.s;if(onBack())setFace();targets();if(fly&&!(same&&!setS))goView();panel(true);
  if(!BOOT)try{history.replaceState(null,'','#'+id)}catch(e){}if(!small.matches&&!same)$('#tray').scrollTop=0}
function setBone(b){S.bone=b;document.querySelectorAll('#bone button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.b===b))}
$('#cuts').innerHTML=GROUPS.map((g,i)=>`<section><h2>${g}</h2><ul>${CUTS.filter(c=>c.g===i).map(c=>`<li><button type="button" data-c="${c.id}">${c.n}</button></li>`).join('')}</ul></section>`).join('');
$('#cuts').addEventListener('click',e=>{const b=e.target.closest('button');b&&choose(b.dataset.c)});
$('#cuts').addEventListener('pointerover',e=>{const b=e.target.closest('button');if(e.pointerType!=='touch'&&S.view!=='hide'){S.hov=b?b.dataset.c:null;wake()}});$('#cuts').addEventListener('pointerleave',()=>{S.hov=null;wake()});
$('#zones').innerHTML=ZN.map(z=>{const l=(z[1]-5)/13.8*100,w=(z[2]-z[1])/13.8*100;return`<button type="button" data-z="${z[0]}" title="${byId[z[0]].n}" style="left:${l}%;width:calc(${w}% - 2px)">${{'chuck-eye':'','strip':''}[z[0]]??byId[z[0]].n}</button>`}).join('');
document.querySelectorAll('#zones button').forEach(b=>b.setAttribute('aria-label',byId[b.dataset.z].n));
$('#zones').addEventListener('click',e=>{const b=e.target.closest('button');b&&choose(b.dataset.z)});
$('#s').addEventListener('input',e=>{S.s=+e.target.value;const z=zone(S.s)[0],ch=z!==S.cut;if(ch){S.cut=z;S.mus=null;S.view='cut';if(z==='t-bone'||z==='porterhouse')setBone(1);try{history.replaceState(null,'','#'+z)}catch(e){}}setFace();targets();panel(ch)});
$('#parts').addEventListener('click',e=>{const b=e.target.closest('button');if(b)muscle(b.dataset.m)});
function muscle(k){S.mus=S.mus===k?null:k;setFace();targets();panel(false)}
$('#face').addEventListener('click',e=>{const r=e.target.getBoundingClientRect(),x=fcx+((e.clientX-r.left)/r.width-.5)*WW,y=fcy+(.5-(e.clientY-r.top)/r.height)*WH,k=NM.find(k=>cur[k]&&inside(cur[k],x,y));if(k)muscle(k);else if(S.mus)muscle(S.mus)});
$('#bone').addEventListener('click',e=>{const b=e.target.closest('button');if(b){setBone(+b.dataset.b);setFace()}});
$('#sear').addEventListener('click',e=>{const b=e.target.closest('button');if(b){S.sear=+b.dataset.c;document.querySelectorAll('#sear button').forEach(x=>x.setAttribute('aria-pressed',x===b));setFace()}});
$('#view').addEventListener('click',e=>{const b=e.target.closest('button');if(b){S.view=b.dataset.v;S.mus=null;if(onBack())setFace();targets();goView();panel(false)}});
function theme(){const c=getComputedStyle(document.documentElement);G0.set(...c.getPropertyValue('--ghost').split(',').map(Number));shU.uS.value=+c.getPropertyValue('--shadow');wake()}
theme();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
let BOOT=true;const hs=()=>decodeURIComponent(location.hash.slice(1));
size();choose(byId[hs()]?hs():'ribeye');/*DEBUG*/
addEventListener('hashchange',()=>{const h=hs();if(byId[h]&&h!==S.cut)choose(h)});
let n=0;(function b(){if(n++<3)requestAnimationFrame(b);else BOOT=false})();requestAnimationFrame(frame);
})();
