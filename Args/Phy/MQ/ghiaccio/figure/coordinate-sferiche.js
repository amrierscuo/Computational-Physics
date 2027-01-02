// Vista ortografica dal piano equatoriale. Angoli in gradi per le prese, radianti per l’area.
(() => {
  const rad=Math.PI/180, {bianco,voce,tratto}=figura.colori;
  function zona(t,d) {
    const r=Math.sin(t*rad), z=Math.cos(t*rad);
    return {r,z,area:d*rad*(Math.cos((t-10)*rad)-Math.cos((t+10)*rad))};
  }
  let t=56,d=80,sx,w,base;
  const limita=(a,m)=>Math.max(10,Math.min(m,Math.round(a)));
  figura('sfera',{
    misura(W,H) {w=Math.min(W-126,680); sx=(W-w)/2+15; base=H-110},
    prese:{
      polare:{asse:'x',valore:()=>t,metti:x=>t=limita(x,170),passo:1,scala:()=>w/160,dove:()=>[sx+w*(t-10)/160,base]},
      arco:{asse:'x',valore:()=>d,metti:x=>d=limita(x,140),passo:1,scala:()=>w/130,dove:()=>[sx+w*(d-10)/130,base+64]}
    },
    numeri:{ns:()=>zona(t,d).r,na:()=>zona(t,d).area},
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
      const X=W/2, Y=(base-7)/2, R=Math.min(Y-33,W*.37), {r,z}=zona(t,d);
      const P=(a,b)=>[X+R*Math.sin(a*rad)*Math.sin(b*rad),Y-R*Math.cos(a*rad)];
      const ombra=c.createRadialGradient(X-R*.24,Y-R*.23,0,X,Y,R);
      ombra.addColorStop(0,'rgba(118,208,239,.23)'); ombra.addColorStop(1,'rgba(68,134,168,.04)');
      c.beginPath(); c.arc(X,Y,R,0,Math.PI*2); c.fillStyle=ombra; c.fill(); c.strokeStyle=voce; c.stroke();
      for(let j=20;j<180;j+=20) linea(...P(j,-90),...P(j,90),tratto);
      for(let j=-60;j<=60;j+=30){
        c.beginPath();
        for(let i=0;i<=180;i++) c.lineTo(...P(i,j));
        c.strokeStyle=tratto; c.stroke();
      }
      linea(X,Y-R-10,X,Y+R,voce); testo('z',X,Y-R-21);
      c.beginPath();
      for(let j=0;j<=60;j++) c.lineTo(...P(t-10,-d/2+j*d/60));
      for(let i=-10;i<=10;i++) c.lineTo(...P(t+i,d/2));
      for(let j=0;j<=60;j++) c.lineTo(...P(t+10,d/2-j*d/60));
      for(let i=10;i>=-10;i--) c.lineTo(...P(t+i,-d/2));
      c.closePath(); c.fillStyle='rgba(255,154,96,.56)'; c.fill();
      c.strokeStyle='#ffcb9c'; c.lineWidth=2; c.stroke();
      const B=Y-R*z;
      linea(X,Y,X+R*r,B,bianco,1.6); linea(X,B,X+R*r,B,'#8eeaff',3.4);
      punto(X+R*r,B,'#8eeaff',3);
      c.beginPath(); c.arc(X,Y,R*.25,-Math.PI/2,t*rad-Math.PI/2);
      c.strokeStyle=bianco; c.lineWidth=1.5; c.stroke();
      for(const [y,m,a,s] of [[base,170,t,'θ'],[base+64,140,d,'Δφ']]){
        testo(s,sx-42,y); linea(sx,y,sx+w,y,tratto,2);
        testo('10°',sx,y+23,voce); testo(m+'°',sx+w,y+23,voce); testo(a+'°',sx+w/2,y+23);
      }
      c.restore();
    }
  });
  window.prove={zona,stato:()=>({t,d})};
})();
