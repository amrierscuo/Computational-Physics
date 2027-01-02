// Rotazione attorno a −x. Il piano delle ampiezze e il meridiano di Bloch.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function giro(a){
    const u=a*Math.PI/360,x=Math.cos(u),y=Math.sin(u);
    return {x,y,z:x*x-y*y,b:2*x*y,pz:x*x,py:.5+x*y};
  }
  let sx,w,base,a=60;
  const scegli=([x])=>a=Math.round(Math.max(0,Math.min(720,x)));
  figura('dueGiri',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      angolo:{asse:"x",valore:()=>a,metti:x=>scegli([x]),passo:1,scala:()=>w/720,dove:()=>[sx+w*(a-(0))/720,base]}
    },
    numeri:{nt:()=>a+'°', n1:()=>giro(a).pz, n2:()=>giro(a).py},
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
      const Y=(base-34)/2,D=Math.min((W-14)/4,163),R=Math.min(D-31,Y-42),g=giro(a);
      function piano(X,u,v,col,l,h,t){
        c.beginPath(); c.arc(X,Y,R,0,Math.PI*2); c.strokeStyle=voce; c.lineWidth=1.6; c.stroke();
        linea(X-R,Y,X+R+5,Y,tratto); linea(X,Y-R-5,X,Y+R,tratto);
        testo(l,X+R+16,Y); testo(h,X,Y-R-18); testo(t,X,Y+R+23,col);
        linea(X,Y,X+R*u,Y-R*v,col,3);
        c.beginPath(); c.arc(X+R*u,Y-R*v,5,0,Math.PI*2); c.fillStyle=col; c.fill();
      }
      piano(W/2-D,g.x,g.y,blu,'α','Im β','θ / 2');
      piano(W/2+D,g.z,g.b,rosa,'z','y','θ');
      scala('θ',base,[0,'π','2π','3π','4π']);
      c.restore();
    }
  });
  window.prove={giro,stato:()=>({a})};
})();
