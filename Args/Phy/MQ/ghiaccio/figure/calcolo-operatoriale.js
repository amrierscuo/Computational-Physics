// ħ = 1. Parte immaginaria di 6i x p²ψ e del commutatore completo.
(() => {
  function azione(x,b) {
    const t=x-b, psi=Math.exp(-t*t/2), primo=6*x*(1-t*t)*psi, correzione=6*t*psi;
    return {primo,correzione,esatto:primo+correzione};
  }
  let b=.75,sx,w,base;
  const {bianco,voce,tratto}=figura.colori;
  const sposta=x=>b=Math.round(Math.max(-2,Math.min(2,x))*100)/100;
  figura('ordine',{
    misura(W,H) {w=Math.min(W-108,780); sx=(W-w)/2+11; base=H-47},
    scegli([x]) {sposta(x)},
    prese:{centro:{asse:'x',valore:()=>b,scala:()=>w/4,passo:.01,metti:sposta,dove:()=>[sx+w*(b+2)/4,base]}},
    numeri:{nb:()=>figura.due(b)},
    disegna(c) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };

      function scala(y, nome, min, max, colore = voce) {
        testo(nome,sx-33,y,colore); if (min !== max) linea(sx,y,sx+w,y,tratto,2);
        for (let k=min;k<=max;++k) {
          const x = sx + w*(max===min ? .5 : (k-min)/(max-min));
          linea(x,y-4,x,y+4,voce);
          testo(String(k).replace('-', '−'),x,y+24,voce);
        }
      }
      const y=(base-31)/2,h=(y-18)/15;
      linea(sx,y,sx+w,y); linea(sx+w/2,y-15*h,sx+w/2,y+15*h);
      for(const k of [-12,-6,6,12]){
        testo(String(k).replace('-','−'),sx-25,y-h*k,voce); linea(sx,y-h*k,sx+w,y-h*k,tratto);
      }
      testo('x',sx+w+19,y);
      for(const k of [-5,0,5]) testo(String(k).replace('-','−'),sx+w*(k+5)/10,y+h*15+7,voce);
      for(const [nom,col] of [['primo','#91e4ff'],['esatto','#ffb3c9']]){
        c.beginPath();
        for(let i=0;i<=1200;i++) c.lineTo(sx+w*i/1200,y-h*azione(i/120-5,b)[nom]);
        c.strokeStyle=col; c.lineWidth=2.7; c.stroke();
      }
      scala(base,'b',-2,2); c.restore();
    }
  });
  window.prove={azione,stato:()=>({b})};
})();
