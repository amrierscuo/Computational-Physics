// u = x/L. Termini incrociati di sin(πu) e sin(2πu), integrati su ciascuna metà.
(() => {
  const {bianco,voce,tratto}=figura.colori, hbar=658.21195695; // meV fs
  function bilancio(t,W) {
    const N=Math.exp(-2*W*t/hbar), fase=2*Math.PI*t/132;
    const P=N*(.5+4*Math.cos(fase)/(3*Math.PI));
    function densita(u) {
      const a=Math.sin(Math.PI*u),b=Math.sin(2*Math.PI*u);
      return N*((a+b*Math.cos(fase))**2+(b*Math.sin(fase))**2);
    }
    return {N,P,densita};
  }
  let t=43,W0=0,sx,w,base;
  function scegli([a,b]) {t=Math.max(0,Math.min(200,a)); W0=Math.max(0,Math.min(8,Math.round(10*b)/10))}
  figura('bilancio',{
    scegli,
    misura(W,H) {w=Math.min(W-126,700); sx=(W-w)/2+18; base=H-110},
    prese:{
      tempo:{asse:'x',valore:()=>t,metti:x=>scegli([Math.round(x*10)/10,W0]),scala:()=>w/200,passo:.1,dove:()=>[sx+w*t/200,base]},
      pozzo:{asse:'x',valore:()=>W0,metti:x=>scegli([t,x]),scala:()=>w/8,passo:.1,dove:()=>[sx+w*W0/8,base+64]}
    },
    numeri:{np:()=>bilancio(t,W0).P,nn:()=>bilancio(t,W0).N},
    disegna(c) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };

      const {N,P,densita}=bilancio(t,W0), y=base-59,h=y-47;
      const colori=['#ffbe97','#88dfff'];
      testo('1',sx-31,20); linea(sx,20,sx+w,20,tratto,9);
      linea(sx,20,sx+w*P,20,colori[0],9); linea(sx+w*P,20,sx+w*N,20,colori[1],9);
      testo('Lρ',sx-31,54); linea(sx,y,sx+w,y);
      for(let j=0;j<=2;j++) {
        const x=sx+w*j/2;
        if(j===1)c.setLineDash([3,5]);
        linea(x,y,x,46,voce,j===1?1:2); c.setLineDash([]);
        testo(['0','L / 2','L'][j],x,y+20);
      }
      for(let j=0;j<2;j++){
        c.beginPath();
        for(let i=0;i<=500;i++) {
          const u=j/2+i/1000; c.lineTo(sx+w*u,y-h*densita(u)/3.2);
        }
        c.strokeStyle=colori[j]; c.lineWidth=2.6; c.stroke();
        c.lineTo(sx+w*(j+1)/2,y); c.lineTo(sx+w*j/2,y); c.closePath();
        c.fillStyle=colori[j]+'45'; c.fill();
      }
      for(const [Y,s,m,v] of [[base,'t / fs',200,t],[base+64,'meV',8,W0]]){
        testo(s,sx-42,Y); linea(sx,Y,sx+w,Y,tratto,2);
        for(let i=0;i<=4;i++) linea(sx+w*i/4,Y-5,sx+w*i/4,Y+5);
        testo('0',sx,Y+24,voce); testo(m,sx+w,Y+24,voce);
        testo((m===8?'W₀ = ':'t = ')+figura.due(v),sx+w/2,Y+24);
      }
      c.restore();
    }
  });
  window.prove={bilancio,stato:()=>({t,W0})};
})();
