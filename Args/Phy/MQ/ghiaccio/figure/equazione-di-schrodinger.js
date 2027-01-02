// Onda di de Broglie a energia cinetica E in eV. x in nm e t in periodi.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function onda(E) {
    const h=6.62607015e-34,e=1.602176634e-19,m=9.10938e-31;
    const lambda=1e9*h/Math.sqrt(2*m*e*E),T=1e15*h/(e*E);
    return {lambda,T,angolo:(x,t)=>2*Math.PI*(x/lambda-t)};
  }
  let E=1,t=.12,sx,w,base;
  function scegli([a,b]) {E=Math.round(Math.max(1,Math.min(100,a)));t=Math.round(100*Math.max(0,Math.min(1,b)))/100}
  figura('piana',{
    scegli,
    misura(W,H) {w=Math.min(W-148,704);sx=(W-w)/2+25;base=H-110},
    prese:{
      energia:{asse:'x',valore:()=>E,metti:x=>scegli([x,t]),passo:1,scala:()=>w/99,dove:()=>[sx+w*(E-1)/99,base]},
      tempo:{asse:'x',valore:()=>t,metti:x=>scegli([E,x]),passo:.01,scala:()=>w,dove:()=>[sx+w*t,base+64]}
    },
    numeri:{nl:()=>onda(E).lambda,nt:()=>onda(E).T},
    disegna(c) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };

      const {lambda,angolo}=onda(E), y=(base-22)/2, h=y-47,dx=w*lambda/1.6;
      linea(sx,17,sx+dx,17,voce,2);linea(sx,11,sx,23);linea(sx+dx,11,sx+dx,23);testo('λ',sx-30,17);
      for(const k of [-1,0,1]){
        linea(sx,y-k*h,sx+w,y-k*h,k===1?bianco:tratto,k===1?2:1);
        testo(k===-1?'−1':k,sx-30,y-k*h);
      }
      for(const [f,col] of [[Math.sin,'#ffb0ca'],[Math.cos,'#95e8ff']]){
        c.beginPath();
        for(let i=0;i<=1200;i++)c.lineTo(sx+w*i/1200,y-h*f(angolo(i/750,t)));
        c.strokeStyle=col;c.lineWidth=2.3;c.stroke();
      }
      testo('0',sx,y+h+21,voce);testo('x / nm',sx+w/2,y+h+21,voce);testo(figura.due(1.6),sx+w,y+h+21,voce);
      for(const [Y,s,m,v] of [[base,'E / eV',100,E],[base+64,'t / T',1,figura.due(t)]]){
        testo(s,sx-55,Y);linea(sx,Y,sx+w,Y,voce);testo(m===1?'0':'1',sx,Y+23,voce);
        testo(m,sx+w,Y+23,voce);testo(v,sx+w/2,Y+23);
      }
      c.restore();
    }
  });
  window.prove={onda,stato:()=>({E,t})};
})();
