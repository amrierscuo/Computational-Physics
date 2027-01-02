// Unità mc²(Zα)⁴/n³. Calcolo separato dei tre valori medi prima della somma.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function contributi(n,j) {
    return [j-.5,j+.5].filter(l=>l<n).map(l=>{
      const mv=3/(8*n)-.5/(l+.5);
      const so=l?(j*(j+1)-l*(l+1)-.75)/(4*l*(l+.5)*(l+1)):0;
      const d=l?0:.5;
      return {l,mv,so,d,tot:mv+so+d};
    });
  }
  // Per Z=1, mc²α⁴ = 2 α² E_I. Si riduce la frazione con soli interi.
  function frazione(n,j) {
    let a=3*(2*j+1)-8*n, b=4*n**4*(2*j+1);
    let x=-a,y=b;
    while(y) [x,y]=[y,x%y];
    return '−'+(-a/x)+'/'+(b/x);
  }
  let n=2,j=.5,sx,w,base;
  const tot=document.querySelector('#fine-idrogeno .tot');
  function scegli([a,b]) {
    n=Math.max(1,Math.min(6,Math.round(a)));
    j=Math.max(.5,Math.min(n-.5,Math.round(b-.5)+.5));
    tot.setAttribute('aria-valuemax',n-.5);
    tot.setAttribute('aria-disabled',String(n===1));
  }
  figura('fine-idrogeno',{
    scegli,
    misura(W,H) {w=Math.min(W-134,686);sx=(W-w)/2+23;base=H-110},
    prese:{
      enne:{asse:'x',valore:()=>n,metti:x=>scegli([x,j]),passo:1,scala:()=>w/5,dove:()=>[sx+w*(n-1)/5,base]},
      tot:{asse:'x',valore:()=>j,metti:x=>scegli([n,x]),passo:1,scala:()=>w/(n-1||1),dove:()=>[sx+w*(n===1 ? .5 : (j-.5)/(n-1)),base+64]}
    },
    numeri:{nf:()=>contributi(n,j)[0].tot,nidrogeno:()=>frazione(n,j)},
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
      const stati=contributi(n,j), fondo=base-38, X0=sx+w;
      const lim=Math.ceil(100*Math.max(...stati.map(s=>-Math.min(s.mv,s.tot))))/100;
      const X=e=>X0+w*e/lim;
      for(let i=0;i<3;i++){
        const E=-i*lim/2;
        testo(i?figura.due(E):'0',X(E),17,voce);
        linea(X(E),37,X(E),fondo,tratto);
      }
      const fine=X(stati[0].tot);
      c.setLineDash([3,5]); linea(fine,37,fine,fondo,bianco); c.setLineDash([]);
      stati.forEach(({l,mv,so,d,tot},i)=>{
        const Y=37+(fondo-37)*(i+.5)/stati.length;
        testo('ℓ = '+l,sx-48,Y);
        const colore=l?'#ffa7ce':'#ffdc84';
        linea(X0,Y-11,X(mv),Y-11,'#93e4ff',6);
        linea(X(mv),Y-11,X(mv),Y+11,voce,2);
        linea(X(mv),Y+11,X(tot),Y+11,colore,6);
        punto(X0,Y-11,'#93e4ff'); punto(X(tot),Y+11,bianco,5);
      });
      scala(base,'n',1,6);
      const y=base+64; testo('j',sx-33,y); if(n>1)linea(sx,y,X0,y,tratto,2);
      for(let i=0;i<n;i++){
        const x=sx+w*(n===1 ? .5 : i/(n-1));
        linea(x,y-4,x,y+4); testo((2*i+1)+'/2',x,y+24,voce);
      }
      c.restore();
    }
  });
  window.prove={contributi,frazione,stato:()=>({n,j})};
})();
