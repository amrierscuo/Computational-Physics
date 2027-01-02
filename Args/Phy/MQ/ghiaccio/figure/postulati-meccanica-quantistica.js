// Test di coerenza nel sottospazio degenere dell’esempio dopo l’esito a.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const prob=u=>(1+Math.sin(Math.PI*u))/2;
  let sx,w,base,u=.5;
  const scegli=([x])=>u=Math.round(Math.max(0,Math.min(2,x))*100)/100;
  figura('coerenza',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      fase:{asse:"x",valore:()=>u,metti:x=>scegli([x]),passo:0.01,scala:()=>w/2,dove:()=>[sx+w*(u-(0))/2,base]}
    },
    numeri:{nf:()=>figura.due(u), np:()=>prob(u)},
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
      const h=base-66,y=base-37,X=sx+u*w/2,Y=y-h*prob(u);
      for(const [v,t] of [[0,'0'],[.5,'½'],[1,'1']]){
        linea(sx,y-v*h,sx+w,y-v*h,v===.5?rosa:tratto,v===.5?2.4:1.2);
        testo(t,sx-22,y-v*h,voce);
      }
      for(let j=0;j<=4;j++)linea(sx+w*j/4,29,sx+w*j/4,y,tratto);
      c.beginPath();
      for(let j=0;j<=600;j++)c.lineTo(sx+w*j/600,y-h*prob(j/300));
      c.strokeStyle=blu; c.lineWidth=3; c.stroke();
      linea(X,19,X,y+14,voce);
      for(const [v,col] of [[y-h/2,rosa],[Y,blu]]){
        c.beginPath(); c.arc(X,v,6,0,Math.PI*2); c.fillStyle=col; c.fill();
      }
      scala('φ / π',base,[0,'½',1,'3/2',2]);
      c.restore();
    }
  });
  window.prove={prob,stato:()=>({u})};
})();
