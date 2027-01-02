// In unità dell'oscillatore la distanza di ciascun punto di inversione dal minimo è √(2n+1).
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function oscillatore(F) {
    const centro=-F, shift=-F*F/2;
    return {centro,shift,U:x=>x*x/2+F*x,livelli:[0,1,2,3].map(n=>{
      const r=Math.sqrt(2*n+1);
      return {sin:centro-r,des:centro+r,E:n+.5+shift};
    })};
  }
  let F=1.5,sx,w,base;
  const scegli=([x])=>F=Math.round(100*Math.max(-2,Math.min(2,x)))/100;
  figura('traslato',{
    scegli,
    misura(W,H) {w=Math.min(W-115,700);sx=(W-w)/2+10;base=H-47},
    prese:{forza:{asse:'x',valore:()=>F,metti:x=>scegli([x]),passo:.01,scala:()=>w/4,dove:()=>[sx+w*(F+2)/4,base]}},
    numeri:{nc:()=>figura.due(-F),ne:()=>oscillatore(F).shift},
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
      function scala(y, nome, min, max, colore = voce) {
        testo(nome,sx-33,y,colore); if (min !== max) linea(sx,y,sx+w,y,tratto,2);
        for (let k=min;k<=max;++k) {
          const x = sx + w*(max===min ? .5 : (k-min)/(max-min));
          linea(x,y-4,x,y+4,voce);
          testo(String(k).replace('-', '−'),x,y+24,voce);
        }
      }
      const X=x=>sx+w*(x+6)/12,Y=e=>18+(4-e)*(base-80)/6;
      for(let j=-2;j<=4;j+=2){
        linea(sx,Y(j),sx+w,Y(j),j===0?voce:tratto); testo(String(j).replace('-','−'),sx-25,Y(j),voce);
      }
      testo('x',sx+w+22,Y(0)); linea(X(0),Y(-2),X(0),Y(4),voce);
      for(const originale of [true,false]){
        const {centro,shift,U,livelli}=oscillatore(originale?0:F),r=Math.sqrt(2*(4-shift));
        c.setLineDash(originale?[5,5]:[]);
        for(const {sin,des,E} of livelli) linea(X(sin),Y(E),X(des),Y(E),originale?voce:'#9ce9ff',originale?1:2.5);
        c.beginPath();
        for(let i=0;i<=400;i++) {
          const x=centro+r*(i/200-1); c.lineTo(X(x),Y(U(x)));
        }
        c.strokeStyle=originale?voce:'#ffc19b'; c.lineWidth=originale?1.5:2.7; c.stroke();
        if(!originale)punto(X(centro),Y(shift),'#ffc19b');
      }
      scala(base,'F',-2,2); c.restore();
    }
  });
  window.prove={oscillatore,stato:()=>({F})};
})();
