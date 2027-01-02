// Matrici densità dell’esempio prima e dopo la misura ideale dell’energia.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const moduli=[.5,.5,Math.SQRT1_2];
  // k = −1 prima della misura, 0 senza selezione, 1…3 esito selezionato.
  function misura(k) {
    return moduli.map((a,i)=>moduli.map((b,j)=>{
      if(k<0)return a*b;
      if(i!==j)return 0;
      return k===0?a*a:Number(i===k-1);
    }));
  }
  let sx,w,base,k=0;
  const scegli=([x])=>k=Math.round(Math.max(0,Math.min(3,x)));
  figura('luders',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      esito:{asse:"x",valore:()=>k,metti:x=>scegli([x]),passo:1,scala:()=>w/3,dove:()=>[sx+w*(k-(0))/3,base]}
    },
    numeri:{n1:()=>figura.due(misura(k)[0][0]), n2:()=>figura.due(misura(k)[1][1]), n3:()=>figura.due(misura(k)[2][2])},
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
      const passo=Math.min((W-58)/6,(base-91)/3), y=(base-22)/2;
      for(const lato of [-1,1]){
        const x=W/2+lato*(1.5*passo+20),M=misura(lato<0?-1:k);
        testo(lato<0?'|ρᵢⱼ|':'|ρ′ᵢⱼ|',x,y-1.5*passo-22);
        for(const i of [0,1,2,3]){
          const a=passo*(i-1.5),b=1.5*passo;
          linea(x+a,y-b,x+a,y+b,tratto); linea(x-b,y+a,x+b,y+a,tratto);
        }
        M.forEach((r,i)=>r.forEach((v,j)=>{
          c.beginPath(); c.arc(x+(j-1)*passo,y+(i-1)*passo,passo*.44*Math.sqrt(v),0,2*Math.PI);
          c.fillStyle=i===j?blu:rosa; c.fill();
        }));
      }
      testo('→',W/2,y);
      scala('E',base,['Σ','E₁','E₂','E₃']);
      c.restore();
    }
  });
  window.prove={misura,stato:()=>({k})};
})();
