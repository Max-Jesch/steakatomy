(function(){
const $=q=>document.querySelector(q), stage=$('#stage'), cv=$('#gl');
if(!window.THREE||!window.COW_DATA){stage.insertAdjacentHTML('beforeend',`<p class="err">${L.ui.err3d}</p>`);return}
// unpack: base64, then deflate, then the decoder that comes with the cow model
function inflate(s,size){const o=new Uint8Array(size);let p=0,b=0,n=0,q=0;
  const need=k=>{while(n<k){b|=s[p++]<<n;n+=8}}, bits=k=>{need(k);const v=b&(1<<k)-1;b>>>=k;n-=k;return v};
  const tree=L=>{let m=0;L.forEach(l=>{if(l>m)m=l});const c=new Uint16Array(17),x=new Uint16Array(18),t=new Uint16Array(1<<m);L.forEach(l=>c[l]++);c[0]=0;for(let i=1;i<=m;i++)x[i+1]=(x[i]+c[i])<<1;
    L.forEach((l,y)=>{if(!l)return;let k=x[l]++,r=0;for(let i=0;i<l;i++)r|=(k>>i&1)<<(l-1-i);for(;r<1<<m;r+=1<<l)t[r]=y<<4|l});return{t,m}};
  const sym=T=>{need(T.m);const e=T.t[b&(1<<T.m)-1],l=e&15;b>>>=l;n-=l;return e>>4};
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  for(let last=0;!last;){last=bits(1);const ty=bits(2);let A,Z;
    if(ty===0){bits(n&7);p-=n>>3;b=n=0;const l=s[p]|s[p+1]<<8;p+=4;o.set(s.subarray(p,p+l),q);p+=l;q+=l;continue}
    if(ty===1){const l=[];for(let i=0;i<288;i++)l.push(i<144?8:i<256?9:i<280?7:8);A=tree(l);Z=tree(Array(30).fill(5))}
    else{const h=bits(5)+257,d=bits(5)+1,c=bits(4)+4,l=Array(19).fill(0);for(let i=0;i<c;i++)l[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=bits(3);const T=tree(l),a=[];while(a.length<h+d){const y=sym(T);if(y<16)a.push(y);else{const v=y===16?a[a.length-1]:0;let k=y===16?3+bits(2):y===17?3+bits(3):11+bits(7);while(k--)a.push(v)}}A=tree(a.slice(0,h));Z=tree(a.slice(h))}
    for(;;){const y=sym(A);if(y<256){o[q++]=y;continue}if(y===256)break;let l=LB[y-257]+bits(LE[y-257]);const d=sym(Z),f=q-DB[d]-bits(d<4?0:(d>>1)-1);for(let i=0;i<l;i++)o[q+i]=o[f+i];q+=l}}
  return o}
const tr=(k,...a)=>L.ui[k].replace(/\{(\d)\}/g,(m,i)=>a[i]);
const D=COW_DATA, bin=atob(D.buf), Z8=new Uint8Array(bin.length);
for(let i=0;i<bin.length;i++)Z8[i]=bin.charCodeAt(i);
const COW=Object.fromEntries(decodeCow(D,inflate(Z8,D.raw)).map(p=>[p.id,p]));
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, small=matchMedia('(max-width:860px)');
let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:false})}catch(e){stage.insertAdjacentHTML('beforeend',`<p class="err">${L.ui.errgl}</p>`);return}
R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.outputEncoding=THREE.LinearEncoding;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(30,1,.05,20);
// ---------- spine stations: 1..13 thoracic, 14..19 lumbar, measured on the skeleton
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const interp=(T,x)=>{for(let i=1;i<T.length;i++)if(x<=T[i][0])return lerp(T[i-1][1],T[i][1],clamp((x-T[i-1][0])/(T[i][0]-T[i-1][0]),0,1));return T[T.length-1][1]};
const tab=(T,s)=>{const i=clamp(Math.floor(s),0,T.length-2);return lerp(T[i],T[i+1],s-i)}, Xs=s=>tab(D.st,s), Y0=s=>tab(D.canal,s);
const sOf=x=>{const T=D.st;let i=0;while(i<T.length-2&&x<T[i+1])i++;return i+(T[i]-x)/(T[i]-T[i+1])};
// ---------- geometry
function geo(k){const m=COW[k],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.position,3));g.setIndex(new THREE.BufferAttribute(m.index,1));
  if(m.uv){g.setAttribute('fuv',new THREE.BufferAttribute(m.uv,2));g.setAttribute('tendon',new THREE.BufferAttribute(m.tendon,1,true))}
  g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g}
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
const meatVS=`attribute vec2 fuv;attribute float tendon;varying vec3 vP,vN,vE;varying vec2 vF;varying float vK;void main(){vP=position;vF=fuv;vK=tendon;vN=normalMatrix*normal;vec4 e=modelViewMatrix*vec4(position,1.);vE=e.xyz;gl_Position=projectionMatrix*e;}`;
const meatFS=`precision highp float;varying vec3 vP,vN,vE;varying vec2 vF;varying float vK;uniform vec3 uG,uTint;uniform float uSolid,uHov,uBand,uBandOn,uXray;uniform vec2 uRg;`+NOISE+LIT+`
void main(){vec3 n=normalize(vN),v=normalize(-vE);if(dot(n,v)<0.)n=-n;
 float fr=pow(1.-abs(dot(n,v)),2.2);
 if(uXray>.5){if(vP.x<uRg.x||vP.x>uRg.y)discard;gl_FragColor=vec4(.80,.16,.18,.30+.25*fr);return;}
 if(uSolid<.004){gl_FragColor=vec4(mix(uG,vec3(.72,.18,.2),uHov*.8),.028+.20*fr+uHov*.16);return;}
 // vF: metres along and across the fibres. vK: share of tendon, or a cut face
 float cut=step(.93,vK),ten=(1.-cut)*smoothstep(.12,.84,vK),fy=max(fwidth(vF.y),1e-6);
 float s1=mix(.5,ns(vec3(vF.y*820.,1.5,vF.x*15.)),clamp(1.5-fy*820.,0.,1.)),s2=mix(.5,ns(vec3(vF.y*300.,5.5,vF.x*8.)),clamp(1.5-fy*300.,0.,1.)),s3=ns(vec3(vF.y*85.,9.5,vF.x*5.));
 if(cut>.5){s1=ns(vP*430.);s2=ns(vP*170.);s3=ns(vP*55.);}
 float big=fbm(vP*17.+4.),st=s1*.35+s2*.4+s3*.25;
 vec3 c=mix(vec3(.40,.055,.075),vec3(.80,.24,.215),smoothstep(.2,.82,st));
 c=mix(c,vec3(.93,.70,.62),smoothstep(.70,.92,s2*.6+s3*.5)*.55);
 float film=smoothstep(.58,.80,big)*.24;c=mix(c,vec3(.90,.76,.70),film*(.35+.65*s2));
 c=mix(c,vec3(.93,.88,.80)*(.86+.2*s2),ten*.9);
 c*=uTint;
 float in_=smoothstep(uRg.x-.004,uRg.x+.004,vP.x)*(1.-smoothstep(uRg.y-.004,uRg.y+.004,vP.x));
 c=mix(mix(c,vec3(dot(c,vec3(.33)))*1.25+.12,.75),c,in_);
 float bd=uBandOn*(1.-smoothstep(.0105,.0135,abs(vP.x-uBand)));
 vec3 gv=normalize(dFdx(vE)*dFdy(vF.y)-dFdy(vE)*dFdx(vF.y)+1e-9);n=normalize(n+((s2-.5)*.20+(s1-.5)*.14)*gv*(1.-cut));
 vec3 o=light(c,n,v,34.,.30*(.5+s2));
 o=mix(o,o*1.15+vec3(.10,.09,.09),uHov);
 o=mix(o,vec3(1.,.93,.88)*(.55+.45*n.y)+.12,bd*.72);
 float ga=.028+.20*fr+uHov*.16;vec3 gc=mix(uG,vec3(.72,.18,.2),uHov*.8);
 gl_FragColor=vec4(mix(gc,o,smoothstep(0.,.6,uSolid)),mix(ga,1.,uSolid)*mix(1.,in_*.62+.38,uSolid*step(-5.,uRg.x)));}`;
const organFS=`precision highp float;varying vec3 vP,vN,vE;uniform vec3 uC;uniform float uHov,uA;`+NOISE+LIT+`
void main(){vec3 n=normalize(vN),v=normalize(-vE);if(dot(n,v)<0.)n=-n;float g=fbm(vP*24.),h=ns(vP*150.);vec3 c=uC*mix(.80,1.14,g)*mix(.95,1.05,h);n=normalize(n+(h-.5)*.10);
 vec3 o=light(c,n,v,40.,.34);o=mix(o,o*1.2+vec3(.12,.11,.11),uHov);gl_FragColor=vec4(o,uA);}`;
const boneFS=`precision highp float;varying vec3 vP,vN,vE;uniform float uA,uHorn;uniform vec3 uC;`+NOISE+LIT+`
void main(){vec3 n=normalize(vN),v=normalize(-vE);if(dot(n,v)<0.)n=-n;float g=fbm(vP*vec3(55.,55.,55.));
 vec3 c=uC*mix(.86,1.06,g);if(uHorn>.5){float t=smoothstep(.10,.15,abs(vP.z))*step(.27,vP.y);c=mix(c,mix(vec3(.80,.73,.60),vec3(.13,.11,.10),smoothstep(.17,.285,abs(vP.z)))*mix(.9,1.05,g),t);}n=normalize(n+(g-.5)*.25);gl_FragColor=vec4(light(c,n,v,26.,.10),uA);}`;
// hide: solid on head, feet and tail switch, peeled over the meat. uFull peels the rest too
// uK 0: the skin, 1: ears and tail switch
const PEEL=`float peel(vec3 p){float w=(ns(p*22.)-.5)*.022,all=step(ns(p*31.)*.98+.01,uFull);if(uK>.5)return all;
 float front=.812+.07*max(.12-p.y,0.)+w;float t=1.-smoothstep(front-.001,front+.001,p.x);
 float foot=mix(-.285,-.405,step(-.4,p.x))+w;t*=smoothstep(foot-.001,foot+.001,p.y);
 t*=1.-step(p.x,-1.092)*step(abs(p.z),.05)*(1.-step(.055+w,p.y));
 float ck=length((p.xy-vec2(.936,.232))*vec2(1.06,.96))-.108-w*.5;t=max(t,(1.-step(.0,ck))*step(.035,abs(p.z))*step(.5,uCheek));return max(t,all);}`;
const hideFS=`precision highp float;varying vec3 vP,vN,vE;uniform float uPeel,uPass,uCheek,uFull,uK;uniform vec3 uG;`+NOISE+LIT+PEEL+`
// coat: near black, warmer where the light catches it, a pale ring behind a dark wet muzzle, bare skin on the teats
vec3 coat(vec3 p,out float gl){float az=abs(p.z),fur=.6*ns(p*vec3(70.,190.,190.)+3.*ns(p*20.))+.4*ns(p*vec3(170.,430.,430.)),big=fbm(p*6.);vec3 c=mix(vec3(.085,.070,.066),vec3(.205,.150,.122),smoothstep(.3,.75,big))*(.72+.5*fur);gl=.10;
 float m=p.x-.12*(p.y-.12);float ring=smoothstep(1.085,1.125,m)*(1.-smoothstep(1.150,1.172,m));c=mix(c,vec3(.62,.52,.43)*(.8+.3*fur),ring*.85);
 float nose=smoothstep(1.150,1.172,m);c=mix(c,vec3(.085,.075,.08)*(.8+.4*ns(p*260.)),nose);gl=mix(gl,.42,nose);
 float ey=length(vec3(p.x-1.031,p.y-.319,az-.098));c=mix(c,vec3(.42,.32,.25)*(.75+.5*fur),smoothstep(.026,.034,ey)*(1.-smoothstep(.038,.062,ey))*.55);c*=mix(.4,1.,smoothstep(.020,.028,ey));
 float bag=smoothstep(.155,.10,length(vec3((p.x+.75)*.9,p.y+.20,p.z)))*step(p.y,-.10);c=mix(c,vec3(.70,.47,.43)*(.9+.15*fur),bag*step(uK,.5));return c;}
void main(){vec3 n=normalize(vN),v=normalize(-vE);float back=gl_FrontFacing?0.:1.;if(back>.5)n=-n;
 float reach=smoothstep(0.,1.,clamp((uPeel*1.35-(1.2-vP.x)/2.4*.35),0.,1.));float pe=peel(vP)*step(.5,reach);
 if(uPass<.5){if(pe>.5)discard;
  if(back>.5){gl_FragColor=vec4(light(vP.x<-1.08?vec3(.10):vec3(.86,.76,.72),n,v,10.,.0),1.);return;}
  float gl,fur=.6*ns(vP*vec3(70.,190.,190.)+3.*ns(vP*20.))+.4*ns(vP*vec3(170.,430.,430.));vec3 c=coat(vP,gl);
  gl_FragColor=vec4(light(c,normalize(n+(fur-.5)*.14),v,gl>.2?30.:14.,gl),1.);
 }else{if(pe<.5||back>.5)discard;float fr=pow(1.-abs(dot(n,v)),2.6);gl_FragColor=vec4(uG,.02+.42*fr);}}`;
const hoofFS=`precision highp float;varying vec3 vP,vN,vE;`+NOISE+LIT+`void main(){vec3 n=normalize(vN),v=normalize(-vE);if(dot(n,v)<0.)n=-n;float b=ns(vec3(vP.x*30.,vP.y*260.,vP.z*30.));vec3 c=mix(vec3(.10,.085,.08),vec3(.23,.20,.18),b*.6+.3*ns(vP*60.));gl_FragColor=vec4(light(c,n,v,24.,.16),1.);}`;
const eyeFS=`precision highp float;varying vec3 vP,vN,vE;`+LIT+`void main(){vec3 n=normalize(vN),v=normalize(-vE);gl_FragColor=vec4(light(vec3(.045,.03,.025),n,v,90.,.8),1.);}`;
const G0=new THREE.Vector3(.36,.42,.52), root=new THREE.Group();scene.add(root);
const mk=(fs,u,o)=>new THREE.ShaderMaterial(Object.assign({vertexShader:VS,fragmentShader:fs,uniforms:u,side:THREE.DoubleSide},o));
const parts={}, pick=[], V=k=>({value:k});
Object.keys(COW).filter(k=>k.startsWith('m:')).forEach((k,i)=>{const id=k.slice(2),g=geo(k),h=Math.sin(i*12.9898)*.5+.5,h2=Math.sin(i*78.233+1)*.5+.5;
  const u={uG:V(G0),uTint:V(new THREE.Vector3(.90+.2*h,.88+.22*h2,.88+.2*h2)),uSolid:V(0),uHov:V(0),uBand:V(0),uBandOn:V(0),uXray:V(0),uRg:V(new THREE.Vector2(-9,9))};
  const ux=Object.assign({},u,{uXray:V(1)}), mat=mk(meatFS,u,{vertexShader:meatVS,transparent:true,depthWrite:false,side:THREE.FrontSide}), xm=mk(meatFS,ux,{vertexShader:meatVS,transparent:true,depthWrite:false,depthFunc:THREE.GreaterDepth,side:THREE.FrontSide});
  const p=parts[id]={id,g,u,mat,to:0,xr:[],ms:[],mus:COW[k].mus,loose:id==='rest'||id==='cover'};
  (COW[k].mirror?[1,-1]:[1]).forEach(sg=>{const m=new THREE.Mesh(g,mat);m.scale.z=sg;m.userData.p=id;m.renderOrder=3;root.add(m);p.ms.push(m);pick.push(m);
    if(p.loose)return;const x=new THREE.Mesh(g,xm);x.scale.z=sg;x.renderOrder=1;x.visible=false;root.add(x);p.xr.push(x)});
});
// everything drawn plainly: bones, cartilage, tendons, organs, hooves, eyes
const both=(k,mat,order)=>{const g=geo(k);return(COW[k].mirror?[1,-1]:[1]).map(sg=>{const m=new THREE.Mesh(g,mat);m.scale.z=sg;m.renderOrder=order;root.add(m);return m})};
const bones={};Object.keys(COW).filter(k=>/^[bct]:/.test(k)).forEach(k=>{const c={b:[.93,.89,.79],c:[.80,.84,.86],t:[.90,.87,.80]}[k[0]];bones[k]=both(k,mk(boneFS,{uA:V(1),uHorn:V(+(k==='b:skull')),uC:V(new THREE.Vector3(...c))},{}),1)});
const organs={},pickO=[];Object.keys(ORGANS).forEach(id=>{const glass=id==='diaphragm',u={uC:V(new THREE.Vector3(...ORGANS[id][1])),uHov:V(0),uA:V(glass?.3:1)};const ms=both(id==='udder'?'h:udder':'o:'+id,mk(organFS,u,glass?{transparent:true,depthWrite:false,side:THREE.FrontSide}:{}),glass?4:1);ms.forEach(m=>{m.userData.o=id;m.visible=false;pickO.push(m)});organs[id]={u,ms}});
both('h:hoof',mk(hoofFS,{},{}),1);both('h:eye',mk(eyeFS,{},{}),1);
const peelU=V(1), fullU=V(0), hideU=(p,k)=>({uPeel:peelU,uFull:fullU,uK:V(k),uCheek:parts.cheek.u.uSolid,uPass:V(p),uG:V(G0)});
[['h:skin',0],['h:ear',1],['h:switch',1]].forEach(([k,w])=>{both(k,mk(hideFS,hideU(0,w),{}),0);both(k,mk(hideFS,hideU(1,w),{transparent:true,depthWrite:false}),5)});
// ground shadow
const shU={uS:V(.2)};const sh=new THREE.Mesh(new THREE.PlaneGeometry(3.6,1.9),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:shU,vertexShader:VS,fragmentShader:`varying vec2 vU;uniform float uS;void main(){vec2 q=(vU-.5)*2.;float a=exp(-dot(q*vec2(1.5,2.),q*vec2(1.5,2.)));vec2 f=vec2(abs(q.y)-.22,0.);float l=0.;l+=exp(-(pow((q.x-.19)*9.,2.)+pow(f.x*9.,2.)));l+=exp(-(pow((q.x+.53)*9.,2.)+pow(f.x*9.,2.)));gl_FragColor=vec4(.05,.08,.14,uS*(a*.8+l*.9)*(1.-smoothstep(.8,1.,length(q))));}`}));
sh.rotation.x=-Math.PI/2;sh.position.y=-.801;sh.renderOrder=-1;root.add(sh);
// ---------- steak face
const NM=['long','spin','comp','mult','ilio','psoas','glut'],NP=D.np;let WW=24,WH=18;
function outline(k,s){const K=D.keys[k],S=K.s;if(s<S[0]||s>S[S.length-1])return null;let i=0;while(i<S.length-2&&s>=S[i+1])i++;const t=(s-S[i])/(S[i+1]-S[i]),a=K.p[i],b=K.p[i+1],o=[];for(let j=0;j<NP;j++)o.push([lerp(a[2*j],b[2*j],t),lerp(a[2*j+1],b[2*j+1],t)]);return o}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const L=[],U=[];for(const p of P){while(L.length>1&&x(L[L.length-2],L[L.length-1],p)<=0)L.pop();L.push(p)}for(const p of P.reverse()){while(U.length>1&&x(U[U.length-2],U[U.length-1],p)<=0)U.pop();U.push(p)}U.pop();L.pop();return L.concat(U)}
function resamp(P,n){const S=[0];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];S.push(S[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}const T=S[P.length],o=[];let i=0;for(let k=0;k<n;k++){const q=T*k/n;while(S[i+1]<q)i++;const a=P[i],b=P[(i+1)%P.length],t=(q-S[i])/((S[i+1]-S[i])||1);o.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}return o}
const ROWS=11,tex=new Float32Array(NP*ROWS*4),dt=new THREE.DataTexture(tex,NP,ROWS,THREE.RGBAFormat,THREE.FloatType);dt.minFilter=dt.magFilter=THREE.NearestFilter;
const FW=small.matches?800:1040,FH=FW*.75,mkRT=(w,h)=>new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}),rt=mkRT(FW,FH);
const fU={uD:V(dt),uB:V(NM.concat('hull').map(()=>new THREE.Vector4())),uC:V(new THREE.Vector2()),uBone:V(0),uV:V(new THREE.Vector4()),uF:V(new THREE.Vector4()),uE:V(99),uGap:V(0),uT:V(0),uHl:V(-1),uPx:V(WW/FW),uW:V(new THREE.Vector2(24,18))};
const faceM=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:fU,depthTest:false,depthWrite:false,vertexShader:`out vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`precision highp float;in vec2 q;out vec4 oc;uniform sampler2D uD;uniform vec4 uB[8];uniform vec2 uC;uniform float uBone,uT,uHl,uPx;uniform vec4 uV,uF;uniform float uE,uGap;uniform vec2 uW;`+NOISE+`
vec2 P(int r,int j){return texelFetch(uD,ivec2(j,r),0).xy;}
float sd(int r,vec2 p){vec4 b=uB[r];if(b.z<0.)return 50.;vec2 z=abs(p-b.xy)-b.zw;float o=max(z.x,z.y);if(o>4.)return o;
 vec2 v0=P(r,${NP-1});float d=1e9,s=1.;for(int j=0;j<${NP};j++){vec2 a=P(r,j),e=v0-a,w=p-a,c=w-e*clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.);d=min(d,dot(c,c));bvec3 k=bvec3(p.y>=a.y,p.y<v0.y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;v0=a;}return s*sqrt(d);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cap(vec2 p,vec2 a,vec2 b,float r){vec2 e=b-a,w=p-a;return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.))-r;}
// a bar along stored points, each with its own thickness
float pl(int r,int n,vec2 p){float d=1e9;for(int j=1;j<n;j++){vec3 a=texelFetch(uD,ivec2(j-1,r),0).xyz,b=texelFetch(uD,ivec2(j,r),0).xyz;vec2 e=b.xy-a.xy,w=p-a.xy;float t=clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.);d=min(d,length(w-e*t)-mix(a.z,b.z,t));}return d;}
vec2 cell(vec2 x){vec2 i=floor(x),f=fract(x);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec2 g=vec2(z,y);vec2 o=vec2(h3(vec3(i+g,1.)),h3(vec3(i+g,7.)));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
float vein(vec2 p,float f,float w){vec2 c=cell(p*f);return 1.-smoothstep(0.,w,c.y-c.x);}
void main(){vec2 p=uC+(q-.5)*uW;
 vec2 wob=vec2(fbm(vec3(p*.9,uT*.35))-.5,fbm(vec3(p*.9+9.,uT*.35))-.5);
 vec2 pp=p+wob*.38+(vec2(ns(vec3(p*4.,3.)),ns(vec3(p*4.,8.)))-.5)*.05;
 // uV: canal height, canal radius, half width of the body, share of disc in the cut
 vec2 bq=p;float body=50.,canal=50.,bone=50.;if(uBone>.5){
 bq=p+(vec2(fbm(vec3(p*1.4,uT*.6+3.)),fbm(vec3(p*1.4+5.,uT*.6)))-.5)*.22;
 float bv=bq.y+3.12,bx=uV.z*mix(.70,1.,smoothstep(-1.7,.9,bv));
 body=(pow(pow(abs(bq.x)/bx,2.5)+pow(abs(bv)/1.72,2.5),.4)-1.)*1.4;
 canal=(length((p-vec2(0.,uV.x))/vec2(1.,.88))-uV.y)*.9;
 float arch=smin(cap(bq,vec2(uV.y+.42,-2.),vec2(uV.y+.50,uV.x+.35),.50),cap(bq,vec2(uV.y+.46,uV.x+.35),vec2(.15,uV.x+uV.y+.62),.46),.5);
 float wing=pl(8,12,bq),spine=pl(9,5,bq);
 bone=smin(smin(smin(body,arch,1.1),wing,1.2),spine,.9);bone=max(bone,-canal);}
 float md=50.,sm_=0.;int mi=-1;float fil=50.;bool loin=uT>13.4;for(int i=0;i<7;i++){float d=sd(i,pp);if(i==5&&uBone<.5)fil=d;else sm_+=exp(-d/.62);if(d<md){md=d;mi=i;}}
 if(uBone>.5)sm_+=exp(-(bone-(loin?-.12:.15))/.62);
 md-=.19;
 float hu=sd(7,p+wob*.25)-.42;
 float top=smoothstep(-.2,.7,(p.y-uB[7].y)/max(uB[7].w,1.));
 float un=-.62*log(max(sm_,1e-9));float rim=loin?.36+top*.48+uGap*.45*(1.-top):.62+top*.25,cov=top*(loin?.32:.45);float g_=max(hu-cov,un-rim),e_=clamp(.5-.5*(hu-cov-un+rim)/.5,0.,1.);float out_=min(g_+.5*e_*(1.-e_),fil-.38);
 float shape=out_;if(uBone>.5)shape=max(max(smin(uT<13.4?min(out_,md-.05):out_,bone-.10,uT<13.4?1.3:.8),bq.x-uE),-(canal+.09));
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
 if(uBone>.5&&bone<0.){isM=0.;float dp=-bone;
  float inb=smoothstep(.25,-.35,body)*smoothstep(uV.x-.2,uV.x-1.1,p.y),ct=mix(.17,.10,inb);
  float dense=exp(-dot((p-vec2(uV.y+.5,uV.x+.25))*vec2(.95,.75),(p-vec2(uV.y+.5,uV.x+.25))*vec2(.95,.75)));
  // sponge: a pale net of fine struts with red marrow in the gaps
  vec2 q1=p+wob*.5;vec2 k1=cell(q1*vec2(5.6,6.6)),k2=cell(q1*11.5+3.);
  float net=max(1.-smoothstep(.05,.30,k1.y-k1.x),.8*(1.-smoothstep(.05,.34,k2.y-k2.x)));
  float bl=fbm(vec3(p*1.25,uT+2.)),b2=fbm(vec3(p*3.1+7.,uT));
  vec3 mar=mix(vec3(.50,.10,.11),vec3(.76,.34,.29),smoothstep(.30,.68,b2*.7+bl*.3));
  vec3 str=mix(vec3(.95,.84,.73),vec3(.89,.69,.60),bl);
  vec3 sc=mix(mar,str,clamp(net*.74+.06+.45*smoothstep(.48,.72,bl),0.,1.));
  vec3 cb=mix(vec3(.95,.90,.80),vec3(.89,.80,.72),fbm(vec3(p*3.6,4.)));cb*=.96+.07*ns(vec3(p*22.,8.));
  col=mix(cb,sc,smoothstep(ct*.8,ct*2.3,dp)*(1.-dense*.86));
  // hard shell, brightest just under the surface, with a thin grey-blue skin
  col=mix(col,vec3(.975,.945,.875),(1.-smoothstep(ct*.55,ct*1.25,dp))*.92);
  col=mix(col,vec3(.66,.58,.62),(1.-smoothstep(.0,.08,dp))*.75);
  // between two vertebrae the knife meets the disc: pale rings around a soft core
  float ring=.5+.5*sin(body*34.+fbm(vec3(p*1.6,1.))*7.);vec3 dc=mix(mix(vec3(.87,.85,.81),vec3(.95,.93,.88),ring),vec3(.91,.82,.74),smoothstep(-.55,-1.1,body));dc*=.95+.08*fbm(vec3(p*5.,9.));
  col=mix(col,dc,uV.w*smoothstep(.02,-.12,body));
  col*=.965+.05*ns(vec3(p.x*1.5,p.y*26.,1.));}
 // lining of the spinal canal
 if(uBone>.5)col=mix(vec3(.86,.78,.76),col,smoothstep(-.09,.05,canal));
 // the filet: fine even grain, short creases, a few thin threads, and a small side muscle behind a pale seam
 if(mi==5&&isM>.5){vec2 q=vec2(p.x*.985+p.y*.17,p.y*.985-p.x*.17)+wob*.5;
  vec2 e=uF.zw-uF.xy,n=normalize(vec2(-e.y,e.x));float t=dot(p-uF.xy,e)/max(dot(e,e),1e-4),ds=dot(p-uF.xy,n)+sin(clamp(t,0.,1.)*3.1416)*.30*length(e)*.3+(fbm(vec3(p*1.5,6.))-.5)*.35;
  float side=smoothstep(-.03,.03,ds);
  float tone=fbm(vec3(p*.9,uT*.4+11.))*.7+fbm(vec3(p*3.4,2.))*.3;
  col=mix(vec3(.60,.095,.10),vec3(.82,.265,.225),smoothstep(.28,.72,tone)*.75+smoothstep(.1,1.3,-md)*.22);
  col*=mix(.88,1.,side);
  vec2 g1=cell(q*vec2(8.5,11.)),g2=cell(q*vec2(17.,21.)+5.);
  col*=.90+.11*smoothstep(.02,.26,g1.y-g1.x);col*=.95+.06*smoothstep(.02,.3,g2.y-g2.x);col+=(ns(vec3(p*38.,4.))-.5)*.045;
  float cr=smoothstep(.66,.84,ns(vec3(q.x*1.5+3.,q.y*8.5,uT*.7)))*smoothstep(.42,.62,fbm(vec3(p*1.1,uT+8.)));col*=1.-.17*cr;col+=vec3(.05,.03,.03)*smoothstep(.70,.86,ns(vec3(q.x*1.5+3.,q.y*8.5+.7,uT*.7)))*.8;
  float br=smoothstep(.46,.66,ns(vec3(p*2.3,uT*.6+4.)));
  float th=smoothstep(.952,.988,1.-abs(2.*ns(vec3(q*vec2(1.5,.55)+4.+wob*.8,uT*.5))-1.))*br;
  th+=smoothstep(.80,.90,ns(vec3(q*vec2(7.5,3.),uT*1.3)))*smoothstep(.5,.66,fbm(vec3(p*.8+2.,uT)))*.55;
  col=mix(col,vec3(.93,.76,.69),clamp(th,0.,1.)*.62);
  float sw=.035+.17*pow(abs(clamp(t,0.,1.)*2.-1.),4.),sm2=1.-smoothstep(sw,sw+.05,abs(ds));col=mix(col,mix(vec3(.93,.80,.73),fat,.4),sm2*.92);
  col=mix(col,col*.80,1.-smoothstep(0.,.20,-md));col=mix(col,vec3(.90,.80,.79),1.-smoothstep(0.,.06,-md));}
 // shreds of meat left in the fat along the bone
 if(isM<.5&&loin&&uBone>.5&&bone>0.){float sh_=smoothstep(.60,.74,fbm(vec3(p*vec2(4.6,7.5),uT*2.)))*smoothstep(.55,.12,bone);col=mix(col,vec3(.72,.24,.21),sh_*.6);}
 // surface wetness
 float hx=fbm(vec3(p*5.+vec2(.05,0.),2.))-fbm(vec3(p*5.-vec2(.05,0.),2.)),hy=fbm(vec3(p*5.+vec2(0.,.05),2.))-fbm(vec3(p*5.-vec2(0.,.05),2.));
 float sp_=pow(clamp(.5+hx*3.2+hy*3.6,0.,1.),5.);col+=sp_*.16;
 col*=.80+.20*smoothstep(0.,.30,-shape);
 if(uHl>=0.){float on=(mi==int(uHl+.5)&&isM>.5)?1.:0.;col=mix(mix(vec3(dot(col,vec3(.33))),col,.35)*.55+.28,col*1.06,on);}
 oc=vec4(clamp(col,0.,1.),al);}`});
const fs=new THREE.Scene(),fc=new THREE.Camera();const fq=new THREE.Mesh(new THREE.PlaneGeometry(2,2),faceM);fq.frustumCulled=false;fs.add(fq);
const fctx=$('#face').getContext('2d');$('#face').width=FW;$('#face').height=FH;const sized=(w,h,t)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');return{w,h,rt:t,c,x,px:new Uint8Array(w*h*4),img:x.createImageData(w,h)}},FINE=sized(FW,FH,rt),FAST=sized(FW/2.5|0,FH/2.5|0,mkRT(FW/2.5|0,FH/2.5|0)); // FAST: while the knife moves
let cur={}, fcx=0,fcy=0;
function setFace(){const s=S.s;cur={};let all=[],top=[];NM.forEach((k,i)=>{let P=outline(k,s);if(k==='comp'&&P&&s>8.4)P=null;if(k==='psoas'&&(s<13.4||S.cut==='de-roastbeef'&&!S.bone)||k==='glut'&&s<17.7||k==='spin'&&s>12.95||k==='ilio'&&s>15.1)P=null;const b=fU.uB.value[i];if(!P){b.set(0,0,-1,-1);return}
    cur[k]=P;put(i,P,b);all=all.concat(P);if(k!=='psoas')top=top.concat(P)});
  // rib or transverse process follows the underside of the top muscles
  const L=[],n=12,gap=Math.abs(s-Math.round(s)),um=s<13.4?Math.max(...top.map(p=>p[0]))+.9:interp([[13.4,8],[16,11.5],[18.8,9.5]],s)*(1-.45*clamp((gap-.3)/.2,0,1));
  for(let j=0;j<n;j++){const u=lerp(1.4,um,j/(n-1));let lo=9;for(let k=0;k<top.length;k++)if(Math.abs(top[k][0]-u)<1.3)lo=Math.min(lo,top[k][1]);L.push([u,lo===9?null:lo])}
  for(let j=0;j<n;j++)if(L[j][1]===null)L[j][1]=j?L[j-1][1]:0;
  for(let r=0;r<3;r++)for(let j=1;j<n-1;j++)L[j][1]=Math.min(L[j][1],(L[j-1][1]+L[j+1][1])/2+.05);
  const loin=s>=13.4,mid=Math.abs(s-Math.round(s)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},cy=loin?-.72:-.95,cr=loin?.98:.80;
  // the wing or rib grows out of the arch, thins, and ends in a blunt, slightly wider tip
  L.forEach((p,j)=>{const t=j/(n-1);p[1]=lerp(loin?-.62:-1.15,p[1]-(loin?.62:.74),sm(0,.36,t));const w=loin?lerp(.62,.43,sm(0,.45,t))+.13*sm(.72,.93,t):lerp(.66,.50,sm(0,.35,t));
    const o=(8*NP+j)*4;tex[o]=p[0];tex[o+1]=p[1];tex[o+2]=w});
  const near=top.filter(p=>p[0]<3.2).map(p=>p[1]),tip=Math.min(loin?99:interp([[5,16.2],[7,13.3],[9.5,11],[12,8.7],[13.4,7.6]],s),Math.max(...near)+(loin?.25:.5));
  for(let j=0;j<5;j++){const t=j/4,o=(9*NP+j)*4;tex[o]=0;tex[o+1]=lerp(cy+cr+.55,tip-.3,t);tex[o+2]=lerp(.52,.34,sm(0,.5,t))+(loin?.12:.06)*sm(.7,1,t)}
  if(cur.psoas){const P=cur.psoas,us=P.map(p=>p[0]),a=Math.min(...us),b=Math.max(...us),x=lerp(a,b,.31),hi=P.filter(p=>p[0]<a+.9).reduce((q,p)=>p[1]>q[1]?p:q),lo=P.filter(p=>Math.abs(p[0]-x)<.7).reduce((q,p)=>p[1]<q[1]?p:q);fU.uF.value.set(hi[0]+.1,hi[1]+.2,lo[0],lo[1]-.2)}
  fU.uV.value.set(cy,cr,loin?2.45:2.05,sm(.38,.47,mid));fU.uGap.value=clamp((mid-.3)/.2,0,1);fU.uE.value=loin?99:um-.1; // a rib ends in a saw cut
  let H=all.slice();H.push([.1,Math.min(...top.map(p=>p[1]))+.6],[.1,Math.max(...top.map(p=>p[1]))-.3]);H=resamp(hull(H),NP);for(let q=0;q<4;q++)H=H.map((p,j)=>{const a=H[(j+NP-1)%NP],b=H[(j+1)%NP];return[(a[0]+2*p[0]+b[0])/4,(a[1]+2*p[1]+b[1])/4]});put(7,H,fU.uB.value[7]);
  if(S.bone)H=H.concat(L.map(p=>[p[0],p[1]-.6]),[[0,-4.9],[2,-4.9]]);
  const xs=H.map(p=>p[0]),ys=H.map(p=>p[1]);fcx=(Math.min(...xs)+Math.max(...xs))/2-.6;fcy=(Math.min(...ys)+Math.max(...ys))/2;WH=Math.max(18,Math.max(...ys)-Math.min(...ys)+5.2);WW=WH*4/3;fcx=Math.min(fcx,WW*.3);fU.uW.value.set(WW,WH);
  dt.needsUpdate=true;fU.uC.value.set(fcx,fcy);fU.uT.value=s;fU.uBone.value=S.bone;fU.uHl.value=S.mus?NM.indexOf(S.mus):-1;faceDirty=true;labels()}
function put(r,P,b){let a=1e9,c=1e9,d=-1e9,e=-1e9;P.forEach((p,j)=>{const o=(r*NP+j)*4;tex[o]=p[0];tex[o+1]=p[1];a=Math.min(a,p[0]);d=Math.max(d,p[0]);c=Math.min(c,p[1]);e=Math.max(e,p[1])});b.set((a+d)/2,(c+e)/2,(d-a)/2,(e-c)/2)}
let faceDirty=true;
let sliding=0,settle=0;
function drawFace(){faceDirty=false;const f=sliding?FAST:FINE,{w,h,px}=f;clearTimeout(settle);if(sliding)settle=setTimeout(()=>{sliding=0;faceDirty=true},140);
  fU.uPx.value=WW/w;R.setRenderTarget(f.rt);R.setClearColor(0,0);R.clear();R.render(fs,fc);R.readRenderTargetPixels(f.rt,0,0,w,h,px);R.setRenderTarget(null);slabM.forEach(m=>m.material.uniforms.t.value=f.rt.texture);
  const o=f.img.data,row=w*4;for(let y=0;y<h;y++)o.set(px.subarray((h-1-y)*row,(h-y)*row),y*row);if(f===FINE)fctx.putImageData(f.img,0,0);else{f.x.putImageData(f.img,0,0);fctx.clearRect(0,0,FW,FH);fctx.drawImage(f.c,0,0,FW,FH)}}
const cen=P=>{let x=0,y=0;P.forEach(p=>{x+=p[0];y+=p[1]});return[x/P.length,y/P.length]};
function labels(){const X=u=>200+(u-fcx)/WW*400,Y=v=>150-(v-fcy)/WH*300;let h='';const lab=(k,a,b,anc)=>{const t=FACE[k].n;h+=`<line x1="${X(a[0]).toFixed(1)}" y1="${Y(a[1]).toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/><text x="${(b[0]+(anc==='end'?-4:anc==='start'?4:0)).toFixed(1)}" y="${(b[1]+(anc==='middle'?-5:4)).toFixed(1)}" text-anchor="${anc}">${t}</text>`};
  const c=cur;['long','psoas','glut'].forEach(k=>{if(!c[k])return;const m=cen(c[k]),w=fU.uB.value[NM.indexOf(k)];if(w.w>1.05)h+=`<text class="on" text-anchor="middle" x="${X(m[0]).toFixed(1)}" y="${(Y(m[1])+5).toFixed(1)}">${FACE[k].n}</text>`;else lab(k,m,[X(m[0])+58,Y(m[1])+24],'start')});
  if(c.spin&&S.s<12.95){const P=c.spin,a=P.reduce((q,p)=>p[1]>q[1]?p:q),m=cen(P);const at=[lerp(a[0],m[0],.6),lerp(a[1],m[1],.55)];lab('spin',at,[X(at[0])+34,Y(a[1])-19],'start')}
  const lx=X(0)-10;
  if(c.mult){const m=cen(c.mult);lab('mult',m,[lx,Y(m[1])+(c.comp?30:8)],'end')}
  if(c.comp){const m=cen(c.comp);lab('comp',m,[lx,Y(m[1])-6],'end')}
  if(c.ilio&&S.s<15.2){const m=cen(c.ilio);lab('ilio',m,[Math.min(X(m[0])+16,338),Y(m[1])+(S.bone?52:36)],'middle0');}
  h=h.replace(/text-anchor="middle0"/,'text-anchor="middle" dy="13"');
  h+=`<line class="bar" x1="14" x2="${(14+5/WW*400).toFixed(1)}" y1="286" y2="286"/><text x="14" y="279">5 ${L.ui.cm}</text>`;$('#facel').innerHTML=h}
function inside(P,x,y){let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!==(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])r=!r;return r}
// ---------- floating slice: real size, lifted out of the back
const slab=new THREE.Group(),slabM=[];for(let i=0;i<15;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(.24,.18),new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,uniforms:{t:V(rt.texture),k:V(i===14?1:.62+.02*i),o:V(1)},vertexShader:VS,fragmentShader:`varying vec2 vU;uniform sampler2D t;uniform float k,o;void main(){vec4 c=texture2D(t,vU);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb*k,o);}`}));m.position.z=-.028+i*.002;m.renderOrder=8;slab.add(m);slabM.push(m)}
slab.visible=false;scene.add(slab);
// ---------- state
const ALL=CUTS.concat(DE_CUTS), S={sys:'us',cut:'ribeye',view:'cut',s:9.2,bone:0,mus:null,hov:null,tip:'',org:null,cover:false}, byId=Object.fromEntries(ALL.map(c=>[c.id,c])), owner={}, ownerDe={backribs:'de-hochrippe'};
CUTS.slice().reverse().forEach(c=>{if(c.id!=='t-bone'&&c.id!=='porterhouse')c.p.forEach(p=>owner[p]=c.id)});owner.long_loin=owner.mult_loin=owner.ilio_loin='strip';owner.psoas='tenderloin';
DE_CUTS.forEach(c=>c.p.forEach(p=>ownerDe[p]=c.id));DE_CUTS.filter(c=>c.p.length===1).forEach(c=>ownerDe[c.p[0]]=c.id);
const own=()=>S.sys==='de'?ownerDe:owner;
const ZNS={de:BACK.de.map(b=>['de-'+b[0].toLowerCase(),b[1],b[2]]),us:[['chuck-eye',5,5.5],['ribeye',5.5,12.5],['strip',12.5,13.4],['t-bone',13.4,15.25],['porterhouse',15.25,18.8]]};
const zoneIn=(k,s)=>ZNS[k].find(z=>s<z[2])||ZNS[k][ZNS[k].length-1], zone=s=>zoneIn(S.sys,s), onBack=()=>ZNS[S.sys].some(z=>z[0]===S.cut);
const PM={long:s=>s<5.5?'long_chuck':s<12.5?'long_rib':'long_loin',spin:s=>s<5.5?'spin_chuck':'spin_rib',comp:s=>s<5.5?'comp_chuck':'comp_rib',mult:s=>s<5.5?'mult_chuck':s<12.5?'mult_rib':'mult_loin',ilio:s=>s<5.5?'ilio_chuck':s<12.5?'ilio_rib':'ilio_loin',psoas:()=>'psoas',glut:()=>'sirloin'};
let dirty=true;const wake=()=>{dirty=true};
function targets(){const c=byId[S.cut],sel=new Set(c.p.map(p=>p==='glut'?'sirloin':p));const only=S.mus&&onBack()?PM[S.mus](S.s):null;
  for(const k in parts){const p=parts[k];let to=S.view==='hide'||S.view==='organs'?0:S.view==='all'?(k==='cover'?+S.cover:1):sel.has(k)?(only&&only!==k?.0:1):0;if(S.cut==='porterhouse'&&k==='sirloin'&&!only&&S.view==='cut')to=0;
    p.to=to;const rg=c.rg&&S.view==='cut'&&sel.has(k)?[Xs(c.rg[1]),Xs(c.rg[0])]:[-9,9];p.u.uRg.value.set(...rg);p.xr.forEach(x=>x.visible=(S.view==='cut'||S.view==='hide')&&k!=='neck'&&k!=='cheek'&&sel.has(k)&&(!only||only===k)&&!(c.id==='porterhouse'&&k==='sirloin'));
    p.vis=S.view==='hide'?sel.has(k):S.view==='organs'?false:!p.loose||S.view==='all'&&(k!=='cover'||S.cover);const b=onBack()&&S.view==='cut'&&sel.has(k);p.u.uBandOn.value=b?1:0;p.u.uBand.value=Xs(S.s)}
  peelTo=S.view==='hide'?0:1;fullTo=S.view==='all'||S.view==='organs'?1:0;for(const k in organs)organs[k].ms.forEach(m=>m.visible=S.view==='organs'||S.view==='hide'&&k==='udder');if(S.view!=='organs')S.org=null;$('#cover').hidden=S.view!=='all';wake()}
let peelTo=1,fullTo=0;
// ---------- camera
const C={az:38,el:24,d:3,t:new THREE.Vector3(.02,.1,0)},T={az:38,el:24,d:3,t:new THREE.Vector3(.02,.1,0)};
// distance at which the whole animal fits beside the cut list, for a given turn
function fit(az,el){const w=stage.clientWidth,h=stage.clientHeight,t=Math.tan(Math.PI/12),c=Math.abs(Math.cos(az*Math.PI/180)),s=Math.abs(Math.sin(az*Math.PI/180)),W=2.44*c+.84*s,H=(back()?2.08:1.62)+.35*Math.abs(Math.sin(el*Math.PI/180)),fw=small.matches?w-20:w-205,fh=small.matches?h-70:h-40;
  return Math.max(W/(2*t*fw/h),H/(2*t*fh/h))+.34*c+.85*s}
const back=()=>onBack()&&S.view==='cut';
function flyTo(v){let az=v[0];while(az-C.az>180)az-=360;while(az-C.az<-180)az+=360;T.az=az;T.el=v[1];T.d=fit(v[0],v[1]);T.t.set(.02,back()?.12:-.04,0);wake()}
function goView(){touched=false;if(S.view==='cut')flyTo(byId[S.cut].v);else flyTo([32,14])}
const size=()=>{const w=stage.clientWidth,h=stage.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;
  const l=small.matches?0:Math.min(170,w*.2);cam.setViewOffset(w,h,-l*.56,0,w,h);cam.updateProjectionMatrix();wake()};
let touched=false;new ResizeObserver(()=>{size();if(!touched)goView()}).observe(stage);
const ptr=new Map();let moved=0,pinch=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);moved=0;cv.classList.add('drag')});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p){hover(e);return}const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);if(moved>6)touched=true;
  if(ptr.size===2){const[a,b]=[...ptr.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)T.d=clamp(T.d*pinch/q,.7,7);pinch=q}else{T.az-=dx*.32;T.el=clamp(T.el+dy*.28,-60,85)}wake()});
const up=e=>{const had=ptr.delete(e.pointerId);pinch=0;if(!ptr.size)cv.classList.remove('drag');if(had&&moved<7&&e.type==='pointerup'){const h=ray(e);if(S.view==='organs'){S.org=h&&h.o!==S.org?h.o:null;S.at=h&&h.at;wake()}else if(h&&h.c){if(S.view==='hide')S.view='cut';choose(h.c,false)}}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{S.hov=null;S.tip='';S.ho=null;hovTag();wake()});
cv.addEventListener('wheel',e=>{e.preventDefault();T.d=clamp(T.d*Math.exp(e.deltaY*.0012),.7,7);wake()},{passive:false});
cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,6],ArrowDown:[0,-6]}[e.key];if(k){T.az+=k[0];T.el=clamp(T.el+k[1],-60,85);e.preventDefault();wake()}else if(e.key==='+'||e.key==='-'){T.d=clamp(T.d*(e.key==='+'?.9:1.1),.7,7);wake()}});
const rc=new THREE.Raycaster(),mp=new THREE.Vector2();
function ray(e){const r=cv.getBoundingClientRect();mp.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);rc.setFromCamera(mp,cam);
  if(S.view==='organs'){const a=rc.intersectObjects(pickO.filter(m=>m.visible),false),h=a.find(x=>x.object.userData.o!=='diaphragm')||a[0];return h?{o:h.object.userData.o,at:h.point.clone()}:null}
  const h=rc.intersectObjects(pick.filter(m=>{const p=parts[m.userData.p];return!p.loose||S.view==='all'&&p.to>0}),false);if(!h.length)return null;
  const c=byId[S.cut],de=S.sys==='de',s=S.view==='cut'&&h.find(x=>c.p.includes(x.object.userData.p)),q=s||h[0],p=q.object.userData.p,m=parts[p].mus.find(x=>q.faceIndex<x[1])[L.latin?2:0];
  return{m,c:s&&!(de&&onBack())?S.cut:de&&/_(chuck|rib|loin)$/.test(p)?zone(clamp(sOf(q.point.x),5,18.7))[0]:own()[p]||null}}
let hq=null;function hover(e){if(e.pointerType==='touch')return;hq=e;wake()}
// ---------- tags
const tags=$('#tags'),mkTag=c=>{const d=document.createElement('div');d.className='tag '+c;d.innerHTML='<span></span>';d.hidden=true;tags.append(d);return d},tCut=mkTag('cut'),tHov=mkTag('hov'),tA=mkTag(''),tB=mkTag(''),tOrg=mkTag('org'),v3=new THREE.Vector3();
const proj=(x,y,z)=>{v3.set(x,y,z).project(cam);const w=stage.clientWidth,h=stage.clientHeight;return[(v3.x*.5+.5)*w,(.5-v3.y*.5)*h]};
const place=(t,p,txt)=>{t.hidden=!p;if(p){t.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;if(txt!=null&&t.firstChild.textContent!==txt)t.firstChild.textContent=txt}};
// the point of a muscle nearest to its middle, so the line ends on meat even where the muscle is curved
function anchor(p){if(p.at)return p.at;const c=p.g.boundingSphere.center,a=p.g.attributes.position,v=new THREE.Vector3();let d=9;p.at=c.clone();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);const q=Math.hypot(v.x-c.x,v.y-c.y)-.15*(v.z-c.z);if(q<d){d=q;p.at.copy(v)}}return p.at}
let hxy=[0,0];function hovTag(){const c=S.hov&&byId[S.hov];const t=S.tip;place(tHov,t?hxy:null);if(t)tHov.firstChild.innerHTML=(c?`<b>${c.n}</b>`:'')+(c&&t===c.n?'':`<i>${t}</i>`);cv.style.cursor=t&&!ptr.size?'pointer':''}
function overlay(){const g=S.org&&ORGANS[S.org];document.querySelectorAll('.brand,.lang').forEach(e=>e.classList.toggle('off',!!g&&small.matches));place(tOrg,g?proj(S.at.x,S.at.y,S.at.z):null);if(g&&tOrg.dataset.o!==S.org){tOrg.dataset.o=S.org;tOrg.firstChild.innerHTML=`<b>${g[0]}</b>${g[2]}`}
  if(g){const w=stage.clientWidth,e=tOrg.firstChild,q=proj(S.at.x,S.at.y,S.at.z),hw=e.offsetWidth/2+8;if(small.matches){tOrg.style.transform='none'}else tOrg.style.transform=`translate(${clamp(q[0],hw,w-hw).toFixed(1)}px,${Math.max(q[1]-14,e.offsetHeight+8).toFixed(1)}px)`}
  const back=onBack()&&S.view==='cut',ln=$('#leadl'),c=byId[S.cut],near=Math.cos(C.az*Math.PI/180)>=0?1:-1;
  if(back){const a=proj(Xs(S.s),Y0(S.s)+.10,.02*near),b=proj(slab.position.x,slab.position.y,slab.position.z);
    place(tCut,null);ln.style.display='';ln.setAttribute('x1',a[0]);ln.setAttribute('y1',a[1]);ln.setAttribute('x2',b[0]);ln.setAttribute('y2',b[1]+18);
    const rr=S.cut==='ribeye'?[6,12]:S.cut==='chuck-eye'?[1,5]:c.rr;const f=(t,i)=>{const q=D.ribs[i];place(t,proj(q[0],q[1],(q[2]+.03)*near),tr('rib',i))};
    if(rr&&!small.matches){f(tA,rr[0]);rr[1]?f(tB,rr[1]):place(tB,null)}else{place(tA,null);place(tB,null)}
  }else{place(tA,null);place(tB,null);
    if(S.view==='all'||S.view==='organs'){place(tCut,null);ln.style.display='none';return}
    const bs=anchor(parts[c.p[0]]),a=proj(bs.x,bs.y,bs.z*near);const b=[a[0],Math.max(a[1]-stage.clientHeight*.27,small.matches?64:44)];
    place(tCut,b,c.n);ln.style.display='';ln.setAttribute('x1',a[0]);ln.setAttribute('y1',a[1]);ln.setAttribute('x2',b[0]);ln.setAttribute('y2',b[1]+14)}}
// ---------- frame loop, draws only when something changed
let lt=0;function frame(t){requestAnimationFrame(frame);const dtm=Math.min((t-lt)/1000,.05);lt=t;if(document.hidden)return;
  if(hq){const e=hq;hq=null;const r=cv.getBoundingClientRect();hxy=[e.clientX-r.left,e.clientY-r.top];const h=ptr.size?null:ray(e),id=h&&h.c||null;S.tip=!h?'':h.o?ORGANS[h.o][0]:h.m+(id?'':', '+L.ui.nocut);S.ho=h&&h.o;if(id!==S.hov||S.view==='organs'){S.hov=id;dirty=true}hovTag()}
  if(!dirty&&!faceDirty)return;dirty=false;
  if(faceDirty)drawFace();
  const k=calm||BOOT?1:1-Math.exp(-dtm*6.5);let mv=0;const ap=(o,f,to,e)=>{const d=to-o[f];if(Math.abs(d)>e){o[f]+=d*k;mv=1}else o[f]=to};
  ['az','el'].forEach(f=>ap(C,f,T[f],.02));ap(C,'d',T.d,.0008);['x','y','z'].forEach(f=>ap(C.t,f,T.t[f],.0003));
  const hp=S.hov?byId[S.hov].p:[];$('#cover').setAttribute('aria-pressed',S.cover);
  for(const n in parts){const p=parts[n],u=p.u;ap(u.uSolid,'value',p.to,.012);ap(u.uHov,'value',S.hov&&hp.includes(n)&&own()[n]===S.hov&&!(S.view==='cut'&&S.hov===S.cut)?1:0,.02);const so=u.uSolid.value>.45,vis=p.vis!==false||u.uSolid.value>.02;
    p.mat.depthWrite=so;p.ms.forEach(m=>{m.visible=vis;m.renderOrder=so?2:4})}
  ap(peelU,'value',peelTo,.004);ap(fullU,'value',fullTo,.004);for(const k in organs)ap(organs[k].u.uHov,'value',S.view==='organs'&&(S.org===k||S.ho===k)?1:0,.02);
  const a=C.az*Math.PI/180,e=C.el*Math.PI/180,near=Math.cos(a)>=0?0:1,open=S.view==='organs';
  for(const b in bones)bones[b].forEach((m,i)=>m.visible=b==='b:skull'||peelU.value>.03&&(b[0]!=='t'||S.view==='all')&&!(open&&/ribs$/.test(b)&&i===near));
  cam.position.set(C.t.x+C.d*Math.cos(e)*Math.sin(a),C.t.y+C.d*Math.sin(e),C.t.z+C.d*Math.cos(e)*Math.cos(a));cam.lookAt(C.t);cam.updateMatrixWorld();
  slab.visible=onBack()&&S.view==='cut';if(slab.visible){const x=Xs(S.s);slab.position.set(x+.02,Y0(S.s)+.36,0);const sc=small.matches?1.15:1.25;slab.scale.set(sc*WH/18,sc*WH/18,sc);slab.rotation.set(0,0,0);const w=((C.az%360)+360)%360,face=w>270?w-360:w;slab.rotation.order='YXZ';slab.rotation.y=(face+(Math.sin(a)>=0?-1:1)*-16)*Math.PI/180;slab.rotation.x=-(C.el*.55)*Math.PI/180}
  R.render(scene,cam);overlay();if(mv)dirty=true}
// ---------- panel
const rn=s=>{const i=Math.round(s);return s<13.45?tr('rib',i):tr('lumbar',clamp(i-13,1,6))};
function tell(){const s=S.s;if(!S.bone&&S.sys==='us'&&s>=13.4)return L.ui.off;if(S.bone&&Math.abs(s-Math.round(s))>.4)return L.ui.disc+(s>13.4?' '+L.ui.short:'');if(S.cut!=='ribeye')return'';return s<8?L.ui.yours1:s<10.7?L.ui.yours2:L.ui.yours3}
function panel(full){const c=byId[S.cut],bk=onBack();$('#name').textContent=c.n;$('#name').lang=c.sys==='de'?'de':'en';$('#de').innerHTML=also(c,bk);
  $('#steak').hidden=!bk;$('#tray').classList.toggle('onback',bk);$('#partsec').hidden=!bk;
  if(bk){$('#so').textContent=rn(S.s);const ks=NM.filter(k=>cur[k]&&!(k==='ilio'&&S.s>15.2)&&!(k==='spin'&&S.s>12.95)),key=ks.join()+S.mus;if($('#parts').dataset.k!==key){$('#parts').dataset.k=key;const f=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.m:null;$('#parts').innerHTML=ks.map(k=>`<li><button type="button" data-m="${k}" aria-pressed="${S.mus===k}"><span><b>${FACE[k].n}</b>${FACE[k].lat!==FACE[k].n?`<i>${FACE[k].lat}</i>`:''}</span><span>${FACE[k].t}</span></button></li>`).join('');if(f){const b=$(`#parts [data-m=${f}]`);b&&b.focus()}}
    ruler()}
  const t=tell();$('#tell').hidden=!t;$('#tell').innerHTML=t;
  if(full){$('#facts').innerHTML=[[L.ui.where,c.w],[L.ui.job,c.j],[L.ui.plate,c.l],[L.ui.cook,c.c]].map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');names(c);rank(c);list();
    document.querySelectorAll('#cuts button').forEach(b=>{const on=b.dataset.c===c.id;b.setAttribute('aria-pressed',on);if(on&&(small.matches||BOOT)){const n=$('#cuts');small.matches?n.scrollTo({left:b.offsetLeft-60,behavior:BOOT||calm?'auto':'smooth'}):0}})}
  document.querySelectorAll('#view button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.view))}
// ---------- other countries
const link=id=>`<button type="button" class="lk" data-go="${id}"${byId[id].sys==='de'?' lang="de"':' lang="en"'}>${byId[id].n}</button>`, usAt=s=>S.sys==='de'&&!S.bone&&s>=13.4?'strip':zoneIn('us',s)[0], deAt=s=>zoneIn('de',s)[0];
// German names of a US cut, the first one as a link when it is a German cut in the list
const deNames=c=>{const n=c.eu.de,g=c.eu.g[0];if(!n)return'';const own=g&&byId[g].n;return n.split(', ')[0]===own?link(g)+(n.slice(own.length)?`<span lang="de">${n.slice(own.length)}</span>`:''):''};
function also(c,bk){if(c.sys==='de'){const u=bk?[usAt(S.s)]:c.us;return(c.a?tr('also',`<b lang="de">${c.a}</b>`)+' ':'')+tr(bk?'slice_us':'in_us',u.map(link).join(', '))}
  if(L.home!=='de'){const n=c.eu[L.home];return n?tr('butcher',`<b lang="${LANDS[L.home][1]}">${n}</b>`):L.ui.noname}
  const g=bk?[deAt(S.s)]:c.eu.g,n=c.eu.de;if(!n)return g.length?tr('part',link(g[0])):L.ui.noname;
  const own=byId[g[0]].n;return n.split(', ')[0]===own?tr('butcher',link(g[0])+(n.slice(own.length)?`<span lang="de">${n.slice(own.length)}</span>`:'')):tr('butcher_from',`<b lang="de">${n}</b>`,link(g[0]))}
function names(c){const e=c.eu,us=c.sys==='us',all=['de','at','fr','it','es','gr','uk'],ks=[L.home,...all.filter(k=>k!==L.home)],rows=(us?ks:['us',...ks.filter(k=>k!=='de')]).map(k=>[k,k==='us'?c.us.map(link).join(', '):k==='de'&&L.home!=='de'&&deNames(c)||e[k]]).filter(r=>r[1]);
  $('#eu').innerHTML=`<h3 class="h">${us?L.ui.europe:L.ui.other}</h3><p>${c.x}</p><dl>${rows.map(r=>`<dt>${LANDS[r[0]][0]}</dt><dd lang="${LANDS[r[0]][1]}">${r[1]}</dd>`).join('')}</dl>`}
// one row per country, drawn to the same scale as the knife slider
const pct=s=>(s-5)/13.8*100;
$('#ruler').insertAdjacentHTML('beforeend',L.rows.map(k=>`<div class="land"><span>${(L.short||{})[k]||LANDS[k][0]}</span><div class="zs">${(k==='us'?ZNS.us.map(z=>[byId[z[0]].n,z[1],z[2],{'chuck-eye':'',strip:''}[z[0]],z[0]]):BACK[k].map((b,i)=>[b[0],b[1],b[2],b[3],k==='de'?ZNS.de[i][0]:null])).map(b=>{const at=`data-l="${k}" data-a="${b[1]}" data-b="${b[2]}" title="${b[0]}" lang="${LANDS[k][1]}" style="left:${pct(b[1])}%;width:calc(${pct(b[2])-pct(b[1])}% - 2px)"${b[2]-b[1]<2?` class="nar${b[2]-b[1]<1.6?' xs':''}"`:''}`,t=b[3]??b[0];return b[4]?`<button type="button" data-go="${b[4]}" aria-label="${b[0]}" ${at}>${t}</button>`:`<i ${at}>${t}</i>`}).join('')}</div></div>`).join(''));
function ruler(){const on={};document.querySelectorAll('#ruler [data-l]').forEach(b=>{const d=b.dataset,h=S.s>=+d.a&&(S.s<+d.b||+d.b>18.7);b.classList.toggle('on',h);if(h)on[d.l]=b.title});
  $('#kn').style.left=$('#knob').style.left=pct(S.s)+'%';const low=t=>L.lower?t.replace(/^[A-Z](?!-)/,m=>m.toLowerCase()):t;on.us=low(byId[usAt(S.s)].n);const w=k=>L.in[k].replace('{0}',`<b lang="${LANDS[k][1]}">${on[k]}</b>`);
  const z=zoneIn('us',S.s)[0],alt=usAt(S.s)!==z?` (${tr('here_alt',low(byId[z].n))})`:'';
  const it=L.rows.map(k=>w(k)+(k==='us'?alt:''));$('#here').innerHTML=tr('here',it.slice(0,-1).join(', ')+L.ui.and+it[it.length-1])}
function rank(c){const el=$('#rank'),W=400,x=v=>6+(v-6.5)/(15-6.5)*(W-12),hit=SHEAR.map(r=>{const same=SHEAR.filter(q=>q[1]===r[1]);return[...r,tr(same.length>1?'tied':'rank',SHEAR.indexOf(same[0])+1)]}).filter(r=>c.sh.includes(r[0]));
  if(!hit.length){el.innerHTML=`<h3 class="h">${L.ui.tender}</h3><p>${L.ui.unranked}</p>`;return}
  let h='',y0=20;const pos=hit.map(r=>({t:r[0],x:x(r[1]),v:r[1]}));const rows=[];pos.forEach(p=>{const w=p.t.length*6.5;let a=clamp(p.x-w/2,0,W-w),r=0;while(rows[r]!=null&&a<rows[r]+10)r++;rows[r]=a+w;p.a=a;p.r=r;p.w=w});const nr=rows.length,base=nr*17+6;
  SHEAR.forEach(r=>h+=`<line class="t" x1="${x(r[1])}" x2="${x(r[1])}" y1="${base+6}" y2="${base+20}"/>`);
  pos.forEach(p=>{const y=base-(nr-1-p.r)*0-(p.r)*17;h+=`<line class="k" x1="${p.x}" x2="${p.x}" y1="${y+3}" y2="${base+22}" ${p.r?'style="stroke-width:1.2"':''}/><line class="k" x1="${p.x}" x2="${p.x}" y1="${base+4}" y2="${base+22}"/><text class="k" x="${p.a+p.w/2}" y="${y-2}" text-anchor="middle">${p.t}</text>`});
  h+=`<text x="0" y="${base+38}">${L.ui.most}</text><text x="${W}" y="${base+38}" text-anchor="end">${L.ui.tough}</text>`;
  el.innerHTML=`<h3 class="h">${L.ui.tender}</h3><svg viewBox="0 0 ${W} ${base+42}" role="img" aria-label="${hit.map(r=>r[0]+', '+r[2]).join('; ')}">${h}</svg><p>${hit.map(r=>`${r[0]}: ${(r[1]*(L.unit==='kg'?.45359:1)).toLocaleString(L.code,{minimumFractionDigits:2,maximumFractionDigits:2})} ${L.unit}, ${r[2]}`).join('. ')}. ${L.ui.tick}</p>`}
function choose(id,setS=true,fly=true){const c=byId[id],same=S.cut===id;S.cut=id;S.sys=c.sys;S.mus=null;if(S.view!=='cut')S.view='cut';if(setS&&c.s||(!same&&c.s&&zone(S.s)[0]!==id)){S.s=c.s;if(id==='t-bone'||id==='porterhouse')setBone(1);else if(onBack())setBone(0)}$('#s').value=S.s;if(onBack())setFace();targets();if(fly&&!(same&&!setS))goView();panel(true);
  if(!BOOT)try{history.replaceState(null,'','#'+id)}catch(e){}if(!small.matches&&!same)$('#tray').scrollTop=0}
function setBone(b){S.bone=b;document.querySelectorAll('#bone button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.b===b))}
let shown='';function list(){if(shown===S.sys)return;shown=S.sys;const de=shown==='de';$('#cuts').lang=de?'de':'en';$('#cuts').scrollTo(0,0);
  $('#cuts').innerHTML=(de?DE_GROUPS:GROUPS).map((g,i)=>`<section><h2 lang="${L.code}">${g}</h2><ul>${(de?DE_CUTS:CUTS).filter(c=>c.g===i).map(c=>`<li><button type="button" data-c="${c.id}">${c.n}</button></li>`).join('')}</ul></section>`).join('');
  document.querySelectorAll('#sys button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===shown))}
// switching keeps the knife, or the muscle, where it is
$('#sys').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.s===S.sys)return;const c=byId[S.cut],v=S.view,to=b.dataset.s;
  choose(onBack()?zoneIn(to,S.s)[0]:to==='us'?c.us[0]:c.eu.g[0]||'de-hochrippe',false,false);if(v!=='cut'){S.view=v;targets();panel(false)}});
$('#tray').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const id=b.dataset.go,bk=onBack()&&zoneIn(byId[id].sys,S.s)[0]===id;choose(id,!bk);(bk?$('#s'):$('#name')).focus({preventScroll:true});if(!bk)toTop()});
// phone: after picking a cut further down the page, bring its name up under the pinned strip
function toTop(){if(!small.matches)return;const d=$('#tray').getBoundingClientRect().top-$('#picker').getBoundingClientRect().bottom;if(d<-2)scrollBy({top:d,behavior:calm?'auto':'smooth'})}
$('#cuts').addEventListener('click',e=>{const b=e.target.closest('button');if(b){choose(b.dataset.c);toTop()}});
$('#cuts').addEventListener('pointerover',e=>{const b=e.target.closest('button');if(e.pointerType!=='touch'&&S.view!=='hide'){S.hov=b?b.dataset.c:null;wake()}});$('#cuts').addEventListener('pointerleave',()=>{S.hov=null;wake()});
// dragging: from the handle at once, from anywhere else on the slider or the country bars as soon as the finger moves sideways. A tap on the slider jumps there
{const ru=$('#ruler'),sl=$('#s');let d=null,ate=false;
  const at=x=>{const r=$('.kn').getBoundingClientRect();return 5+clamp((x-r.left)/r.width,0,1)*13.8}, go=x=>{const v=(Math.round(at(x)*20)/20).toFixed(2);if(+v===+sl.value)return;sl.value=v;sl.dispatchEvent(new Event('input'))};
  const start=()=>{d.on=true;try{ru.setPointerCapture(d.id)}catch(e){}ru.classList.add('drag')};
  ru.addEventListener('pointerdown',e=>{if(d||e.button)return;ate=false;const knob=e.target===$('#knob'),row=!!e.target.closest('.land'),k=$('#knob').getBoundingClientRect(),dx=e.clientX-(k.left+k.width/2);d={id:e.pointerId,x:e.clientX,off:Math.abs(dx)<28?dx:0,row,on:false}; // near the handle or its line, the handle keeps its place under the finger
    if(knob||!row&&e.pointerType==='mouse'){start();if(!knob){d.off=0;go(e.clientX)}if(e.pointerType==='mouse'){e.preventDefault();sl.focus({preventScroll:true})}}});
  ru.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;if(!d.on){if(Math.abs(e.clientX-d.x)<5)return;start()}ate=true;go(e.clientX-d.off)});
  const end=e=>{if(!d||e.pointerId!==d.id)return;if(!d.on&&!d.row&&e.type==='pointerup')go(e.clientX);d=null;ru.classList.remove('drag')};
  ru.addEventListener('pointerup',end);ru.addEventListener('pointercancel',end);
  ru.addEventListener('click',e=>{if(ate){ate=false;e.stopPropagation();e.preventDefault()}},true)}
$('#s').addEventListener('input',e=>{sliding=1;S.s=+e.target.value;const z=zone(S.s)[0],ch=z!==S.cut;if(ch){S.cut=z;S.mus=null;S.view='cut';if(z==='t-bone'||z==='porterhouse')setBone(1);try{history.replaceState(null,'','#'+z)}catch(e){}}setFace();targets();panel(ch)});
$('#parts').addEventListener('click',e=>{const b=e.target.closest('button');if(b)muscle(b.dataset.m)});
function muscle(k){S.mus=S.mus===k?null:k;setFace();targets();panel(false)}
$('#face').addEventListener('click',e=>{const r=e.target.getBoundingClientRect(),x=fcx+((e.clientX-r.left)/r.width-.5)*WW,y=fcy+(.5-(e.clientY-r.top)/r.height)*WH,k=NM.find(k=>cur[k]&&inside(cur[k],x,y));if(k)muscle(k);else if(S.mus)muscle(S.mus)});
$('#bone').addEventListener('click',e=>{const b=e.target.closest('button');if(b){setBone(+b.dataset.b);setFace();panel(false)}});
$('#view').addEventListener('click',e=>{const b=e.target.closest('button');if(b){S.view=b.dataset.v;S.mus=null;if(onBack())setFace();targets();goView();panel(false)}});
$('#cover').addEventListener('click',()=>{S.cover=!S.cover;targets()});
function theme(){const c=getComputedStyle(document.documentElement);G0.set(...c.getPropertyValue('--ghost').split(',').map(Number));shU.uS.value=+c.getPropertyValue('--shadow');wake()}
theme();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
// ---------- language: a menu, and a hint when the browser prefers another one
{const sel=$('#lang'),go=k=>{try{localStorage.setItem('lang',k)}catch(e){}const f=location.protocol==='file:'?'index.html':'';location.href=(L.code==='en'?'':'../')+(k==='en'?'':k+'/')+f+location.hash};
  sel.addEventListener('change',()=>go(sel.value));let had=null;try{had=localStorage.getItem('lang')}catch(e){}
  const want=(navigator.languages||[navigator.language||'']).map(x=>x.slice(0,2).toLowerCase()).find(x=>LANGS[x]);
  if(!had&&want&&want!==L.code){const b=$('#langhint');b.textContent=LANGS[want];b.lang=want;b.hidden=false;b.addEventListener('click',()=>go(want))}}
let BOOT=true;const hs=()=>decodeURIComponent(location.hash.slice(1));
size();choose(byId[hs()]?hs():L.start);/*DEBUG*/
addEventListener('hashchange',()=>{const h=hs();if(byId[h]&&h!==S.cut)choose(h)});
let n=0;(function b(){if(n++<3)requestAnimationFrame(b);else BOOT=false})();requestAnimationFrame(frame);
})();
