// Ellisse di covarianza della gaussiana con fase quadratica. C ha determinante uno nelle coordinate X, P.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function punto(g,t){
    const X=Math.cos(t);
    return [X,Math.sin(t)+g*X];
  }
  let sx,w,base,g=1;
  const scegli=([x])=>g=Math.round(Math.max(-2,Math.min(2,x))*100)/100;
  figura('ellisse',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      chirp:{asse:"x",valore:()=>g,metti:x=>scegli([x]),passo:0.01,scala:()=>w/4,dove:()=>[sx+w*(g-(-2))/4,base]}
    },
    numeri:{ng:()=>figura.due(g), nr:()=>figura.due(Math.hypot(1,g))},
    disegna(c,W,H) {
      c.save();
      const linea=(x,y,X,Y,col=voce,sp=1.2)=>{
        c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.strokeStyle=col; c.lineWidth=sp; c.stroke();
      };
      const testo=(s,x,y,col=bianco)=>{
        c.fillStyle=col; c.font='19px Ghiaccio, sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(s,x,y);
      };
      function scala(nome,y,tacche) {
        testo(nome,sx-45,y); linea(sx,y,sx+w,y);
        tacche.forEach((v,i)=>{
          const x=sx+w*i/(tacche.length-1);
          linea(x,y-4,x,y+4); testo(v,x,y+23,voce);
        });
      }
      const X=W/2,Y=(base-22)/2,h=(Y-23)/Math.sqrt(5),altezza=h*Math.hypot(1,g);
      linea(X,9,X,Y*2-8,voce); linea(X-1.85*h,Y,X+1.85*h,Y,voce);
      testo('P',X+18,12); testo('X',X+1.85*h+14,Y);
      for(const j of [-2,-1,1,2]){
        linea(X-1.4*h,Y-j*h,X+1.4*h,Y-j*h,tratto);
        testo(String(j).replace('-','−'),X-1.68*h,Y-j*h,voce);
      }
      c.strokeStyle=rosa; c.lineWidth=2; c.strokeRect(X-h,Y-altezza,2*h,2*altezza);
      c.beginPath();
      for(let i=0;i<=480;i++){
        const [x,p]=punto(g,i*Math.PI/240);
        c.lineTo(X+x*h,Y-p*h);
      }
      c.fillStyle='rgba(145,234,255,.13)'; c.fill();
      c.strokeStyle=blu; c.lineWidth=2.8; c.stroke();
      for(const k of [-1,1])testo(k<0?'−1':'1',X+k*h,Y*2-7,voce);
      scala('γ',base,['−2','−1',0,1,2]);
      c.restore();
    }
  });
  window.prove={punto,stato:()=>({g})};
})();
