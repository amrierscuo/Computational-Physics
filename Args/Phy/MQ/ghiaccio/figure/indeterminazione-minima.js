// Minimo della norma per la gaussiana libera, con Δx₀ = 1 Å.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const tau=2*9.10938e-31*1e-20/1.054572e-34*1e18;
  function norma(v,u) { return (v-1)**2+u*u; }
  let sx,w,base,u=1;
  const scegli=([x])=>u=Math.round(Math.min(2,Math.max(0,x))*100)/100;
  figura('parabola',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      tempo:{asse:"x",valore:()=>u,metti:x=>scegli([x]),passo:0.01,scala:()=>w/2,dove:()=>[sx+w*(u-(0))/2,base]}
    },
    numeri:{nt:()=>figura.due(u*tau), nr:()=>figura.due(Math.hypot(1,u))},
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
      const z=base-60,h=(z-36)/6,X=sx+w/2;
      for(const j of [0,2,4,6]){
        linea(sx,z-j*h,sx+w,z-j*h,j?tratto:voce); testo(j,sx-20,z-j*h,voce);
      }
      testo('I / Δx₀²',sx+15,14);
      for(const v of [0,1,2]){
        const x=sx+w*(v+.4)/2.8;
        linea(x,36,x,z,tratto); testo(v,x,z+19,voce);
      }
      testo('λ / λ₀',sx+w+10,z+19);
      linea(X,z,X,z-h*u*u,bianco,2);
      for(const [v,col] of [[0,rosa],[u,blu]]){
        c.beginPath();
        for(let i=0;i<=560;i++)c.lineTo(sx+i*w/560,z-h*norma(i/200-.4,v));
        c.strokeStyle=col; c.lineWidth=2.7; c.stroke();
        c.beginPath(); c.arc(X,z-h*v*v,4,0,Math.PI*2); c.fillStyle=col; c.fill();
      }
      scala('t / τ',base,[0,'½',1,'3/2',2]);
      c.restore();
    }
  });
  window.prove={norma,tau,stato:()=>({u})};
})();
