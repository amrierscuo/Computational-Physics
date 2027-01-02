// Singoletto condizionato all’esito positivo del primo spin lungo z.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function esiti(a){
    const C=-Math.cos(a*Math.PI/180);
    return {C,piu:(1+C)/2,meno:(1-C)/2};
  }
  let sx,w,base,a=65;
  const scegli=([x])=>a=Math.round(Math.max(0,Math.min(180,x)));
  figura('assiSpin',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      asse:{asse:"x",valore:()=>a,metti:x=>scegli([x]),passo:1,scala:()=>w/180,dove:()=>[sx+w*(a-(0))/180,base]}
    },
    numeri:{nt:()=>a+'°', nc:()=>esiti(a).C},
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
      const X=sx-11,Y=(base-38)/2,R=Math.min(w*.265,Y-22),{piu,meno}=esiti(a);
      function asse(t,col){
        const u=Math.sin(t),v=-Math.cos(t),x=X+R*u,y=Y+R*v;
        linea(X,Y,x,y,col,3);
        for(const s of [-1,1])linea(x,y,x-11*u+s*5*v,y-11*v-s*5*u,col,2.4);
      }
      c.beginPath(); c.arc(X,Y,R,-Math.PI/2,Math.PI/2); c.strokeStyle=tratto; c.stroke();
      asse(0,rosa); asse(a*Math.PI/180,blu);
      testo('a',X-17,Y-R,rosa); testo('b',X+(R+16)*Math.sin(a*Math.PI/180),Y-(R+16)*Math.cos(a*Math.PI/180),blu);
      for(const [v,s,col,j] of [[piu,'+',blu,-1],[meno,'−',rosa,1]]){
        const x=sx+w*.48,y=Y+j*36,h=w*.53;
        testo(s,x-17,y,col); linea(x,y,x+h,y,tratto,8); linea(x,y,x+h*v,y,col,8);
        testo((v*100).toFixed(1)+'%',x+h/2,y-22);
      }
      scala('θ',base,['0°','45°','90°','135°','180°']);
      c.restore();
    }
  });
  window.prove={esiti,stato:()=>({a})};
})();
