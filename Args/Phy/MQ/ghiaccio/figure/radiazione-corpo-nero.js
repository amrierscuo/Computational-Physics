// Un modo della cavità. Distribuzione geometrica dei quanti termici, inclusa la coda da sei in poi.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function modo(x){
    const q=Math.exp(-x);
    const P=Array.from({length:6},(_,n)=>(1-q)*q**n);
    P.push(q**6);
    return {P,E:x/Math.expm1(x)};
  }
  let sx,w,base,x=1;
  const scegli=([v])=>x=Math.round(Math.max(.25,Math.min(6,v))*20)/20;
  figura('quanti',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      quanto:{asse:"x",valore:()=>x,metti:x=>scegli([x]),passo:0.05,scala:()=>w/5.75,dove:()=>[sx+w*(x-(0.25))/5.75,base]}
    },
    numeri:{nx:()=>figura.due(x), ne:()=>modo(x).E, nr:()=>figura.due(1/modo(x).E)},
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
      const l=sx-20,L=w+48,d=L/7,y=base-59,h=y-38;
      testo('P(n)',l+12,14);
      for(const [v,t] of [[0,'0'],[.5,'½'],[1,'1']]){
        linea(l,y-v*h,l+L,y-v*h,tratto); testo(t,l-22,y-v*h,voce);
      }
      modo(x).P.forEach((v,n)=>{
        const X=l+d*(n+.5);
        c.fillStyle=n===0?rosa:blu; c.fillRect(X-.32*d,y-h*v,.64*d,h*v);
        testo(n<6?n:'≥6',X,y+19);
      });
      testo('n',l-24,y+19);
      scala('x',base,['¼','6']);
      c.restore();
    }
  });
  window.prove={modo,stato:()=>({x})};
})();
