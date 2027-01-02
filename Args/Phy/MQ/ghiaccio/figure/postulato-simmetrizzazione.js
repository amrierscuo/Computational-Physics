// Le tre permutazioni pari e le tre dispari di un prodotto di tre orbitali.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const ket=['aaa','aab','abc'];
  function settori(k){
    const [a,b,c]=ket[k-1],s={},t={},righe=[];
    for(let i=0;i<3;i++){
      const ruota=x=>x.slice(i)+x.slice(0,i);
      const u=ruota(a+b+c),v=ruota(b+a+c);
      righe.push([u,v]);
      for(const [z,e] of [[u,1],[v,-1]]){
        s[z]=(s[z]||0)+1; t[z]=(t[z]||0)+e;
      }
    }
    const norma=o=>Object.values(o).reduce((n,j)=>n+j*j,0)/36;
    return {righe,S:norma(s),A:norma(t)};
  }
  let sx,w,base,k=2;
  const scegli=([x])=>k=Math.round(Math.min(3,Math.max(1,x)));
  figura('permutazioni',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      orbitali:{asse:"x",valore:()=>k,metti:x=>scegli([x]),passo:1,scala:()=>w/2,dove:()=>[sx+w*(k-(1))/2,base]}
    },
    numeri:{ns:()=>settori(k).S, na:()=>settori(k).A},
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
      const {righe}=settori(k),x=W/2,d=Math.min(W*.25,160),h=(base-74)/3;
      testo('sgn P = +1',x-d,21,blu); testo('sgn P = −1',x+d,21,rosa);
      for(let i=0;i<3;i++){
        const y=44+(i+.5)*h;
        linea(x-1.87*d,y-h/2,x+1.87*d,y-h/2,tratto);
        for(const j of [0,1]){
          const X=x+(2*j-1)*d,col=j?rosa:blu;
          testo('| '+righe[i][j].split('').join('  ')+' ⟩',X,y,col);
        }
        testo(righe[i][0]===righe[i][1]?'=':'≠',x,y,bianco);
      }
      linea(x-1.87*d,base-30,x+1.87*d,base-30,tratto);
      scala('Φ',base,ket);
      c.restore();
    }
  });
  window.prove={settori,stato:()=>({k})};
})();
