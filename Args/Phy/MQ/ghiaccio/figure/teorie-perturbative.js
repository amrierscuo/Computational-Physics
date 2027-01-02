// Blocco a due livelli. Spostamento esatto e approssimazione quadratica.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const esatto=u=>Math.hypot(.5,u)-.5;
  let sx,w,base,u=1.05;
  const scegli=([x])=>u=Math.round(Math.max(0,Math.min(1.5,x))*100)/100;
  figura('ordineDue',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      rapporto:{asse:"x",valore:()=>u,metti:x=>scegli([x]),passo:0.01,scala:()=>w/1.5,dove:()=>[sx+w*(u-(0))/1.5,base]}
    },
    numeri:{nu:()=>figura.due(u), nd:()=>esatto(u), ns:()=>u*u},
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
      const y=base-52,h=(y-19)/2.25,X=sx+u*w/1.5;
      for(let t=0;t<=2;t+=.5){
        linea(sx,y-t*h,sx+w,y-t*h,tratto); testo(t,sx-23,y-t*h,voce);
      }
      linea(X,y-u*u*h,X,y-esatto(u)*h,bianco,2.2);
      for(const [f,col] of [[t=>t*t,rosa],[esatto,blu]]){
        c.beginPath();
        for(let i=0;i<=450;i++)c.lineTo(sx+i*w/450,y-h*f(i/300));
        c.strokeStyle=col; c.lineWidth=2.7; c.stroke();
        c.beginPath(); c.arc(X,y-h*f(u),5,0,Math.PI*2); c.fillStyle=col; c.fill();
      }
      scala('u',base,[0,'½',1,'1½']);
      c.restore();
    }
  });
  window.prove={esatto,stato:()=>({u})};
})();
