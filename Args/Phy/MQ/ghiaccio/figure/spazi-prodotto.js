// Dallo stato prodotto all’esempio di tre ampiezze. Spettro della ridotta.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function pesi(a){
    const det=a/(2+a*a),r=Math.sqrt(1-4*det*det);
    return {det,piu:(1+r)/2,meno:(1-r)/2,pur:1-2*det*det};
  }
  let sx,w,base,a=1;
  const scegli=([x])=>a=Math.round(Math.max(-2,Math.min(2,x))*100)/100;
  figura('schmidt',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      ampiezza:{asse:"x",valore:()=>a,metti:x=>scegli([x]),passo:0.01,scala:()=>w/4,dove:()=>[sx+w*(a-(-2))/4,base]}
    },
    numeri:{na:()=>figura.due(a), nd:()=>pesi(a).det, np:()=>pesi(a).pur},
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
      const y=base-49,h=y-27,X=sx+w*(a+2)/4;
      for(const t of [0,.5,1]){
        linea(sx,y-h*t,sx+w,y-h*t,tratto); testo(t===.5?'½':t,sx-20,y-h*t,voce);
      }
      linea(X,y+8,X,15,voce);
      for(const [k,col,s] of [['piu',blu,'λ₊'],['meno',rosa,'λ₋']]){
        c.beginPath();
        for(let i=0;i<=400;i++)c.lineTo(sx+i*w/400,y-h*pesi(i/100-2)[k]);
        c.strokeStyle=col; c.lineWidth=2.8; c.stroke();
        testo(s,sx+w+20,y-h*pesi(2)[k],col);
        c.beginPath(); c.arc(X,y-h*pesi(a)[k],5,0,Math.PI*2); c.fillStyle=col; c.fill();
      }
      scala('a',base,['−2','−1',0,1,2]);
      c.restore();
    }
  });
  window.prove={pesi,stato:()=>({a})};
})();
