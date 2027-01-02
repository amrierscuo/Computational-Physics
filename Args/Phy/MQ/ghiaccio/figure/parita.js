// Integrando del dipolo fra due stati dell’oscillatore. Ricorrenza per le funzioni di Hermite normalizzate.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function psi(n,x){
    let a=0,b=Math.exp(-x*x/2)/Math.PI**.25;
    for(let k=1;k<=n;k++) [a,b]=[b,Math.sqrt(2/k)*x*b-Math.sqrt((k-1)/k)*a];
    return b;
  }
  const dipolo=(m,n)=>Math.abs(m-n)===1?Math.sqrt(Math.max(m,n)/2):0;
  let sx,w,base,n=1,m=2;
  const livello=x=>Math.round(Math.max(0,Math.min(6,x)));
  function scegli([i,j]){ n=livello(i); m=livello(j); }
  figura('dipolo',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      primo:{asse:"x",valore:()=>n,metti:x=>scegli([x,m]),passo:1,scala:()=>w/6,dove:()=>[sx+w*(n-(0))/6,base-62]},
      secondo:{asse:"x",valore:()=>m,metti:x=>scegli([n,x]),passo:1,scala:()=>w/6,dove:()=>[sx+w*(m-(0))/6,base]}
    },
    numeri:{nn:()=>String(n), nm:()=>String(m), nx:()=>dipolo(m,n)},
    disegna(c,W,H) {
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
      const y=(base-116)/2,h=(y-16)/1.05;
      for(const j of [-1,0,1]){
        linea(sx,y-j*h,sx+w,y-j*h,j?tratto:voce); testo(String(j).replace('-','−'),sx-22,y-j*h,voce);
      }
      for(const j of [-5,0,5]){
        const X=sx+w*(.5+j/10); linea(X,13,X,2*y-13,tratto); testo(j<0?'−5':j,X,2*y+2,voce);
      }
      testo('x / ℓ',sx-45,2*y+2);
      for(const [a,col] of [[1,blu],[-1,rosa]]){
        c.beginPath(); c.moveTo(sx,y);
        for(let i=0;i<=1000;i++){
          const x=i/100-5,v=x*psi(n,x)*psi(m,x);
          c.lineTo(sx+w*i/1000,y-h*(a*v>0?v:0));
        }
        c.lineTo(sx+w,y); c.fillStyle=col; c.fill();
      }
      scala('n',base-62,[0,1,2,3,4,5,6]);
      scala('m',base,[0,1,2,3,4,5,6]);
      c.restore();
    }
  });
  window.prove={psi,dipolo,stato:()=>({n,m})};
})();
