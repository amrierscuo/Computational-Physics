// Allargamento e focalizzazione per una fase quadratica iniziale. Elettrone con σ₀ = 1 nm.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const td=2*9.10938e-31*1e-18/1.054572e-34*1e15;
  const sigma=(t,k)=>Math.hypot(1+k*t,t);
  const densita=(x,s)=>Math.exp(-.5*(x/s)**2)/(Math.sqrt(2*Math.PI)*s);
  let sx,w,base,u=1,k=-1;
  function scegli([t,v]){
    u=Math.round(Math.min(2,Math.max(0,t))*100)/100;
    k=Math.round(Math.min(1,Math.max(-1,v))*100)/100;
  }
  figura('fuoco',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      temps:{asse:"x",valore:()=>u,metti:x=>scegli([x,k]),passo:0.01,scala:()=>w/2,dove:()=>[sx+w*(u-(0))/2,base-63]},
      phase:{asse:"x",valore:()=>k,metti:x=>scegli([u,x]),passo:0.01,scala:()=>w/2,dove:()=>[sx+w*(k-(-1))/2,base]}
    },
    numeri:{nt:()=>figura.due(u*td), nk:()=>figura.due(k), ns:()=>figura.due(sigma(u,k))},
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
      const y=(base-74)/2,h=(y-32)/4,X=sx+u*w/2;
      testo('(x − ⟨x⟩) / nm',sx+w/2,13);
      c.fillStyle='#0c0b1c';c.fillRect(sx,y-4*h,w,8*h);
      for(let i=0;i<240;i++){
        const s=sigma((i+.5)/120,k),x=sx+w*i/240;
        const g=c.createLinearGradient(0,y-4*h,0,y+4*h);
        for(let j=0;j<=48;j++){
          const v=1.5*densita(j/6-4,s);
          g.addColorStop(j/48,'rgb('+(12+188*v)+','+(11+139*v)+','+(28+224*v)+')');
        }
        c.fillStyle=g; c.fillRect(x,y-4*h,w/240+1,8*h);
      }
      for(const j of [-4,-2,0,2,4])testo(String(j).replace('-','−'),sx-22,y-j*h,voce);
      for(const a of [-1,1]){
        c.beginPath();
        for(let i=0;i<=500;i++)c.lineTo(sx+w*i/500,y+a*h*sigma(i/250,k));
        c.strokeStyle=blu; c.lineWidth=2.3; c.stroke();
      }
      linea(X,y-4*h,X,y+4*h,bianco,1.8);
      for(const j of [-1,1]){
        c.beginPath(); c.arc(X,y+j*h*sigma(u,k),4,0,Math.PI*2); c.fillStyle=bianco; c.fill();
      }
      testo('t / t',sx-51,base-63); testo('d',sx-30,base-57);
      scala('',base-63,[0,'½',1,'3/2',2]);
      scala('κ',base,['−1','−½',0,'½',1]);
      c.restore();
    }
  });
  window.prove={td,sigma,densita,stato:()=>({u,k})};
})();
