// Battimento di due onde libere con k/k₀ = 7/8 e 9/8. x in λ₀, tempo in T₀.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function battimento(x,u){
    const f=2*Math.PI, inv=Math.cos(f*(x-2*u)/8);
    return {inv:Math.abs(inv),re:inv*Math.cos(f*(x-65*u/64))};
  }
  let sx,w,base,u=1.5;
  const scegli=([x])=>u=Math.round(Math.max(0,Math.min(3,x))*100)/100;
  figura('battimento',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      tempo:{asse:"x",valore:()=>u,metti:x=>scegli([x]),passo:0.01,scala:()=>w/3,dove:()=>[sx+w*(u-(0))/3,base]}
    },
    numeri:{nf:()=>figura.due(65*u/64), ng:()=>figura.due(2*u)},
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
      const l=sx-20,L=w+43,X=x=>l+L*(x+3)/12;
      const y=(base-34)/2+18,h=y-66;
      linea(l,y,l+L,y,tratto);
      for(const [v,col,r] of [[65*u/64,blu,18],[2*u,rosa,44]]){
        linea(X(0),r,X(v),r,col,3); linea(X(v),r,X(v),y+h,tratto);
        c.beginPath(); c.arc(X(v),r,5,0,Math.PI*2); c.fillStyle=col; c.fill();
        testo(r===18?'ph':'g',l-14,r,col);
      }
      for(const j of [1,-1,0]){
        c.beginPath();
        for(let i=0;i<=1200;i++){
          const x=i/100-3,q=battimento(x,u);
          c.lineTo(X(x),y-h*(j?j*q.inv:q.re));
        }
        c.strokeStyle=j?rosa:blu; c.lineWidth=j?1.8:2.5; c.stroke();
      }
      for(let x=-3;x<=9;x+=3)testo(String(x).replace('-','−'),X(x),y+h+19,voce);
      testo('x / λ₀',l-31,y,voce);
      scala('t / T₀',base,[0,1,2,3]);
      c.restore();
    }
  });
  window.prove={battimento,stato:()=>({u})};
})();
