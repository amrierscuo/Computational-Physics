// Ampiezze delle due righe (tripletto, singoletto). σ vale +1 o −1.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function somma(t,f,sigma) {
    const rad=Math.PI/180, a=Math.cos(t*rad)/Math.SQRT2, b=sigma*Math.sin(t*rad)/Math.SQRT2;
    const x=a+b*Math.cos(f*rad), y=b*Math.sin(f*rad);
    return {a,x,y,P:x*x+y*y};
  }
  let t=45,f=60,w,sx,base;
  function scegli([a,b]) {t=Math.max(0,Math.min(90,Math.round(a))); f=Math.max(0,Math.min(180,Math.round(b)))}
  figura('due-spin',{
    scegli,
    misura(W,H) {w=Math.min(W-108,675); sx=(W-w)/2+12; base=H-110},
    prese:{
      ang:{asse:'x',valore:()=>t,metti:x=>scegli([x,f]),passo:1,scala:()=>w/90,dove:()=>[sx+w*t/90,base]},
      fase:{asse:'x',valore:()=>f,metti:x=>scegli([t,x]),passo:1,scala:()=>w/180,dove:()=>[sx+w*f/180,base+64]}
    },
    numeri:{nt:()=>somma(t,f,1).P,ns:()=>somma(t,f,-1).P},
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
      const r=Math.min((base-94)/2,W*.205), y=(base-31)/2;
      for(const s of [1,-1]) {
        const X=W/2-s*Math.min(W*.24,1.58*r), {a,x,y:v,P}=somma(t,f,s), u=X+a*r, U=X+x*r,V=y-v*r;
        testo(s>0?'|1, 0⟩':'|0, 0⟩',X,y-r-16);
        c.beginPath(); c.arc(X,y,r,0,Math.PI*2); c.strokeStyle=tratto; c.lineWidth=1.5; c.stroke();
        linea(X-r,y,X+r,y,tratto); linea(X,y-r,X,y+r,tratto);
        linea(X,y,u,y,'#ffb490',5); linea(u,y,U,V,'#9de9ff',5);
        linea(X,y,U,V,bianco,2); punto(u,y,'#ffb490',3); punto(U,V);
        const Y=y+r+15; linea(X-r,Y,X+r,Y,tratto,6);
        linea(X-r,Y,X-r+2*r*P,Y,bianco,6);
      }
      for(const [Y,s,m] of [[base,'θ',90],[base+64,'φ',180]]){
        testo(s,sx-36,Y); linea(sx,Y,sx+w,Y,tratto,2);
        for(let i=0;i<=4;i++) {
          const X=sx+w*i/4; linea(X,Y-4,X,Y+4);
          if(!(i%2)) testo(m*i/4+'°',X,Y+24,voce);
        }
      }
      c.restore();
    }
  });
  window.prove={somma,stato:()=>({t,f})};
})();
