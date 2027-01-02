// Cambio passivo con seconda colonna orientata come nella matrice dell’esempio.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function baseNuova(a){
    const u=Math.cos(a*Math.PI/180),v=Math.sin(a*Math.PI/180);
    return {u,v,e1:[u,v],e2:[v,-u]};
  }
  let sx,w,base,a=32;
  const scegli=([x])=>a=Math.round(Math.max(0,Math.min(90,x)));
  figura('baseMobile',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      angolo:{asse:"x",valore:()=>a,metti:x=>scegli([x]),passo:1,scala:()=>w/90,dove:()=>[sx+w*(a-(0))/90,base]}
    },
    numeri:{nt:()=>a+'°', n1:()=>baseNuova(a).u, n2:()=>baseNuova(a).v},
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
      const {u,v,e1,e2}=baseNuova(a),y=(base-38)/2,R=Math.min(y-31,w*.6),X=W/2-R/2;
      function freccia(dx,dy,col){
        const x=X+R*dx,b=y-R*dy;
        linea(X,y,x,b,col,2.4);
        for(const s of [-1,1])linea(x,b,x-12*dx+s*5*dy,b+12*dy+s*5*dx,col,2.3);
      }
      c.beginPath(); c.arc(X,y,R,-Math.PI/2,Math.PI/2); c.strokeStyle=tratto; c.stroke();
      for(const [[i,j],p,col,s] of [[e1,u,blu,'1′'],[e2,v,rosa,'2′']]){
        freccia(i,j,col);
        testo(s,X+i*(R+20),y-j*(R+20),col);
        const x=X+R*p*i,b=y-R*p*j;
        c.setLineDash([4,4]); linea(x,b,X+R,y,col); c.setLineDash([]);
        c.beginPath(); c.arc(x,b,5,0,Math.PI*2); c.fillStyle=col; c.fill();
      }
      freccia(1,0,bianco); testo('|+z⟩',X-32,y);
      scala('θ',base,['0°','15°','30°','45°','60°','75°','90°']);
      c.restore();
    }
  });
  window.prove={baseNuova,stato:()=>({a})};
})();
