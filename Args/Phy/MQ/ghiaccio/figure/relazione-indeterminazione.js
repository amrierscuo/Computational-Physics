// Spin puro nel piano x = y. Parte reale e immaginaria del prodotto interno centrato.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function spin(a){
    const u=a*Math.PI/180,R=a===90?0:Math.cos(u),C=Math.sin(u)**2/2;
    return {R,C,SR:Math.hypot(C,R)};
  }
  let sx,w,base,a=55;
  const scegli=([x])=>a=Math.round(Math.max(0,Math.min(90,x)));
  figura('limiti',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      angolo:{asse:"x",valore:()=>a,metti:x=>scegli([x]),passo:1,scala:()=>w/90,dove:()=>[sx+w*(a-(0))/90,base]}
    },
    numeri:{na:()=>a+'°', nr:()=>spin(a).R, ns:()=>spin(a).SR},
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
      const q=spin(a),L=Math.min(base-97,W-112),X=W/2+L*.25,Y=base-59;
      const x=X-L*q.C,y=Y-L*q.R;
      for(const [v,t] of [[0,'0'],[.5,'½'],[1,'1']]){
        linea(X-L*.5,Y-L*v,X,Y-L*v,tratto);
        testo(t,X+22,Y-L*v,voce);
      }
      linea(X,Y-L,X,Y,voce);linea(X-L*.5,Y-L,X-L*.5,Y,tratto);
      testo('Im z',X,Y-L-22); testo('Re z',X-L*.5-32,Y);
      testo('−½',X-L*.5,Y+21,voce); testo('0',X,Y+21,voce);
      c.beginPath();
      for(let j=0;j<=90;j++){
        const p=spin(j);
        c.lineTo(X-L*p.C,Y-L*p.R);
      }
      c.strokeStyle=voce; c.lineWidth=1.5; c.setLineDash([4,5]); c.stroke(); c.setLineDash([]);
      linea(X,Y,x,Y,blu,6); linea(x,Y,x,y,rosa,6);
      linea(X,Y,x,y,bianco,2);
      c.beginPath(); c.arc(x,y,5,0,Math.PI*2); c.fillStyle=bianco; c.fill();
      scala('θ',base,['0°','30°','60°','90°']);
      c.restore();
    }
  });
  window.prove={spin,stato:()=>({a})};
})();
