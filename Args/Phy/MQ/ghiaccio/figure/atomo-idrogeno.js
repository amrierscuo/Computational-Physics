// x=r/a0. Radiale normalizzata per Z=1, compreso il segno tra due nodi.
(() => {
  function radiale(n, l) {
    const k = n-l-1, a = 2*l+1;
    let N = (2/n)**3 / (2*n);
    for (let j=k+1; j<=n+l; j++) N /= j;
    function R(x) {
      const z=2*x/n;
      let p=1, q=0;
      for(let j=1; j<=k; j++) [p,q]=[((2*j-1+a-z)*p-(j-1+a)*q)/j,p];
      return Math.sqrt(N)*Math.exp(-z/2)*z**l*p;
    }
    const P=x=>(x*R(x))**2, fine=3*n*(n+1), nodi=[];
    let prec=0;
    for(let i=1;i<=1800;i++) {
      const x=fine*i/1800, p=R(x);
      if(prec*p<0 || p===0) {
        let a=x-fine/1800, b=x;
        for(let j=0;j<52;j++) {
          const c=(a+b)/2; if(R(c)*prec>0) a=c; else b=c;
        }
        nodi.push(b);
      }
      prec=p;
    }
    // Un massimo per intervallo. La derivata logaritmica di P si annulla
    // una sola volta fra due nodi e, dopo l'ultimo, prima della coda.
    const picchi=[0,...nodi].map((x,i)=>{
      let a=x,b=nodi[i]??fine;
      for(let j=0;j<60;j++){
        const c=(a+b)/2;
        const d=nodi.reduce((v,t)=>v+1/(c-t),(l+1)/c-1/n);
        if(d>0) a=c; else b=c;
      }
      return (a+b)/2;
    });
    const max=Math.max(...picchi.map(P));
    return {R,P,fine,nodi,picchi,max};
  }
  let n=3,l=0,s=radiale(n,l),sx,w,base;
  const {bianco,voce,tratto}=figura.colori, elle=document.querySelector('#radiali .elle');
  function scegli([a,b]) {
    const N=Math.max(1,Math.min(5,Math.round(a))), L=Math.max(0,Math.min(N-1,Math.round(b)));
    if(n===N && l===L) return;
    n=N; l=L; s=radiale(n,l);
    elle.setAttribute('aria-valuemax',n-1); elle.setAttribute('aria-disabled',String(n===1));
  }
  figura('radiali',{
    scegli,
    misura(W,H) {w=Math.min(W-112,760); sx=W/2-w/2+12; base=H-110},
    prese:{
      enne:{asse:'x',valore:()=>n,metti:a=>scegli([a,l]),scala:()=>w/4,passo:1,dove:()=>[sx+w*(n-1)/4,base]},
      elle:{asse:'x',valore:()=>l,metti:b=>scegli([n,b]),scala:()=>w/(n-1||1),passo:1,dove:()=>[sx+(n===1?w/2:w*l/(n-1)),base+64]}
    },
    numeri:{nn:()=>String(n),nl:()=>String(l),nnodi:()=>String(s.nodi.length),
      npicchi:()=>String(s.picchi.length),rpicco:()=>figura.due(s.picchi.at(-1))},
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
      const y=base-59,h=y-47;
      linea(sx,47,sx,y); linea(sx,y,sx+w,y);
      testo('a₀ r² |R|²',sx+26,17);
      const tetto=Math.ceil(s.max*100)/100;
      testo(figura.due(tetto),sx-34,47,voce);
      c.setLineDash([3,5]); linea(sx,47,sx+w,47,tratto); c.setLineDash([]);
      testo('0',sx,y+20,voce); testo('r / a₀',sx+w/2,y+20); testo(s.fine,sx+w,y+20,voce);
      c.beginPath();
      for(let k=0;k<=1400;k++) c.lineTo(sx+w*k/1400,y-h*s.P(s.fine*k/1400)/tetto);
      c.strokeStyle='#ffb7a3'; c.lineWidth=2.7; c.stroke();
      c.lineTo(sx+w,y); c.closePath(); c.fillStyle='rgba(255,176,154,.12)'; c.fill();
      for(const x of s.nodi) punto(sx+w*x/s.fine,y,'#b3ecff',4);
      for(const x of s.picchi) {
        const X=sx+w*x/s.fine,Y=y-h*s.P(x)/tetto;
        if(x===s.picchi.at(-1)){
          c.setLineDash([3,5]); linea(X,Y,X,y,'#ffe19b'); c.setLineDash([]);
        }
        punto(X,Y,'#ffe19b',4);
      }
      scala(base,'n',1,5); scala(base+64,'ℓ',0,n-1); c.restore();
    }
  });
  window.prove={radiale,stato:()=>({n,l,nodi:s.nodi,picchi:s.picchi})};
})();
