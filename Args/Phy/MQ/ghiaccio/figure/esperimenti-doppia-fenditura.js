// Fraunhofer con i dati dell’esempio e sovrapposizione reale dei marcatori.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function intensita(y,g) {
    const b=Math.PI*y/20, a=Math.PI*y/5;
    const inv=b===0?1:(Math.sin(b)/b)**2;
    return inv*(1+g*Math.cos(2*a))/2; // I / (4 I₀), y in mm
  }
  let g=1,sx,w,base;
  const scegli=([x])=>g=Math.round(Math.min(1,Math.max(0,x))*100)/100;
  figura('frange',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      gamma:{asse:"x",valore:()=>g,metti:x=>scegli([x]),passo:0.01,scala:()=>w/1,dove:()=>[sx+w*(g-(0))/1,base]}
    },
    numeri:{nv:()=>figura.due(g), nd:()=>Math.sqrt(1-g*g)},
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
      const zero=base-59,h=zero-78;
      const x0=sx-26,L=w+52;
      c.fillStyle='#080916'; c.fillRect(x0,8,L,47);
      for(let i=0;i<Math.ceil(L);i++){
        const I=intensita(48*((i+.5)/L-.5),g);
        c.fillStyle='rgba(145,234,255,'+Math.sqrt(I)+')'; c.fillRect(x0+i,8,1.15,47);
      }
      linea(x0,zero,x0+L,zero);
      for(const y of [-20,-10,0,10,20]){
        const x=x0+L*(.5+y/48);
        linea(x,70,x,zero,tratto); testo(String(y).replace('-','−'),x,zero+20,voce);
      }
      testo('y / mm',x0+L*.84,83);
      testo('I / 4I₀',x0+L*.16,83);
      for(const [v,col] of [[0,rosa],[g,blu]]){
        c.beginPath();
        for(let i=0;i<=1200;i++)c.lineTo(x0+i*L/1200,zero-h*intensita((i-600)/25,v));
        c.strokeStyle=col; c.lineWidth=v===g?2.5:2; c.stroke();
      }
      scala('γ',base,[0,'¼','½','¾',1]);
      c.restore();
    }
  });
  window.prove={intensita,stato:()=>({g})};
})();
