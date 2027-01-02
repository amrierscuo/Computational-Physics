// u = k₁x. Il rapporto k₂/k₁ è reale positivo oppure immaginario con parte immaginaria positiva.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function raccordo(V) {
    const z=1-V/10, a=Math.sqrt(Math.max(0,z)), b=Math.sqrt(Math.max(0,-z));
    const den=(1+a)**2+b*b, c=2*(1+a)/den, d=-2*b/den; // t = c + i d
    function onda(u) {
      if(u<0)return [c*Math.cos(u)+d*Math.sin(u),d*Math.cos(u)+(2-c)*Math.sin(u)];
      const f=Math.exp(-b*u),C=f*Math.cos(a*u),S=f*Math.sin(a*u);
      return [c*C-d*S,d*C+c*S];
    }
    return {onda,R:(c-1)**2+d*d,T:a*(c*c+d*d)};
  }
  let V=6,sx,w,base;
  const scegli=([x])=>V=Math.round(Math.max(0,Math.min(20,x))*10)/10;
  figura('helmholtz',{
    scegli,
    misura(W,H) {w=Math.min(W-126,700);sx=(W-w)/2+18;base=H-47},
    prese:{gradino:{asse:'x',valore:()=>V,metti:x=>scegli([x]),passo:.1,scala:()=>w/20,dove:()=>[sx+w*V/20,base]}},
    numeri:{nv:()=>figura.due(V),nr:()=>raccordo(V).R,nt:()=>raccordo(V).T},
    disegna(c) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };

      const X=sx+w/2,y=(base-38)/2,h=(y-19)/2,{onda}=raccordo(V);
      c.fillStyle='rgba(146,188,253,'+V*.006+')'; c.fillRect(X,19,w/2,4*h);
      for(const j of [-2,0,2]){
        linea(sx,y-j*h,sx+w,y-j*h,j?tratto:voce);testo(String(j).replace('-','−'),sx-27,y-j*h,voce);
      }
      linea(X,19,X,y+2*h);testo('−4π',sx,y+2*h+21,voce);testo('4π',sx+w,y+2*h+21,voce);testo('0',X,y+2*h+21);testo('k₁x',sx+w*.25,y+2*h+21);
      for(const mod of [true,false]){
        c.beginPath();
        for(let i=0;i<=1200;i++){
          const [a,b]=onda(4*Math.PI*(i/600-1));
          c.lineTo(sx+w*i/1200,y-h*(mod?Math.hypot(a,b):a));
        }
        c.strokeStyle=mod?'#ffb0ca':'#91eaff';c.lineWidth=2.6;c.stroke();
      }
      testo('V₂ / eV',sx-46,base);linea(sx,base,sx+w,base,voce);
      for(let j=0;j<=4;j++){
        const x=sx+w*j/4;linea(x,base-4,x,base+4);testo(5*j,x,base+23,j===2?bianco:voce);
      }
      c.restore();
    }
  });
  window.prove={raccordo,stato:()=>({V})};
})();
