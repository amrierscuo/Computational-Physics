// Somme parziali della serie di seni per una funzione iniziale costante.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function somma(u,n){
    let s=0;
    for(let j=1;j<=n;j+=2)s+=4*Math.sin(j*Math.PI*u)/(j*Math.PI);
    return s;
  }
  function errore(n){
    let e=1;
    for(let j=1;j<=n;j+=2)e-=8/(j*Math.PI)**2;
    return e;
  }
  let sx,w,base,n=9;
  const scegli=([x])=>n=Math.round(Math.max(1,Math.min(41,x)));
  figura('parseval',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      modi:{asse:"x",valore:()=>n,metti:x=>scegli([x]),passo:1,scala:()=>w/40,dove:()=>[sx+w*(n-(1))/40,base]}
    },
    numeri:{nn:()=>String(n), nr:()=>errore(n)},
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
      const y=base-76,h=(y-16)/1.31;
      for(const t of [0,.5,1]){
        linea(sx,y-t*h,sx+w,y-t*h,t===1?rosa:tratto,t===1?2:1.2);
        testo(t===.5?'½':t,sx-17,y-t*h,voce);
      }
      for(const t of [0,1])linea(sx+t*w,y,sx+t*w,10,voce);
      c.beginPath();
      for(let i=0;i<=1200;i++)c.lineTo(sx+i*w/1200,y-h*somma(i/1200,n));
      c.strokeStyle=blu; c.lineWidth=2.6; c.stroke();
      testo('0',sx,y+20); testo('x / L',sx+w/2,y+20); testo('1',sx+w,y+20);
      scala('N',base,[1,11,21,31,41]);
      c.restore();
    }
  });
  window.prove={somma,errore,stato:()=>({n})};
})();
