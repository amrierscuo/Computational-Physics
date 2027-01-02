// Il segno di scambio dello spin è (−1)^(S+1). Una riga per multipletto.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function termini(L) {
    const S=L%2, righe=[];
    for(let J=Math.abs(L-S);J<=L+S;J++){
      const nome=(S?'³':'¹')+'SPDF'[L]+'₀₁₂₃₄'[J];
      righe.push({J,nome,m:Array.from({length:2*J+1},(_,i)=>i-J)});
    }
    return {S,righe,tot:righe.reduce((n,r)=>n+r.m.length,0)};
  }
  let L=1,sx,w,base;
  const scegli=([x])=>L=Math.round(Math.max(0,Math.min(3,x)));
  figura('coppia',{
    scegli,
    misura(W,H) {w=Math.min(W-138,612);sx=(W-w)/2+9;base=H-47},
    prese:{orb:{asse:'x',valore:()=>L,metti:x=>scegli([x]),passo:1,scala:()=>w/3,dove:()=>[sx+w*L/3,base]}},
    numeri:{ns:()=>String(termini(L).S),nn:()=>String(termini(L).tot)},
    disegna(c) {
      if (!(w>0 && base>86)) return;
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
      const {righe}=termini(L), max=Math.max(1,righe[righe.length-1].J),X=m=>sx+w*(.5+m/(2*max));
      testo('Mⱼ',sx-45,24);
      for(let m=-max;m<=max;m++){
        testo(String(m).replace('-','−'),X(m),24,voce);linea(X(m),44,X(m),base-42,tratto);
      }
      righe.forEach(({J,nome,m},i)=>{
        const y=44+(i+.5)*(base-86)/righe.length,col=['#ffdc9b','#a1eaff','#f8b4cf'][i];
        testo(nome,sx-45,y,col);testo(2*J+1,sx+w+34,y,col);
        linea(X(-J),y,X(J),y,col);
        for(let v of m)punto(X(v),y,col,Math.min(8,w/26));
      });
      scala(base,'L',0,3);
      c.restore();
    }
  });
  window.prove={termini,stato:()=>({L})};
})();
