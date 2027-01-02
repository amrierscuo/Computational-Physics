// Serie di Balmer nel vuoto, con i valori arrotondati del limite dati nell’esempio.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function riga(n){
    const q=1-4/(n*n);
    return {l:364.7/q,E:3.40*q};
  }
  let sx,w,base,n=4;
  const scegli=([x])=>n=Math.round(Math.max(3,Math.min(15,x)));
  figura('balmer',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      livello:{asse:"x",valore:()=>n,metti:x=>scegli([x]),passo:1,scala:()=>w/12,dove:()=>[sx+w*(n-(3))/12,base]}
    },
    numeri:{nn:()=>String(n), nl:()=>riga(n).l.toFixed(1), ne:()=>figura.due(riga(n).E)},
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
      const X=l=>sx+w*(l-350)/320,y=base-92;
      linea(sx,y,sx+w,y);
      for(const l of [350,450,550,650]){
        linea(X(l),y,X(l),y+5); testo(l,X(l),y+21,voce);
      }
      testo('nm',sx+w/2,y+44);
      for(let i=3;i<=45;i++){
        const x=X(riga(i).l);
        linea(x,58,x,y,blu,i<10?2.3:1.2);
      }
      const b=X(364.7),v=X(riga(n).l);
      c.setLineDash([6,4]); linea(b,41,b,y,bianco,2); c.setLineDash([]);
      linea(v,48,v,y,rosa,4); testo('n = '+n,v,26,rosa);
      testo('∞',b-19,50);
      scala('nᵢ',base,[3,5,7,9,11,13,15]);
      c.restore();
    }
  });
  window.prove={riga,stato:()=>({n})};
})();
