// Coordinata u = k₁ x. Il rapporto delle correnti include la velocità relativa.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function gradino(k) {
    const r=(1-k)/(1+k),t=2/(1+k),R=r*r,T=k*t*t;
    return {r,t,R,T,rho:u=>u<0?1+R+2*r*Math.cos(2*u):t*t};
  }
  let k=2/3,sx,w,base;
  const scegli=([x])=>k=Math.max(.1,Math.min(2,x));
  figura('flussi',{
    scegli,
    misura(W,H) {w=Math.min(W-123,720);sx=(W-w)/2+16;base=H-47},
    prese:{rapporto:{asse:'x',valore:()=>k,metti:x=>scegli([Math.round(100*x)/100]),passo:.01,scala:()=>w/1.9,dove:()=>[sx+w*(k-.1)/1.9,base]}},
    numeri:{nr:()=>gradino(k).R,nt:()=>gradino(k).T,na:()=>gradino(k).t**2},
    disegna(c) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };

      const {T,rho}=gradino(k),y=base-59,h=(y-19)/3.45,Y=v=>y-h*v,X=sx+.6*w;
      c.fillStyle='rgba(155,205,255,.07)';c.fillRect(X,19,.4*w,y-19);
      linea(X,19,X,y); linea(sx,y,sx+w,y);
      for(let j=0;j<=3;j++) {
        testo(j,sx-28,Y(j),voce); if(j)linea(sx,Y(j),sx+w,Y(j),tratto);
      }
      testo('−3π',sx,y+20,voce); testo('0',X,y+20); testo('2π',sx+w,y+20,voce); testo('k₁x',sx+w*.3,y+20);
      c.beginPath();
      for(let i=0;i<=1000;i++)c.lineTo(sx+w*i/1000,Y(rho(Math.PI*(i/200-3))));
      c.strokeStyle='#ffb7c8'; c.lineWidth=2.7;c.stroke();
      const col='#93e7ff';
      c.setLineDash([9,4]);linea(sx,Y(T),sx+w,Y(T),col,2.4);c.setLineDash([]);
      for(let i of [.125,.46,.85]) {
        const x=sx+w*i; linea(x-8,Y(T)-5,x,Y(T),col,2.4);linea(x-8,Y(T)+5,x,Y(T),col,2.4);
      }
      testo('k₂/k₁',sx-45,base);linea(sx,base,sx+w,base,voce);
      testo(figura.due(.1),sx,base+23,voce);testo('2',sx+w,base+23,voce);
      testo(k===2/3?'2 / 3':figura.due(k),sx+w/2,base+23);
      c.restore();
    }
  });
  window.prove={gradino,stato:()=>({k})};
})();
