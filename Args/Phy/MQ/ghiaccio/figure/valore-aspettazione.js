// Buca infinita. Densità istantanea e posizione media per i primi due modi.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function dens(x,u){
    const a=Math.sin(Math.PI*x),b=Math.sin(2*Math.PI*x);
    return a*a+b*b+2*a*b*Math.cos(2*Math.PI*u);
  }
  const media=u=>.5-16*Math.cos(2*Math.PI*u)/(9*Math.PI**2);
  let sx,w,base,u=.12;
  const scegli=([x])=>u=Math.round(Math.max(0,Math.min(1,x))*100)/100;
  figura('baricentroBuca',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      tempo:{asse:"x",valore:()=>u,metti:x=>scegli([x]),passo:0.01,scala:()=>w/1,dove:()=>[sx+w*(u-(0))/1,base]}
    },
    numeri:{nt:()=>figura.due(u), nx:()=>media(u), ne:()=>'2.5'},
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
      const y=base-76,h=(y-19)/3.18,X=sx+w*media(u);
      for(let t=0;t<=3;t++){
        linea(sx,y-t*h,sx+w,y-t*h,tratto); testo(t,sx-17,y-t*h,voce);
      }
      for(const t of [0,1])linea(sx+t*w,y,sx+t*w,10,voce);
      c.beginPath();
      for(let i=0;i<=600;i++)c.lineTo(sx+i*w/600,y-h*dens(i/600,u));
      c.strokeStyle=blu; c.lineWidth=2.7; c.stroke();
      c.fillStyle='#91eaff28'; c.fill();
      linea(X,9,X,y,rosa,2.4);
      c.beginPath(); c.arc(X,y,5,0,Math.PI*2); c.fillStyle=rosa; c.fill();
      testo('0',sx,y+20); testo('x / a',sx+w/2,y+20); testo('1',sx+w,y+20);
      scala('t / T',base,[0,'¼','½','¾',1]);
      c.restore();
    }
  });
  window.prove={dens,media,stato:()=>({u})};
})();
