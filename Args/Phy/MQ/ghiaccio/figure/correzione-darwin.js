// Idrogeno. Energie in µeV a partire dal valore arrotondato di α⁴mc² nella pagina.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function contributi(n) {
    const D=1450/(2*n**3), rel=-D*(2-.75/n);
    return {D,rel,tot:rel+D};
  }
  let n=1,w,sx,base;
  const scegli=([x])=>n=Math.round(Math.max(1,Math.min(6,x)));
  figura('darwin',{
    scegli,
    misura(W,H) {w=Math.min(W-135,650); sx=(W-w)/2+22; base=H-47},
    prese:{livello:{asse:'x',valore:()=>n,metti:x=>scegli([x]),passo:1,scala:()=>w/5,dove:()=>[sx+w*(n-1)/5,base]}},
    numeri:{nd:()=>figura.due(contributi(n).D),nt:()=>figura.due(contributi(n).tot)},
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
      const {rel,tot,D}=contributi(n), X=v=>sx+(1+v/2)*w, h=(base-93)/2;
      for(let j=0;j<=4;j++) {
        const val=(j-4)/2;
        linea(X(val),46,X(val),2*h+54,j===4?voce:tratto);
        if(j%2===0)testo(String(val).replace('-','−'),X(val),20,voce);
      }
      const a=X(rel/D),b=X(tot/D),zero=X(0);
      c.setLineDash([4,3]); linea(a,48,a,48+h); linea(b,48+h,b,48+2*h); c.setLineDash([]);
      function freccia(i,nome,da,a,col) {
        const y=48+i*h,dx=Math.sign(a-da);
        testo(nome,sx-48,y,col);
        linea(da,y,a-7*dx,y,col,7);
        c.beginPath(); c.moveTo(a,y); c.lineTo(a-10*dx,y-9); c.lineTo(a-10*dx,y+9); c.closePath();
        c.fillStyle=col; c.fill();
      }
      freccia(0,'p⁴',zero,a,'#9bdeff');
      freccia(1,'Darwin',a,b,'#ffb595');
      freccia(2,'Σ',zero,b,bianco);
      scala(base,'n',1,6); c.restore();
    }
  });
  window.prove={contributi,stato:()=>({n})};
})();
