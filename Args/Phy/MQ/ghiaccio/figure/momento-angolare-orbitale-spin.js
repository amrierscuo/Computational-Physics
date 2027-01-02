// Ogni colonna è una proiezione mⱼ. Due righe per i due multipleti di spin 1/2.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function pesi(l,mj,ramo){
    if(Math.abs(mj)>l+ramo/2)return null;
    const su=.5+ramo*mj/(2*l+1);
    return [su,1-su];
  }
  let sx,w,base,l=1;
  const scegli=([x])=>l=Math.round(Math.max(0,Math.min(3,x)));
  figura('multipleti',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      orbita:{asse:"x",valore:()=>l,metti:x=>scegli([x]),passo:1,scala:()=>w/3,dove:()=>[sx+w*(l-(0))/3,base]}
    },
    numeri:{nl:()=>String(l), np:()=>String(2*l+2), nm:()=>String(2*l)},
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
      const passo=Math.min((W-14)/(2*l+2),94),h=(base-182)/2+(l===0?(base-76)/2:0);
      for(const ramo of [1,-1]){
        const y=ramo>0?41:85+h;
        if(ramo<0&&!l)continue;
        testo('j = '+(2*l+ramo)+'/2',W/2,y-19);
        for(let m=-l-.5;m<=l+.5;m++){
          const p=pesi(l,m,ramo);
          if(!p)continue;
          const x=W/2+passo*m,b=passo*.68;
          c.fillStyle=blu; c.fillRect(x-b/2,y,b,p[0]*h);
          c.fillStyle=rosa; c.fillRect(x-b/2,y+p[0]*h,b,p[1]*h);
          if(ramo>0)testo(String(2*m).replace('-','−'),x,base-40);
        }
      }
      testo('2mⱼ',W/2,base-65);
      scala('ℓ',base,[0,1,2,3]);
      c.restore();
    }
  });
  window.prove={pesi,stato:()=>({l})};
})();
