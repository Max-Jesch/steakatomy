function decodeCow(meta,B){
  const u16=(o,n,k)=>B[o+k]|B[o+n+k]<<8, zz=x=>(x>>>1)^-(x&1);
  return meta.parts.map(m=>{
    const n=m.n,N3=n*3,position=new Float32Array(N3);
    for(let a=0;a<3;a++){let v=0;for(let i=0;i<n;i++){v+=zz(u16(m.p,N3,a*n+i));position[i*3+a]=m.lo[a]+v*m.sc[a]}}
    const T=m.t*3,index=new Uint16Array(T);let hi=0;for(let i=0;i<T;i++){const x=hi-u16(m.i,T,i);index[i]=x;if(x>=hi)hi=x+1}
    const out={...m,position,index};
    if(m.u!==undefined){const U=new Float32Array(n*2),K=new Uint8Array(n);let k=0;
      for(let a=0;a<2;a++){let v=0;for(let i=0;i<n;i++){v+=zz(u16(m.u,n*2,a*n+i));U[i*2+a]=v/2000}}
      for(let i=0;i<n;i++){k=(k+B[m.k+i])&255;K[i]=k*15}out.uv=U;out.tendon=K}
    return out})}
