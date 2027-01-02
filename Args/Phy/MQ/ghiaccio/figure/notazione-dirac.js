// Coniugazione della seconda componente e probabilità nella base x.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function dati(u) {
    const x=Math.cos(Math.PI*u),y=Math.sin(Math.PI*u);
    return {x:x/Math.SQRT2,y:y/Math.SQRT2,piu:(1+x)/2,meno:(1-x)/2};
  }
  let sx,w,base,u=.32;
  const scegli=([x])=>u=Math.round(Math.max(0,Math.min(2,x))*100)/100;
  figura('bra-ket',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      fase:{asse:"x",valore:()=>u,metti:x=>scegli([x]),passo:0.01,scala:()=>w/2,dove:()=>[sx+w*(u-(0))/2,base]}
    },
    numeri:{np:()=>dati(u).piu, nm:()=>dati(u).meno},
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
      const q=dati(u),d=Math.min(W/4,205),R=Math.min(d-23,(base-96)/2),y=(base-18)/2;
      for(const k of [-1,1]){
        const x=W/2+k*d,col=k<0?blu:rosa,a=x+R*q.x*Math.SQRT2,b=y+k*R*q.y*Math.SQRT2;
        testo(k<0?'⟨−z|ψ⟩':'⟨ψ|−z⟩',x,y-R-25,col);
        linea(x-R-5,y,x+R+5,y,voce); linea(x,y-R-5,x,y+R+5,voce);
        c.beginPath(); c.arc(x,y,R,0,Math.PI*2); c.strokeStyle=voce; c.stroke();
        c.setLineDash([4,4]); linea(a,y,a,b); c.setLineDash([]);
        linea(x,y,a,b,col,3); c.beginPath(); c.arc(a,b,5,0,Math.PI*2); c.fillStyle=col; c.fill();
        testo('Re',x+R-4,y+R+9,voce); testo('Im',x-R+4,y-R-3,voce);
      }
      scala('φ / π',base,[0,'½',1,'3/2',2]);
      c.restore();
    }
  });
  window.prove={dati,stato:()=>({u})};
})();
