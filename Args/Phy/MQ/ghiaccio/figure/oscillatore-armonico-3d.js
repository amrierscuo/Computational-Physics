// Lo stesso guscio in base cartesiana e sferica. Ogni riga è un conteggio indipendente.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function guscio(N){
    const righe=[],multipleti=[];
    for(let z=0;z<=N;z++)righe.push(N-z+1);
    for(let l=N;l>=0;l-=2)multipleti.push(l);
    return {righe,multipleti,g:righe.reduce((a,b)=>a+b,0)};
  }
  let sx,w,base,N=2;
  const scegli=([x])=>N=Math.round(Math.max(0,Math.min(6,x)));
  figura('gusci',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      numero:{asse:"x",valore:()=>N,metti:x=>scegli([x]),passo:1,scala:()=>w/6,dove:()=>[sx+w*(N-(0))/6,base]}
    },
    numeri:{ne:()=>(2*N+3)+'/2', ng:()=>String(guscio(N).g)},
    disegna(c,W,H) {
      if (!(W>106 && base>84)) return;
      c.save();
      const linea=(x,y,X,Y,col=voce,sp=1.2)=>{
        c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.strokeStyle=col; c.lineWidth=sp; c.stroke();
      };
      const testo=(s,x,y,col=bianco)=>{
        c.fillStyle=col; c.font='19px Ghiaccio, sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(s,x,y);
      };
      function scala(nome,y,tacche) {
        testo(nome,sx-45,y); linea(sx,y,sx+w,y);
        tacche.forEach((v,i)=>{
          const x=sx+w*i/(tacche.length-1);
          linea(x,y-4,x,y+4); testo(v,x,y+23,voce);
        });
      }
      const {righe,multipleti}=guscio(N),L=Math.min(W-16,750),x=(W-L)/2,sep=x+.4*L;
      const top=47,B=base-37;
      linea(sep,6,sep,B,tratto);
      testo('n',x+11,19,blu); testo('z',x+21,25,blu); testo('ℓ',sep+18,20,rosa);
      testo('(nₓ, nᵧ)',x+.26*L,20); testo('m',sep+.35*L-5,19); testo('ℓ',sep+.35*L+8,25);
      function fila(X,Y,larghezza,n,col){
        const d=Math.min(larghezza/n,28);
        c.fillStyle=col;
        for(let i=0;i<n;i++){
          c.beginPath(); c.arc(X+(i-(n-1)/2)*d,Y,Math.min(9,d*.38),0,2*Math.PI); c.fill();
        }
      }
      righe.forEach((v,z)=>{
        const y=top+(B-top)*(z+.5)/righe.length;
        testo(z,x+16,y,voce); fila(x+.2*L+14,y,.4*L-36,v,blu);
      });
      multipleti.forEach((l,i)=>{
        const y=top+(B-top)*(i+.5)/multipleti.length;
        testo(l,sep+18,y,voce); fila(sep+.3*L+15,y,.6*L-37,2*l+1,rosa);
      });
      scala('N',base,[0,1,2,3,4,5,6]);
      c.restore();
    }
  });
  window.prove={guscio,stato:()=>({N})};
})();
