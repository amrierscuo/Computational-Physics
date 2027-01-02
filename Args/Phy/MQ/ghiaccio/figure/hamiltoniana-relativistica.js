// Solo il termine cinetico in p⁴, con la scala arrotondata dell’esempio per l’idrogeno.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function delta(n,l){
    return -1450/(2*n**4)*(n/(l+.5)-.75); // μeV
  }
  let sx,w,base,n=2;
  const scegli=([x])=>n=Math.round(Math.max(1,Math.min(6,x)));
  figura('cinetica',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      guscio:{asse:"x",valore:()=>n,metti:x=>scegli([x]),passo:1,scala:()=>w/5,dove:()=>[sx+w*(n-(1))/5,base]}
    },
    numeri:{nn:()=>String(n), nr:()=>n>1?figura.due(delta(n,0)/delta(n,1)):'—'},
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
      const W0=Math.min(W-20,760),l=(W-W0)/2,step=W0/n;
      const y=53, h=base-y-58;
      linea(l,y,l+W0,y,voce); testo('0',l+10,y+16,voce);
      for(let j=0;j<n;j++){
        const x=l+(j+.5)*step,v=delta(n,j),Y=y+h*v/delta(n,0);
        const col=j===0?rosa:blu,b=Math.min(70,step*.32);
        testo(n+'spdfgh'[j],x,y-24,col);
        linea(x,y,x,Y,col,2); linea(x-b,Y,x+b,Y,col,4);
        testo(figura.due(v),x,Y+22);
      }
      scala('n',base,[1,2,3,4,5,6]);
      c.restore();
    }
  });
  window.prove={delta,stato:()=>({n})};
})();
