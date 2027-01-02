// Nel ramo inferiore la proiezione su |1> ha modulo |sin θ|.
(() => {
  const {bianco,voce,tratto}=figura.colori, col='#91e9ff', stima='#ffb6c8';
  function mixing(x) {
    const theta=.5*Math.atan(2*x);
    return {theta,P:Math.sin(theta)**2,F:Math.cos(theta)**2};
  }
  let x=.65,w,sx,base;
  const scegli=([v])=>x=Math.max(0,Math.min(1.2,Math.round(v*100)/100));
  figura('fedelta',{
    scegli,
    misura(W,H) {w=Math.min(W-112,660);sx=(W-w)/2+17;base=H-46},
    prese:{rapporto:{asse:'x',valore:()=>x,metti:v=>scegli([v]),passo:.01,scala:()=>w/1.2,dove:()=>[sx+w*x/1.2,base]}},
    numeri:{np:()=>mixing(x).P,nf:()=>mixing(x).F,na:()=>x*x},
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
      const X=v=>sx+w*v/1.2, Y=p=>base-37-(base-55)*p/1.5;
      for(let k=0;k<=3;k++) {
        const y=Y(k/2);
        linea(sx,y,sx+w,y,k===0?voce:tratto); testo(figura.due(k/2),sx-37,y,voce);
      }
      linea(sx,Y(0),sx,Y(1.5));
      for(const [f,colore] of [[v=>v*v,stima],[v=>mixing(v).P,col]]) {
        c.beginPath();
        for(let i=0;i<=600;i++) c.lineTo(X(i/500),Y(f(i/500)));
        c.strokeStyle=colore; c.lineWidth=2.7; c.stroke();
      }
      c.setLineDash([4,4]); linea(X(x),Y(1.5),X(x),base,bianco); c.setLineDash([]);
      punto(X(x),Y(x*x),stima,5); punto(X(x),Y(mixing(x).P),col,5);
      testo('x',sx-36,base); linea(sx,base,sx+w,base,voce);
      for(let k=0;k<=6;k++)linea(X(k/5),base-4,X(k/5),base+4);
      testo('0',sx,base+23,voce); testo(figura.due(1.2),sx+w,base+23,voce);
      testo('x = '+figura.due(x),sx+w/2,base+23);
      c.restore();
    }
  });
  window.prove={mixing,stato:()=>({x})};
})();
