// Coefficienti nelle due colonne. θ parametrizza lo spinore reale, non la direzione dello spin.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function colonne(t) {
    const a=t*Math.PI/180, s=Math.abs(t)===90?0:Math.cos(a), d=Math.sin(a);
    return {s,d,gram:d*d};
  }
  let t=48,sx,w,base;
  const scegli=([x])=>t=Math.round(Math.max(-90,Math.min(90,x)));
  figura('slater',{
    scegli,
    misura(W,H) {w=Math.min(W-112,640);sx=(W-w)/2+11;base=H-47},
    prese:{ang:{asse:'x',valore:()=>t,metti:x=>scegli([x]),scala:()=>w/180,passo:1,dove:()=>[sx+w*(t+90)/180,base]}},
    numeri:{ns:()=>colonne(t).s,na:()=>colonne(t).d,nd:()=>colonne(t).gram},
    disegna(c,W) {
      // Quando la figura è nascosta il ResizeObserver può misurare un riquadro nullo.
      const y=(base-31)/2,r=Math.min(y-17,(W-107)/2);
      if (!(r>0)) return;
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
      const {s,d}=colonne(t),x=W/2-r;
      const X=x+r*s,Y=y-r*d, col=d<0?'#ffb1b8':'#9ee8ff';
      linea(x-12,y,x+2*r+7,y,voce); linea(x,y-r,x,y+r,voce);
      testo('uβ',x-24,y-r,voce); testo('uα',x+2*r+27,y,voce);
      c.beginPath(); c.arc(x,y,r,-Math.PI/2,Math.PI/2); c.strokeStyle=tratto; c.stroke();
      c.beginPath(); c.moveTo(x,y); c.lineTo(x+r,y); c.lineTo(X+r,Y); c.lineTo(X,Y); c.closePath();
      c.fillStyle=d<0?'rgba(255,131,152,.18)':'rgba(135,220,255,.2)';c.fill();
      c.setLineDash([5,4]);linea(X,Y,X+r,Y,col);linea(x+r,y,X+r,Y,col); c.setLineDash([]);
      linea(x,y,x+r,y,'#ffd392',5); punto(x+r,y,'#ffd392',6);
      linea(x,y,X,Y,col,2.7); punto(X,Y,col); punto(x,y);
      testo('θ',sx-36,base); linea(sx,base,sx+w,base,voce);
      for(let j=0;j<=4;j++)linea(sx+w*j/4,base-4,sx+w*j/4,base+4);
      testo('−90°',sx,base+23,voce); testo('90°',sx+w,base+23,voce);
      testo(String(t).replace('-','−')+'°',sx+w/2,base+23); c.restore();
    }
  });
  window.prove={colonne,stato:()=>({t})};
})();
