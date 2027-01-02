// Buca sferica infinita. Zeri delle Bessel sferiche e densità radiale normalizzata.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function j(l,x){
    if(x<2){
      let a=1;
      for(let i=1;i<=l;i++)a*=x/(2*i+1);
      let s=a;
      for(let i=1;i<=18;i++){ a*=-x*x/(2*i*(2*l+2*i+1)); s+=a; }
      return s;
    }
    let a=Math.cos(x)/x,b=Math.sin(x)/x;
    for(let i=0;i<l;i++) [a,b]=[b,(2*i+1)*b/x-a];
    return b;
  }
  function stato(l,n){
    let a=.1,b=a;
    for(let i=0;i<n;i++){
      a=b;
      do { b+=.1; } while(j(l,a)*j(l,b)>0);
    }
    for(let i=0;i<55;i++){
      const m=(a+b)/2;
      if(j(l,a)*j(l,m)>0)a=m;else b=m;
    }
    const k=(a+b)/2,c=Math.SQRT2/Math.abs(j(l+1,k));
    return {k,limite:Math.sqrt(l*(l+1))/k,rho:x=>(c*x*j(l,k*x))**2};
  }
  let sx,w,base,l=2,n=2;
  function scegli([a,b]){
    l=Math.round(Math.max(0,Math.min(4,a))); n=Math.round(Math.max(1,Math.min(4,b)));
  }
  figura('sferica',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      orbita:{asse:"x",valore:()=>l,metti:x=>scegli([x,n]),passo:1,scala:()=>w/4,dove:()=>[sx+w*(l-(0))/4,base-62]},
      radiale:{asse:"x",valore:()=>n,metti:x=>scegli([l,x]),passo:1,scala:()=>w/3,dove:()=>[sx+w*(n-(1))/3,base]}
    },
    numeri:{ne:()=>figura.due(stato(l,n).k**2), nr:()=>String(n-1), ng:()=>String(2*l+1)},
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
      const q=stato(l,n),y=base-118,h=(y-32)/4;
      c.fillStyle='rgba(255,176,202,.24)';c.fillRect(sx,32,w*q.limite,4*h);
      for(const v of [0,2,4]){
        linea(sx,y-v*h,sx+w,y-v*h,tratto); testo(v,sx-22,y-v*h,voce);
      }
      linea(sx+w,32,sx+w,y,voce,2); testo('a |u|²',sx+18,14);
      for(const [i,t] of ['0','¼','½','¾','1'].entries())testo(t,sx+w*i/4,y+19,voce);
      testo('r / a',sx-39,y+19);
      c.beginPath();
      for(let i=0;i<=720;i++)c.lineTo(sx+w*i/720,y-h*q.rho(i/720));
      c.strokeStyle=blu; c.lineWidth=2.8; c.stroke();
      scala('ℓ',base-62,[0,1,2,3,4]); scala('n',base,[1,2,3,4]);
      c.restore();
    }
  });
  window.prove={stato,j};
})();
