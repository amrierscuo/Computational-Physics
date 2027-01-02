// Doppietto dell’esempio. Il cursore cambia il termine fuori diagonale.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const livello=(x,g)=>Math.hypot(x,g);
  let sx,w,base,g=.47;
  const scegli=([x])=>g=Math.round(Math.max(-1,Math.min(1,x))*100)/100;
  figura('doppietto',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      mix:{asse:"x",valore:()=>g,metti:x=>scegli([x]),passo:0.01,scala:()=>w/2,dove:()=>[sx+w*(g-(-1))/2,base]}
    },
    numeri:{ng:()=>figura.due(g), nm:()=>figura.due(2*Math.abs(g))},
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
      const m=sx+w/2,y=(base-42)/2,k=(y-19)/Math.sqrt(5);
      linea(sx,y,sx+w,y,tratto); linea(m,9,m,2*y-9,tratto);
      testo('x',sx+w+16,y);
      for(const s of [-1,1]){
        c.beginPath();
        for(let i=0;i<=400;i++)c.lineTo(sx+w*i/400,y-s*k*livello(i/100-2,g));
        c.strokeStyle=blu; c.lineWidth=2.7; c.stroke();
        testo(s>0?'w₊':'w₋',sx-27,y-s*k*livello(2,g),blu);
      }
      linea(m,y-k*Math.abs(g),m,y+k*Math.abs(g),rosa,3);
      for(const s of [-1,1]){
        c.beginPath(); c.arc(m,y+s*k*Math.abs(g),4,0,Math.PI*2); c.fillStyle=rosa; c.fill();
        testo(s*2,m+s*w/2,y+15,voce);
      }
      scala('g',base,['−1','−½',0,'½',1]);
      c.restore();
    }
  });
  window.prove={livello,stato:()=>({g})};
})();
