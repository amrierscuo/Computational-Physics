// Tangente all’energia del fondamentale usando la costante elastica come parametro.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const energia=k=>Math.sqrt(k)/2,pendenza=k=>.25/Math.sqrt(k);
  let sx,w,base,k=1;
  const scegli=([x])=>k=Math.round(Math.max(.25,Math.min(4,x))*100)/100;
  figura('tangenteHF',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      molla:{asse:"x",valore:()=>k,metti:x=>scegli([x]),passo:0.01,scala:()=>w/3.75,dove:()=>[sx+w*(k-(0.25))/3.75,base]}
    },
    numeri:{nk:()=>figura.due(k), ns:()=>pendenza(k), nx:()=>2*pendenza(k)},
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
      const y=base-50,h=(y-17)/1.13,X=t=>sx+(t-.25)*w/3.75;
      for(const t of [0,.5,1]){
        linea(sx,y-t*h,sx+w,y-t*h,tratto); testo(t===.5?'½':t,sx-20,y-t*h,voce);
      }
      testo('E₀',sx+18,20,blu);
      c.beginPath();
      for(let i=0;i<=500;i++)c.lineTo(sx+i*w/500,y-h*energia(.25+3.75*i/500));
      c.strokeStyle=blu; c.lineWidth=3; c.stroke();
      const a=Math.max(.25,k-1.6),b=Math.min(4,k+1.6,k+(1.1-energia(k))/pendenza(k));
      const Y=t=>y-h*(energia(k)+(t-k)*pendenza(k));
      linea(X(k),y,X(k),Y(k),voce); linea(X(a),Y(a),X(b),Y(b),rosa,2);
      c.beginPath(); c.arc(X(k),Y(k),5,0,Math.PI*2); c.fillStyle=rosa; c.fill();
      scala('k',base,['¼',4]);
      for(const t of [1,2,3]){linea(X(t),base-4,X(t),base+4); testo(t,X(t),base+23,voce);}
      c.restore();
    }
  });
  window.prove={energia,pendenza,stato:()=>({k})};
})();
