// Due energie. Probabilità di ritrovare lo stato preparato al tempo zero.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const ritorno=(a,p)=>1-4*p*(1-p)*Math.sin(a*Math.PI/360)**2;
  let sx,w,base,a=120,p=.5;
  function scegli([u,v]){
    a=Math.round(Math.max(0,Math.min(360,u)));
    p=Math.round(Math.max(0,Math.min(1,v))*100)/100;
  }
  figura('battimento',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      fase:{asse:"x",valore:()=>a,metti:x=>scegli([x,p]),passo:1,scala:()=>w/360,dove:()=>[sx+w*(a-(0))/360,base-62]},
      peso:{asse:"x",valore:()=>p,metti:x=>scegli([a,x]),passo:0.01,scala:()=>w/1,dove:()=>[sx+w*(p-(0))/1,base]}
    },
    numeri:{ne:()=>figura.due(p), nr:()=>ritorno(a,p)},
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
      const y=base-112,h=y-27,X=sx+w*a/360;
      for(const t of [0,.5,1]){
        linea(sx,y-t*h,sx+w,y-t*h,tratto); testo(t===.5?'½':t,sx-20,y-t*h,voce);
      }
      linea(X,19,X,y+5,voce); linea(sx,y-p*h,sx+w,y-p*h,rosa,2.4);
      c.beginPath();
      for(let i=0;i<=360;i++)c.lineTo(sx+i*w/360,y-h*ritorno(i,p));
      c.strokeStyle=blu; c.lineWidth=2.7; c.stroke();
      for(const [v,col,r] of [[p,rosa,7],[ritorno(a,p),blu,4.5]]){
        c.beginPath(); c.arc(X,y-h*v,r,0,Math.PI*2); c.fillStyle=col; c.fill();
      }
      scala('φ',base-62,[0,'π/2','π','3π/2','2π']);
      scala('p',base,[0,'¼','½','¾',1]);
      c.restore();
    }
  });
  window.prove={ritorno,stato:()=>({a,p})};
})();
