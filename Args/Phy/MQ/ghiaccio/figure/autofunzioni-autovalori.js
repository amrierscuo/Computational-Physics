// P± = (I ± A/|a+|)/2 per A reale a traccia nulla. Al doppio zero P = I.
(() => {
  const {bianco,voce,tratto}=figura.colori, piu='#ffb8a0', meno='#9ce7ff';
  function spettro(a,z) {
    const r=Math.hypot(a,z);
    if(!r) return {r,parti:[[1,0]]};
    return {r,parti:[[(1+a/r)/2,z/(2*r)],[(1-a/r)/2,-z/(2*r)]]};
  }
  let a=1,z=1.5,sx,w,base;
  const limita=x=>Math.round(Math.min(2,Math.max(-2,x))*20)/20;
  figura('spettro',{
    misura(W,H) {w=Math.min(W-110,620); sx=(W-w)/2+12; base=H-110},
    scegli([x,y]){a=limita(x);z=limita(y)},
    prese:{
      diag:{asse:'x',valore:()=>a,metti:x=>a=limita(x),passo:.05,scala:()=>w/4,dove:()=>[sx+w*(2+a)/4,base]},
      fuori:{asse:'x',valore:()=>z,metti:x=>z=limita(x),passo:.05,scala:()=>w/4,dove:()=>[sx+w*(2+z)/4,base+64]}
    },
    numeri:{npiu:()=>figura.due(spettro(a,z).r),nmeno:()=>figura.due(-spettro(a,z).r)},
    disegna(c,W) {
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
      const {r,parti}=spettro(a,z), y=(base-30)/2, h=y-14;
      const x=W/2-Math.min(w*.26,h*1.35), d=Math.min(h,w*.34), X=W/2+Math.min(w*.31,h*1.65);
      c.beginPath(); c.arc(x,y,d,0,Math.PI*2); c.strokeStyle=tratto; c.stroke();
      linea(x,y,x+d,y,bianco,2);
      if(r) {
        const t=Math.atan2(z,a)/2;
        for(let i=0;i<2;++i) {
          const ang=t+i*Math.PI/2, u=d*Math.cos(ang), v=-d*Math.sin(ang);
          const [p,q]=parti[i], colore=i?meno:piu, Y=y+(i?1:-1)*d*r/Math.sqrt(8);
          c.setLineDash([3,5]);
          linea(x-u,y-v,x+u,y+v,colore);
          linea(x+d*p,y-d*q,x+d,y,colore); c.setLineDash([]);
          linea(x,y,x+d*p,y-d*q,colore,4); punto(x+d*p,y-d*q,colore);
          linea(X-28,Y,X+28,Y,colore,3);
          testo(i?'a₋':'a₊',X+48,y+(i?1:-1)*Math.max(14,Math.abs(Y-y)),colore);
        }
      } else {
        testo('I',x+d/2,y-19); linea(X-28,y,X+28,y,bianco,3); testo('0',X+48,y);
      }
      punto(x,y); punto(x+d,y); scala(base,'a',-2,2); scala(base+64,'z',-2,2);
      c.restore();
    }
  });
  window.prove={spettro,stato:()=>({a,z})};
})();
