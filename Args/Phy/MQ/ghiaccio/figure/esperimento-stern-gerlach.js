// Argento. Deviazione nel magnete e deriva libera, in millimetri.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function z(x,G) {
    const a=9.27401e-24*G/1.79e-25;
    const t=Math.min(x,100)/500000;
    return 1000*a*t*(x/500000-t/2);
  }
  let sx,w,base,G=1000;
  const scegli=([x])=>G=10*Math.round(Math.max(0,Math.min(1000,x))/10);
  figura('argento',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      gradiente:{asse:"x",valore:()=>G,metti:x=>scegli([x]),passo:10,scala:()=>w/1000,dove:()=>[sx+w*(G-(0))/1000,base]}
    },
    numeri:{ng:()=>String(G), ns:()=>figura.due(2*z(600,G))},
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
      const l=sx-20,L=w+38,y=(base-30)/2,h=(y-32)/12;
      c.fillStyle='rgba(145,234,255,.14)'; c.fillRect(l,27,L/6,24*h+10);
      testo('L',l+L/12,13); testo('D',l+7*L/12,13);
      for(const j of [10,0,-10]){
        linea(l,y-j*h,l+L,y-j*h,tratto);
        testo(String(j).replace('-','−'),l-23,y-j*h,voce);
      }
      linea(l+L/6,27,l+L/6,y+12*h,tratto);
      linea(l+L,27,l+L,y+12*h,bianco,2);
      testo('z / mm',l-27,y-5*h);
      for(const a of [-1,1]){
        const col=G===0?bianco:a>0?blu:rosa;
        c.beginPath();
        for(let i=0;i<=600;i++) c.lineTo(l+L*i/600,y-a*h*z(i,G));
        c.lineWidth=2.8; c.strokeStyle=col; c.stroke();
        c.beginPath(); c.arc(l+L,y-a*h*z(600,G),5,0,Math.PI*2); c.fillStyle=col; c.fill();
      }
      for(const [v,x] of [['0',l],['100',l+L/6],['x / mm',l+L*.55],['600',l+L]])testo(v,x,y+12*h+18,voce);
      scala('T / m',base,[0,250,500,750,1000]);
      c.restore();
    }
  });
  window.prove={z,stato:()=>({G})};
})();
