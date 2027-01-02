// Matrici esatte nella base ordinata per m decrescente. Il fattore 2 elimina i mezzi dalle componenti cartesiane.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function elemento(d,k,r,c){
    if(k===4)return [r===c?d-2*c:0,0];
    const p=r===c-1?Math.sqrt(c*(d-c+1)):0;
    const m=r===c+1?Math.sqrt((d-c)*(c+1)):0;
    return [[p,0],[m,0],[p+m,0],[0,m-p]][k];
  }
  function mezzo(n){return (n<0?'−':'')+(n%2?Math.abs(n)+'/2':Math.abs(n)/2);}
  function etichetta([a,b]){
    const x=Math.abs(a||b),v=Number.isInteger(x)?String(x):'√'+Math.round(x*x);
    return ((a||b)<0?'−':'')+(b?'i':'')+(b&&x===1?'':v);
  }
  let sx,w,base,d=2,k=3;
  function scegli([i,j]){
    d=Math.round(Math.max(0,Math.min(4,i))); k=Math.round(Math.max(0,Math.min(4,j)));
  }
  figura('matrici',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      doppio:{asse:"x",valore:()=>d,metti:x=>scegli([x,k]),passo:1,scala:()=>w/4,dove:()=>[sx+w*d/4,base-62]},
      asse:{asse:"x",valore:()=>k,metti:x=>scegli([d,x]),passo:1,scala:()=>w/4,dove:()=>[sx+w*(k-(0))/4,base]}
    },
    numeri:{nj:()=>mezzo(d), nc:()=>figura.due(d*(d+2)/4)+' I'},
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
      const passo=Math.min(74,(W-56)/(d+1),(base-160)/(d+1));
      const l=(W-passo*(d+1))/2+18,top=66+(base-160-passo*(d+1))/2;
      testo(['J₊ / ℏ','J₋ / ℏ','2Jₓ / ℏ','2Jᵧ / ℏ','2Jz / ℏ'][k],W/2,13);
      for(let r=0;r<=d;r++){
        const y=top+(r+.5)*passo;
        testo(mezzo(d-2*r),l-25,y,voce);
        testo(mezzo(d-2*r),l+(r+.5)*passo,top-18,voce);
        for(let j=0;j<=d;j++){
          const x=l+(j+.5)*passo,v=elemento(d,k,r,j);
          if(v[0]||v[1]){
            c.fillStyle=v[1]?'rgba(255,176,202,.13)':'rgba(145,234,255,.13)';
            c.fillRect(x-passo/2,y-passo/2,passo,passo);
          }
          testo(etichetta(v),x,y,v[0]?blu:v[1]?rosa:voce);
        }
      }
      for(const x of [l,l+passo*(d+1)])linea(x,top,x,top+passo*(d+1),voce);
      scala('2j',base-62,[0,1,2,3,4]); scala('J',base,['+','−','x','y','z']);
      c.restore();
    }
  });
  window.prove={elemento,stato:()=>({d,k})};
})();
