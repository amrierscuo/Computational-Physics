// Trasformata unitaria con ħ = 1. Le scale dei due grafici restano fisse.
(() => {
  function gaussiana(s,b) {
    const p=1/(2*s), g=(x,d)=>Math.exp(-.25*(x/d)**2)/(2*Math.PI*d*d)**.25;
    return {p,psi:x=>g(x-b,s),mod:x=>g(x,p),re:x=>g(x,p)*Math.cos(x*b),im:x=>-g(x,p)*Math.sin(x*b)};
  }
  let s=.5,b=2,sx,w,base;
  const {bianco,voce,tratto}=figura.colori;
  const limita=(x,min,max)=>Math.round(Math.max(min,Math.min(max,x))*100)/100;
  figura('fourier',{
    misura(W,H) {w=Math.min(W-120,740);sx=(W-w)/2+11;base=H-110},
    prese:{
      larg:{asse:'x',valore:()=>s,metti:x=>s=limita(x,.25,1.5),passo:.01,scala:()=>w/1.25,dove:()=>[sx+w*(s-.25)/1.25,base]},
      pos:{asse:'x',valore:()=>b,metti:x=>b=limita(x,-3,3),passo:.01,scala:()=>w/6,dove:()=>[sx+w*(b+3)/6,base+64]}
    },
    numeri:{nx:()=>figura.due(s),np:()=>gaussiana(s,b).p},
    disegna(c) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };

      const {psi,mod,re}=gaussiana(s,b), h=(base-66)/3.8, su=14+1.3*h, giu=base-34-1.13*h;
      for(const [y,label,xmax] of [[su,'x',9],[giu,'p',8]]){
        linea(sx,y,sx+w,y); testo(label,sx+w+23,y);
        for(let i=0;i<3;i++){
          const x=sx+w*i/2;
          linea(x,y-4,x,y+4); if(i!==1)testo((i?'':'−')+xmax,x,y+18,voce);
        }
      }
      function curva(f,max,y,col,ep) {
        c.beginPath();
        for(let i=0;i<=960;i++) c.lineTo(sx+w*i/960,y-h*f(max*(i/480-1)));
        c.strokeStyle=col; c.lineWidth=ep; c.stroke();
      }
      testo('ψ',sx-30,su-24); testo('Re φ',sx-34,giu-24,'#95ebff');
      curva(psi,9,su,'#ffb993',2.8);
      c.setLineDash([5,4]); curva(mod,8,giu,voce,1.6); curva(x=>-mod(x),8,giu,voce,1.6);
      c.setLineDash([]); curva(re,8,giu,'#95ebff',2.8);
      for(const [Y,sig,min,max] of [[base,'σₓ',.25,1.5],[base+64,'x₀',-3,3]]){
        testo(sig,sx-33,Y); linea(sx,Y,sx+w,Y,tratto,2);
        for(let i=0;i<=(min<0?6:5);i++){
          const x=sx+w*i/(min<0?6:5);
          linea(x,Y-4,x,Y+4);
        }
        testo(min<0?'−3':figura.due(min),sx,Y+23,voce); testo(min<0?'3':figura.due(max),sx+w,Y+23,voce);
        if(min<0)testo(figura.due(b),sx+w/2,Y+23);
      }
      c.restore();
    }
  });
  window.prove={gaussiana,stato:()=>({s,b})};
})();
