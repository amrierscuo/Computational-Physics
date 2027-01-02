// Traslazione attiva e primo ordine di Taylor per la gaussiana a impulso medio nullo.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function profili(x,a){
    const g=Math.exp(-x*x/4);
    return [g,g*(1+a*x/2),Math.exp(-((x-a)**2)/4)];
  }
  let sx,w,base,a=1.5;
  const scegli=([x])=>a=Math.round(Math.max(-3,Math.min(3,x))*20)/20;
  figura('trasla',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      sposta:{asse:"x",valore:()=>a,metti:x=>scegli([x]),passo:0.05,scala:()=>w/6,dove:()=>[sx+w*(a-(-3))/6,base]}
    },
    numeri:{na:()=>figura.due(a)},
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
      const h=(base-74)/3,y=18+2.1*h;
      for(const j of [0,1,2]){
        linea(sx,y-j*h,sx+w,y-j*h,j?tratto:voce); testo(j,sx-22,y-j*h,voce);
      }
      for(const j of [-6,-3,0,3,6]){
        const X=sx+w*(.5+j/12);
        linea(X,15,X,base-57,tratto); testo(String(j).replace('-','−'),X,base-40,voce);
      }
      testo('x / σ',sx-42,base-40);
      for(const [k,col] of [bianco,rosa,blu].entries()){
        c.beginPath(); c.setLineDash(k===0?[5,4]:[]);
        for(let i=0;i<=720;i++)c.lineTo(sx+w*i/720,y-h*profili(i/60-6,a)[k]);
        c.strokeStyle=col; c.lineWidth=k===2?3:2; c.stroke();
      }
      c.fillStyle=blu; c.beginPath(); c.arc(sx+w*(.5+a/12),y-h,4,0,Math.PI*2); c.fill();
      scala('a / σ',base,['−3','−2','−1',0,1,2,3]);
      c.restore();
    }
  });
  window.prove={profili,stato:()=>({a})};
})();
