// Simboli di termine e conteggio magnetico per un solo elettrone con n = ℓ + 1.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const lettere='spdfghi';
  const livelli=l=>l?[2*l-1,2*l+1]:[1]; // valori di 2J
  let sx,w,base,l=1;
  const scegli=([x])=>l=Math.round(Math.max(0,Math.min(6,x)));
  figura('termini',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      orbita:{asse:"x",valore:()=>l,metti:x=>scegli([x]),passo:1,scala:()=>w/6,dove:()=>[sx+w*(l-(0))/6,base]}
    },
    numeri:{nl:()=>String(l), npi:()=>l%2?'−1':'+1', ng:()=>String(livelli(l).reduce((a,j)=>a+j+1,0))},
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
      const X=W/2,lista=livelli(l),passo=Math.min((W-30)/14,34);
      testo((l+1)+lettere[l]+'¹',X,19);
      for(const [i,j] of lista.entries()){
        const y=44+(i+(3-lista.length)/2)*(base-84)/2,col=i?rosa:blu;
        const x=X-48;
        testo('²',x-11,y-6,col);
        testo(lettere[l].toUpperCase(),x,y,col);
        if(l%2)testo('°',x+11,y-3,col);
        testo(j+'/2',x+29,y+7,col); testo('g = '+(j+1),x+101,y);
        for(let m=-j;m<=j;m+=2){
          c.fillStyle=col; c.beginPath(); c.arc(X+m*passo/2,y+36,Math.min(8,passo*.32),0,Math.PI*2); c.fill();
        }
      }
      scala('ℓ',base,lettere.split(''));
      c.restore();
    }
  });
  window.prove={livelli,stato:()=>({l})};
})();
