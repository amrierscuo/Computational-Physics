// Chiusura della fase su una circonferenza di riferimento lunga quattro lunghezze d’onda a 54 V.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function onda(V){
    const lambda=1e9*6.62607015e-34/Math.sqrt(2*9.10938e-31*1.602176634e-19*V);
    const giri=4*Math.sqrt(V/54);
    return {lambda,giri,fase:t=>t*giri};
  }
  let sx,w,base,V=64;
  const scegli=([x])=>V=Math.round(Math.max(13.5,Math.min(216,x))*2)/2;
  figura('giro',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      tensione:{asse:"x",valore:()=>V,metti:x=>scegli([x]),passo:0.5,scala:()=>w/202.5,dove:()=>[sx+w*(V-(13.5))/202.5,base]}
    },
    numeri:{nv:()=>figura.due(V), nl:()=>onda(V).lambda, ng:()=>onda(V).giri},
    disegna(c,W,H) {
      if (!(W>130 && H>103)) return;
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
      const q=onda(V),X=W/2,Y=(base-24)/2,R=Math.min(Y-16,X-16)/1.24;
      c.beginPath(); c.arc(X,Y,R,0,Math.PI*2); c.strokeStyle=voce; c.lineWidth=1.2; c.stroke();
      linea(X,Y-.68*R,X,Y-1.28*R,bianco);
      for(const [f,col] of [[Math.cos,blu],[Math.sin,rosa]]){
        c.beginPath();
        for(let i=0;i<=1200;i++){
          const t=i*Math.PI/600,r=R*(1+.24*f(q.fase(t)));
          c.lineTo(X+r*Math.sin(t),Y-r*Math.cos(t));
        }
        c.strokeStyle=col; c.lineWidth=2.7; c.stroke();
        for(const t of [0,2*Math.PI]){
          c.beginPath(); c.arc(X,Y-R*(1+.24*f(q.fase(t))),4,0,2*Math.PI);
          c.fillStyle=col; c.fill();
        }
      }
      testo(figura.due(q.giri)+' λ',X,Y);
      scala('V',base,['13½','216']);
      for(const j of [54,121.5]){
        const x=sx+w*(j-13.5)/202.5;
        linea(x,base-4,x,base+4); testo(j===54?'54':'121½',x,base+23,voce);
      }
      c.restore();
    }
  });
  window.prove={onda,stato:()=>({V})};
})();
