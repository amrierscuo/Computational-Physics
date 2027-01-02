// Due quadri, stessa proiezione. Piano equatoriale della sfera di Bloch.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function quadri(u){
    const a=u*Math.PI, x=Math.cos(a), y=Math.sin(a);
    return {S:[[x,y],[1,0]],H:[[1,0],[x,-y]],media:x};
  }
  let sx,w,base,u=.34;
  const scegli=([x])=>u=Math.round(Math.max(0,Math.min(2,x))*100)/100;
  figura('quadri',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      fase:{asse:"x",valore:()=>u,metti:x=>scegli([x]),passo:0.01,scala:()=>w/2,dove:()=>[sx+w*(u-(0))/2,base]}
    },
    numeri:{nu:()=>figura.due(u), nx:()=>figura.due(quadri(u).media)},
    disegna(c,W,H) {
      if (!(W>130 && H>132)) return;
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
      const q=quadri(u),d=Math.min(W/4,205),R=Math.min(d-18,(base-85)/2),y=(base-16)/2;
      for(const [i,nome] of ['Schrödinger','Heisenberg'].entries()){
        const x=W/2+(2*i-1)*d, [s,m]=i?q.H:q.S;
        testo(nome,x,y-R-26);
        c.beginPath(); c.arc(x,y,R,0,Math.PI*2); c.strokeStyle=voce; c.lineWidth=1.2; c.stroke();
        linea(x-R,y,x+R,y,tratto); linea(x,y-R,x,y+R,tratto);
        const a=x+R*q.media*m[0], b=y-R*q.media*m[1];
        c.setLineDash([4,4]); linea(x+R*s[0],y-R*s[1],a,b); c.setLineDash([]);
        for(const [v,col,f] of [[m,rosa,1],[s,blu,1]]){
          const X=x+R*f*v[0], Y=y-R*f*v[1];
          linea(x,y,X,Y,col,f===1&&col===rosa?6:3);
          for(const k of [-5,5])linea(X,Y,X-10*v[0]+k*v[1],Y+10*v[1]+k*v[0],col,3);
        }
        c.beginPath(); c.arc(a,b,4,0,2*Math.PI); c.fillStyle=bianco; c.fill();
      }
      scala('Ωt / π',base,[0,'½',1,'3/2',2]);
      c.restore();
    }
  });
  window.prove={quadri,stato:()=>({u})};
})();
