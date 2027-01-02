// I due ket prodotto scambiati hanno prodotto scalare reale |s|².
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function vettori(s) {
    return {piu:Math.sqrt(2*(1+s*s)),meno:Math.sqrt(2*(1-s*s))};
  }
  let sx,w,base,s=.55;
  const scegli=([x])=>s=Math.round(Math.min(1,Math.max(0,x))*100)/100;
  figura('scambio',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      overlap:{asse:"x",valore:()=>s,metti:x=>scegli([x]),passo:0.01,scala:()=>w/1,dove:()=>[sx+w*(s-(0))/1,base]}
    },
    numeri:{ns:()=>figura.due(s), np:()=>vettori(s).piu**2, nm:()=>vettori(s).meno**2},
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
      const {piu,meno}=vettori(s),h=Math.min((base-62)/Math.SQRT2,W/2-40);
      const x=W/2,y=(base-22)/2,a=piu*h/2,b=meno*h/2;
      for(const k of [-1,1]){
        linea(x-a,y,x,y+k*b,bianco,2);
        linea(x,y+k*b,x+a,y,tratto,2);
      }
      linea(x-a,y,x+a,y,blu,3); testo('+',x+a+20,y,blu);
      linea(x,y+b,x,y-b,rosa,3); testo('−',x,y-b-17,rosa);
      for(const [X,Y,col] of [[x-a,y,blu],[x+a,y,blu],[x,y-b,rosa],[x,y+b,rosa]]){
        c.beginPath(); c.arc(X,Y,4,0,Math.PI*2); c.fillStyle=col; c.fill();
      }
      scala('|s|',base,[0,'¼','½','¾',1]);
      c.restore();
    }
  });
  window.prove={vettori,stato:()=>({s})};
})();
