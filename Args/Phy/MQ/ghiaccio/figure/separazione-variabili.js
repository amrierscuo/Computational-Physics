// La misura sferica e la probabilità racchiusa al variare del raggio.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const dens=x=>4*Math.exp(-2*x), rad=x=>x*x*dens(x);
  const interna=x=>1-Math.exp(-2*x)*(1+2*x+2*x*x);
  let sx,w,base,r=1.5;
  const scegli=([x])=>r=Math.round(Math.max(0,Math.min(6,x))*100)/100;
  figura('semiasse',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      raggio:{asse:"x",valore:()=>r,metti:x=>scegli([x]),passo:0.01,scala:()=>w/6,dove:()=>[sx+w*(r-(0))/6,base]}
    },
    numeri:{nr:()=>figura.due(r), np:()=>interna(r)},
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
      const y=base-43,k=(y-16)/4,X=x=>sx+w*x/6;
      linea(sx,11,sx,y,tratto); linea(sx,y,sx+w,y);
      function curva(f,col,b=6){
        c.beginPath();
        for(let i=0;i<=500;i++){ const x=i*b/500; c.lineTo(X(x),y-k*f(x)); }
        if(col){ c.strokeStyle=col; c.lineWidth=2.8; c.stroke(); }
        else { c.lineTo(X(b),y); c.lineTo(sx,y); c.fillStyle='#91eaff65'; c.fill(); }
      }
      curva(rad,null,r); curva(dens,rosa); curva(rad,blu);
      testo('|R|²',sx+40,30,rosa); testo('|u|²',X(1.7),y-k*.54-18,blu);
      linea(X(r),y,X(r),y-k*rad(r),bianco,2);
      c.beginPath(); c.arc(X(r),y-k*rad(r),4,0,Math.PI*2); c.fillStyle=bianco; c.fill();
      scala('r',base,[0,1,2,3,4,5,6]);
      c.restore();
    }
  });
  window.prove={dens,rad,interna,stato:()=>({r})};
})();
