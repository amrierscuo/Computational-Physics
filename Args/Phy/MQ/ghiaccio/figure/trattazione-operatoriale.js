// Discesa dal peso massimo e coefficienti esatti fra stati consecutivi.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  const norma2=(j,m)=>(j+m)*(j-m+1);
  const frazione=x=>Number.isInteger(x)?String(x):(2*x)+'/2';
  const radice=x=>Number.isInteger(Math.sqrt(x))?String(Math.sqrt(x)):'√'+x;
  let sx,w,base,j=1.5;
  const scegli=([x])=>j=Math.round(Math.max(0,Math.min(3,x))*2)/2;
  figura('scalaJ',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      multipletto:{asse:"x",valore:()=>j,metti:x=>scegli([x]),passo:0.5,scala:()=>w/3,dove:()=>[sx+w*(j-(0))/3,base]}
    },
    numeri:{nj:()=>frazione(j), nm:()=>String(2*j+1), nl:()=>String(j*(j+1))},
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
      const X=W/2,k=Math.min(62,(base-126)/6),Y=(base-38)/2-j*k;
      testo('m',X-91,Y-29); testo('J₋ / ℏ',X+76,Y-29,rosa);
      for(let i=0;i<=2*j;i++){
        const m=j-i,y=Y+i*k;
        testo(frazione(m),X-91,y,blu);
        linea(X-53,y,X+36,y,blu,2.4);
        const x=X+15;
        if(m>-j){
          const t=y+k-5;
          linea(x,y+5,x,t,rosa,2);
          for(const s of [-1,1])linea(x,t,x+s*5,t-7,rosa,2);
          testo(radice(norma2(j,m)),X+76,y+k/2,rosa);
        } else {
          linea(x,y+5,x,y+21,rosa,2); linea(x-6,y+21,x+6,y+21,rosa,2);
          testo('0',X+76,y+17,rosa);
        }
      }
      scala('j',base,[0,'½',1,'3/2',2,'5/2',3]);
      c.restore();
    }
  });
  window.prove={norma2,frazione,stato:()=>({j})};
})();
