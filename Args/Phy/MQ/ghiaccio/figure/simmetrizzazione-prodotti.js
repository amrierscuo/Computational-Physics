// Media pesata dei due ordini per la funzione reale dell’esempio.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const media=a=>(a-(1-a))/2;
  let sx,w,base,a=.76;
  const scegli=([x])=>a=Math.round(Math.max(0,Math.min(1,x))*100)/100;
  figura('semisomma',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      peso:{asse:"x",valore:()=>a,metti:x=>scegli([x]),passo:0.01,scala:()=>w/1,dove:()=>[sx+w*(a-(0))/1,base]}
    },
    numeri:{na:()=>figura.due(a), ni:()=>figura.due(media(a))},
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
      const y=(base-38)/2,h=y-27,m=sx+w/2;
      linea(sx,y,sx+w,y); linea(m,y-h,m,y+h,tratto);
      for(const s of [-1,1]){
        const X=m+s*w/2,Y=y-s*h;
        linea(sx,Y,sx+w,Y,tratto); testo(s>0?'+½':'−½',sx-32,Y,voce);
        testo(s>0?'xp':'px',X-s*37,Y-s*9,s>0?blu:rosa);
        linea(m,y,X,Y,s>0?blu:rosa,2.7);
      }
      testo('0',sx-32,y,voce); testo('A',m-13,y-17);
      const X=sx+a*w,Y=y-2*h*media(a);
      c.setLineDash([4,5]); linea(X,Y,X,base-17); c.setLineDash([]);
      c.beginPath(); c.arc(X,Y,6,0,Math.PI*2); c.fillStyle=bianco; c.fill();
      scala('a',base,[0,'¼','½','¾',1]);
      c.restore();
    }
  });
  window.prove={media,stato:()=>({a})};
})();
