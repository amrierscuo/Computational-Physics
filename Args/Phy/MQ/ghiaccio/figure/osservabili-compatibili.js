// Due onde a energia fissata in una scatola periodica lunga una lunghezza d’onda.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function stato(a){
    const u=Math.cos(a*Math.PI/180),v=Math.sin(a*Math.PI/180);
    function onda(z){
      const re=(u+v)*Math.cos(z),im=(u-v)*Math.sin(z);
      return {re,im,rho:re*re+im*im};
    }
    return {p:u*u-v*v,parita:2*u*v,onda};
  }
  let sx,w,base,a=20;
  const scegli=([x])=>a=Math.round(Math.max(-45,Math.min(90,x)));
  figura('comuni',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      angolo:{asse:"x",valore:()=>a,metti:x=>scegli([x]),passo:1,scala:()=>w/135,dove:()=>[sx+w*(a-(-45))/135,base]}
    },
    numeri:{na:()=>a+'°', np:()=>figura.due(stato(a).p), nr:()=>figura.due(stato(a).parita)},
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
      const q=stato(a),h=(base-74)/4,y=20+2*h;
      for(const n of [-2,-1,0,1,2]){
        linea(sx,y-n*h,sx+w,y-n*h,n?tratto:voce); testo(String(n).replace('-','−'),sx-22,y-n*h,voce);
      }
      linea(sx+w/2,20,sx+w/2,y+2*h,tratto);
      for(const [i,t] of ['−π','−π/2','0','π/2','π'].entries())testo(t,sx+w*i/4,y+2*h+17,voce);
      testo('kx',sx-39,y+2*h+17);
      for(const [k,col] of [['rho',rosa],['re',blu]]){
        c.beginPath();
        for(let i=0;i<=720;i++)c.lineTo(sx+i*w/720,y-h*q.onda(Math.PI*(i/360-1))[k]);
        c.strokeStyle=col; c.lineWidth=2.7; c.stroke();
      }
      scala('θ',base,['−45°','0°','45°','90°']);
      c.restore();
    }
  });
  window.prove={stato};
})();
