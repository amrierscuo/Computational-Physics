// α nel primo quadrante. z = (N−1)π/2 + α evita la derivata infinita di arcsin alla soglia.
(() => {
  const quanti=b=>Math.ceil(2*b/Math.PI);
  function livello(b,n) {
    if(n>quanti(b) || n<1) return null;
    const min=(n-1)*Math.PI/2;
    let lo=0, hi=Math.PI/2;
    for(let i=0;i<56;++i) {
      const t=(lo+hi)/2;
      if(b*Math.cos(t)>min+t) lo=t; else hi=t;
    }
    const z=min+lo, y=b*Math.sin(lo), F=n%2?Math.cos:Math.sin;
    function psi(x) {
      if(Math.abs(x)<=1) return F(z*x);
      return F(Math.sign(x)*z)*Math.exp(-y*(Math.abs(x)-1));
    }
    return {z,y,E:-((y/b)**2),psi};
  }
  const {bianco,voce,tratto}=figura.colori, stato=document.querySelector('#livelli-buca .stato');
  let b=4,n=3,sx,w,base,s=livello(b,n);
  function scegli([a,k]) {
    b=Math.min(8,Math.max(1,Math.round(a*100)/100));
    n=Math.min(quanti(b),Math.max(1,Math.round(k))); s=livello(b,n);
    stato.setAttribute('aria-valuemax',quanti(b)); stato.setAttribute('aria-disabled',String(quanti(b)===1));
  }
  figura('livelli-buca',{
    scegli,
    misura(W,H) {w=Math.min(W-108,720); sx=(W-w)/2+13; base=H-110},
    prese:{
      fondo:{asse:'x',valore:()=>b,scala:()=>w/7,passo:.01,metti:x=>scegli([x,n]),dove:()=>[sx+w*(b-1)/7,base]},
      stato:{asse:'x',valore:()=>n,scala:()=>w/(quanti(b)-1||1),passo:1,metti:k=>scegli([b,k]),dove:()=>[sx+w*(quanti(b)===1?.5:(n-1)/(quanti(b)-1)),base+64]}
    },
    numeri:{nfondo:()=>figura.due(b),nlivello:()=>String(n),nz:()=>s.z,ne:()=>s.E},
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
      const h=base-114, top=41, Y=top-s.E*h, L=sx+w*.28, R=sx+w*.72, col='#ffc29f';
      linea(sx,top,L,top,bianco,2); linea(R,top,sx+w,top,bianco,2);
      linea(L,top,L,top+h,bianco,2); linea(R,top,R,top+h,bianco,2);
      linea(L,top+h,R,top+h,bianco,2);
      testo('0',sx-31,top); testo('−V₀',sx-31,top+h);
      testo('−a',L,top+h+33); testo('a',R,top+h+33);
      for(let j=1;j<=quanti(b);j++) {
        const y=top-h*livello(b,j).E;
        linea(L,y,R,y,j===n?col:voce,j===n?2:1);
      }
      c.setLineDash([3,5]); linea(sx,Y,L,Y,col); linea(R,Y,sx+w,Y,col); c.setLineDash([]);
      c.beginPath();
      for(let i=0;i<=1000;i++) c.lineTo(sx+w*i/1000,Y-.18*h*s.psi((i/1000-.5)/.22));
      c.strokeStyle=col; c.lineWidth=2.8; c.stroke();
      scala(base,'z₀',1,8); scala(base+64,'N',1,quanti(b)); c.restore();
    }
  });
  window.prove={livello,quanti,stato:()=>({b,n})};
})();
