// x in nm, k_y in µm⁻¹, B in tesla. Per q = −e il centro si muove verso x negativi.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function livelli(B,k) {
    const h=6.62607015e-34/(2*Math.PI), e=1.602176634e-19, m=9.10938e-31;
    const L=1e9*Math.sqrt(h/(e*B)), x0=-L*L*k/1000, passo=1000*h*B/m;
    function densita(x) {
      const t=((x-x0)/L)**2, a=Math.exp(-t)/(L*Math.sqrt(Math.PI));
      return [a,2*t*a,(2*t-1)**2*a/2];
    }
    return {L,x0,passo,densita};
  }
  let B=2,k=16,base,sx,w;
  function scegli([a,b]) {
    B=Math.max(1,Math.min(4,Math.round(a*100)/100));
    k=Math.max(-40,Math.min(40,Math.round(b)));
  }
  figura('landau',{
    scegli,
    misura(W,H) {w=Math.min(W-131,735); sx=(W-w)/2+20; base=H-110},
    prese:{
      campo:{asse:'x',valore:()=>B,metti:x=>scegli([x,k]),scala:()=>w/3,passo:.01,dove:()=>[sx+w*(B-1)/3,base]},
      onda:{asse:'x',valore:()=>k,metti:x=>scegli([B,x]),scala:()=>w/80,passo:1,dove:()=>[sx+w*(k+40)/80,base+64]}
    },
    numeri:{nl:()=>figura.due(livelli(B,k).L),nd:()=>livelli(B,k).passo},
    disegna(c) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };

      const {x0,passo,densita}=livelli(B,k), y=base-61, h=(y-16)/1.4;
      const X=x=>sx+w*(x+110)/220, centro=X(x0);
      linea(sx,y,sx+w,y); linea(sx,y,sx,16); testo('meV',sx-39,16);
      for(const E of [0,.5,1]) {
        testo(figura.due(E),sx-39,y-E*h,voce); linea(sx-4,y-E*h,sx+3,y-E*h);
      }
      testo('−110',sx,y+20,voce); testo('110',sx+w,y+20,voce); testo('x / nm',sx+w/2,y+20);
      c.setLineDash([4,5]); linea(centro,16,centro,y); c.setLineDash([]);
      for(let n=0;n<3;n++) {
        const Y=y-(n+.5)*passo*h, col=['#97ebff','#ffd9a8','#ffb8d7'][n];
        linea(sx,Y,sx+w,Y,col);
        c.beginPath();
        for(let i=0;i<=720;i++) {
          const x=220*i/720-110;
          c.lineTo(X(x),Y-h*3.7*densita(x)[n]);
        }
        c.strokeStyle=col; c.lineWidth=2.3; c.stroke();
        c.lineTo(sx+w,Y); c.lineTo(sx,Y); c.closePath(); c.fillStyle=col+'30'; c.fill();
      }
      for(const [Y,nome,limiti] of [[base,'B / T',[1,2,3,4]],[base+64,'kᵧ µm',[-40,-20,0,20,40]]]){
        testo(nome,sx-46,Y); linea(sx,Y,sx+w,Y,tratto,2);
        limiti.forEach((v,i)=>{
          const x=sx+w*i/(limiti.length-1);
          linea(x,Y-5,x,Y+5); testo(String(v).replace('-','−'),x,Y+24,voce);
        });
      }
      c.restore();
    }
  });
  window.prove={livelli,stato:()=>({B,k})};
})();
