// Energie in unità di mc². Razionalizzazione per evitare la cancellazione a piccolo impulso.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function energia(u) {
    const classica=u*u/2,mv=-classica*classica/2;
    return {classica,mv,quarta:classica+mv,esatta:u*u/(1+Math.hypot(1,u))};
  }
  let u=.95,sx,w,base;
  figura('dispersione',{
    misura(W,H) {w=Math.min(W-115,700);sx=(W-w)/2+16;base=H-47},
    prese:{impulso:{asse:'x',valore:()=>u,metti:x=>u=Math.round(Math.max(0,Math.min(1.4,x))*100)/100,passo:.01,scala:()=>w/1.4,dove:()=>[sx+w*u/1.4,base]}},
    numeri:{nt:()=>energia(u).esatta,nc:()=>energia(u).mv},
    disegna(c) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };
      const punto = (x, y, colore = bianco, r = 4) => {
        c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = colore; c.fill();
      };
      const X=v=>sx+w*v/1.4,Y=e=>base-37-e*(base-55);
      for(let j=0;j<=4;j++){
        const y=Y(j/4);
        testo(figura.due(j/4),sx-34,y,voce);linea(sx,y,sx+w,y,j?tratto:voce);
      }
      linea(sx,Y(0),sx,Y(1)); c.setLineDash([4,4]);linea(X(u),Y(1),X(u),base,voce); c.setLineDash([]);
      for(const [chiave,col] of [['classica','#85dcff'],['quarta','#ff96bc'],['esatta',bianco]]){
        c.beginPath();
        for(let i=0;i<=700;i++) c.lineTo(X(i/500),Y(energia(i/500)[chiave]));
        c.strokeStyle=col;c.lineWidth=2.6;c.stroke();punto(X(u),Y(energia(u)[chiave]),col,4);
      }
      testo('p/mc',sx-43,base);linea(sx,base,sx+w,base,voce);
      for(let i=0;i<=7;i++)linea(X(i/5),base-4,X(i/5),base+4);
      testo('0',sx,base+23,voce);testo(figura.due(1.4),sx+w,base+23,voce);testo(figura.due(u),sx+w/2,base+23);
      c.restore();
    }
  });
  window.prove={energia,stato:()=>({u})};
})();
