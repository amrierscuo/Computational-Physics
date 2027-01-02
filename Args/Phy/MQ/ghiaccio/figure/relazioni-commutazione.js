// Prodotto esatto delle quattro rotazioni attive del passo 2, con angoli uguali.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function giro(t){
    const c=Math.cos(t),s=Math.sin(t);
    const x=([a,b,d],v)=>[a,c*b-v*s*d,v*s*b+c*d];
    const y=([a,b,d],v)=>[c*a+v*s*d,b,-v*s*a+c*d];
    return x(y(x(y([1,0,0],-1),-1),1),1);
  }
  let sx,w,base,u=.8;
  const scegli=([x])=>u=Math.round(Math.max(0,Math.min(1,x))*100)/100;
  figura('rettangolo',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      angolo:{asse:"x",valore:()=>u,metti:x=>scegli([x]),passo:0.01,scala:()=>w/1,dove:()=>[sx+w*(u-(0))/1,base]}
    },
    numeri:{nt:()=>figura.due(u), ny:()=>giro(u)[1], ns:()=>u*u},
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
      const y=base-36,h=y-27,X=sx+u*w;
      for(const [v,t] of [[0,'0'],[.5,'½'],[1,'1']]){
        linea(sx,y-v*h,sx+w,y-v*h,tratto);
        testo(t,sx-20,y-v*h,voce);
      }
      linea(X,20,X,y+15,voce);
      for(const [f,col] of [[x=>x*x,rosa],[x=>giro(x)[1],blu]]){
        c.beginPath();
        for(let i=0;i<=480;i++)c.lineTo(sx+i*w/480,y-h*f(i/480));
        c.strokeStyle=col; c.lineWidth=2.8; c.stroke();
        c.beginPath(); c.arc(X,y-h*f(u),5,0,Math.PI*2); c.fillStyle=col; c.fill();
      }
      testo('y',sx-46,y-h*.5);
      scala('θ',base,[0,'¼','½','¾',1]);
      c.restore();
    }
  });
  window.prove={giro,stato:()=>({u})};
})();
