// Due preparazioni con le stesse popolazioni. Rotazione reale della base di misura.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function prob(a,b){
    const rad=Math.PI/180;
    return (1+Math.sin(2*b*rad)*Math.cos(a*rad))/2;
  }
  let sx,w,base,a=60,b=45;
  function scegli([v,t]){
    a=Math.round(Math.max(0,Math.min(360,v)));
    b=Math.round(Math.max(0,Math.min(45,t)));
  }
  figura('interferenza',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      fase:{asse:"x",valore:()=>a,metti:x=>scegli([x,b]),passo:1,scala:()=>w/360,dove:()=>[sx+w*(a-(0))/360,base-62]},
      base:{asse:"x",valore:()=>b,metti:x=>scegli([a,x]),passo:1,scala:()=>w/45,dove:()=>[sx+w*(b-(0))/45,base]}
    },
    numeri:{na:()=>a+'°', nb:()=>b+'°', np:()=>prob(a,b)},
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
      const h=(base-118)/2;
      for(const [i,p] of [prob(a,b),.5].entries()){
        const y=20+h*(i+.5);
        testo(i?'I / 2':'|ψ⟩',sx-39,y);
        c.fillStyle=blu; c.fillRect(sx,y-15,p*w,30);
        c.fillStyle=rosa; c.fillRect(sx+w*p,y-15,(1-p)*w,30);
        testo(figura.due(p),sx+w*.25,y-33,blu);
        testo(figura.due(1-p),sx+w*.75,y-33,rosa);
        linea(sx+w/2,y-22,sx+w/2,y+22,'#17101e',2);
      }
      scala('φ',base-62,['0°','90°','180°','270°','360°']);
      scala('θ',base,['0°','15°','30°','45°']);
      c.restore();
    }
  });
  window.prove={prob,stato:()=>({a,b})};
})();
