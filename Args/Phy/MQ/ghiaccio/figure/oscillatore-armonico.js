// Battimento fra |0⟩ e |1⟩. Densità in unità di 1/ℓ.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function stato(u){
    const a=u*2*Math.PI,x=Math.cos(a)/Math.SQRT2,p=-Math.sin(a)/Math.SQRT2;
    function densita(z,mista=false){
      return Math.exp(-z*z)/Math.sqrt(Math.PI)*(.5+z*z+(mista?0:2*z*x));
    }
    return {x,p,densita};
  }
  let sx,w,base,u=.1;
  const scegli=([x])=>u=Math.round(Math.max(0,Math.min(1,x))*100)/100;
  figura('battito',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      periodo:{asse:"x",valore:()=>u,metti:x=>scegli([x]),passo:0.01,scala:()=>w/1,dove:()=>[sx+w*(u-(0))/1,base]}
    },
    numeri:{nx:()=>figura.due(stato(u).x), np:()=>figura.due(stato(u).p)},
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
      const q=stato(u),y=base-59,h=(y-32)/.8,X=z=>sx+w*(.5+z/6);
      testo('ℓ |ψ|²',sx+6,15);
      for(let z=-3;z<=3;z++){
        linea(X(z),35,X(z),y,tratto); testo(String(z).replace('-','−'),X(z),y+18,voce);
      }
      linea(sx,y,sx+w,y); testo('x / ℓ',sx-41,y+18);
      for(const m of [true,false]){
        c.beginPath(); c.setLineDash(m?[6,4]:[]);
        for(let i=0;i<=720;i++)c.lineTo(X(i/120-3),y-h*q.densita(i/120-3,m));
        c.strokeStyle=m?bianco:blu; c.lineWidth=m?1.8:3; c.stroke();
      }
      linea(X(q.x),32,X(q.x),y,rosa,2);
      testo('⟨x⟩',X(q.x),15,rosa);
      scala('t / T',base,[0,'¼','½','¾',1]);
      c.restore();
    }
  });
  window.prove={stato};
})();
