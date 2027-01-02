// Pozzo delta. Interferenza a sinistra e densità trasmessa a destra.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function flussi(q){return {R:1/(1+q*q),T:q*q/(1+q*q)};}
  function dens(u,q){
    const {R,T}=flussi(q),t=2*q*u;
    return u<0?1+R+2*R*(q*Math.sin(t)-Math.cos(t)):T;
  }
  let sx,w,base,q=1.5;
  const scegli=([x])=>q=Math.round(Math.max(.5,Math.min(10,x))*20)/20;
  figura('deltaDiff',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      energia:{asse:"x",valore:()=>q,metti:x=>scegli([x]),passo:0.05,scala:()=>w/9.5,dove:()=>[sx+w*(q-(0.5))/9.5,base]}
    },
    numeri:{nq:()=>figura.due(q), nr:()=>flussi(q).R, nt:()=>flussi(q).T},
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
      const y=base-74,h=(y-16)/4,m=sx+w/2;
      for(const t of [0,1,2,3,4]){
        linea(sx,y-t*h,sx+w,y-t*h,tratto); testo(t,sx-17,y-t*h,voce);
      }
      linea(m,13,m,y,rosa,1.8);
      c.beginPath();
      for(let i=0;i<=1200;i++)c.lineTo(sx+i*w/1200,y-h*dens(i/150-4,q));
      c.strokeStyle=blu; c.lineWidth=2.6; c.stroke();
      testo('|ψ|²',m+w/4,32,blu); testo('αx',sx+w+22,y);
      for(const t of [-4,-2,0,2,4])testo(t,m+t*w/8,y+18,voce);
      scala('k/α',base,['½','10']);
      for(const t of [2,4,6,8]){
        const X=sx+w*(t-.5)/9.5;
        linea(X,base-4,X,base+4); testo(t,X,base+23,voce);
      }
      c.restore();
    }
  });
  window.prove={flussi,dens,stato:()=>({q})};
})();
