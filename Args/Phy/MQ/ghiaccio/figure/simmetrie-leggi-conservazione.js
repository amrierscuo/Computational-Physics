// Una rotazione a raggio fisso e le curve di livello del potenziale.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function val(a,b){
    const t=a*Math.PI/180,x=Math.cos(t),y=Math.sin(t);
    return {x,y,v:x*x+(1+b)*y*y,dv:2*b*x*y};
  }
  let sx,w,base,a=45,b=1;
  function scegli([u,v]){
    a=Math.round(Math.max(0,Math.min(360,u)));
    b=Math.round(Math.max(0,Math.min(2,v))*100)/100;
  }
  figura('invarianza',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      angolo:{asse:"x",valore:()=>a,metti:x=>scegli([x,b]),passo:1,scala:()=>w/360,dove:()=>[sx+w*(a-(0))/360,base-62]},
      termine:{asse:"x",valore:()=>b,metti:x=>scegli([a,x]),passo:0.01,scala:()=>w/2,dove:()=>[sx+w*(b-(0))/2,base]}
    },
    numeri:{nv:()=>val(a,b).v, nd:()=>val(a,b).dv},
    disegna(c,W,H) {
      if (!(W>130 && H>180)) return;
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
      const X=sx+w/2-9,Y=(base-105)/2,k=Math.min((Y-14)/1.44,(W-60)/3.5);
      const {x,y,v}=val(a,b);
      linea(X-1.6*k,Y,X+1.6*k,Y,tratto); linea(X,Y-1.53*k,X,Y+1.53*k,tratto);
      testo('x',X+1.6*k+13,Y,voce); testo('y',X+15,Y-1.46*k,voce);
      function ovale(u,z,col,sp){
        c.beginPath(); c.ellipse(X,Y,k*u,k*z,0,0,2*Math.PI);
        c.strokeStyle=col; c.lineWidth=sp; c.stroke();
      }
      for(const u of [.55,1,1.43])ovale(u,u/Math.sqrt(1+b),rosa,1.8);
      c.setLineDash([6,5]); ovale(1,1,blu,2.4); c.setLineDash([]);
      linea(X,Y,X+x*k,Y-y*k,blu,2.5);
      c.beginPath(); c.arc(X+x*k,Y-y*k,6,0,2*Math.PI); c.fillStyle=blu; c.fill();
      scala('θ',base-62,['0°','90°','180°','270°','360°']);
      scala('λ',base,[0,'½',1,'1½',2]);
      c.restore();
    }
  });
  window.prove={val,stato:()=>({a,b})};
})();
