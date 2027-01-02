// Nodo di coincidenza per due elettroni nei primi due modi della buca infinita.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  const blu='#91eaff', rosa='#ffb0ca';
  function densita(a,x,segno){
    const u=Math.sin(Math.PI*a),v=Math.sin(2*Math.PI*a);
    const somma=u*Math.sin(2*Math.PI*x)+segno*v*Math.sin(Math.PI*x);
    return 2*somma*somma/(u*u+v*v);
  }
  let sx,w,base,a=.32;
  const scegli=([x])=>a=Math.round(Math.max(.05,Math.min(.95,x))*100)/100;
  figura('esclusione',{
    scegli,
    misura(W,H) { w=Math.min(W-130,700); sx=(W-w)/2+18; base=H-47; },
    prese:{
      posizione:{asse:"x",valore:()=>a,metti:x=>scegli([x]),passo:0.01,scala:()=>w/0.8999999999999999,dove:()=>[sx+w*(a-(0.05))/0.8999999999999999,base]}
    },
    numeri:{na:()=>figura.due(a), nt:()=>figura.due(densita(a,a,-1)), nsg:()=>figura.due(densita(a,a,1))},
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
      const l=sx-w/18,L=w/.9,y=base-57,h=(y-32)/3.3;
      for(let j=0;j<=3;j++){
        linea(l,y-j*h,l+L,y-j*h,tratto); testo(j,l-20,y-j*h,voce);
      }
      testo('Lρ',l,14); testo('x₂ / L',l+L*.5,14);
      for(const [i,t] of ['0','¼','½','¾','1'].entries())testo(t,l+L*i/4,y+20,voce);
      for(const s of [1,-1]){
        c.beginPath();
        for(let i=0;i<=800;i++)c.lineTo(l+L*i/800,y-h*densita(a,i/800,s));
        c.strokeStyle=s>0?rosa:blu; c.lineWidth=2.7; c.stroke();
      }
      const X=l+a*L;
      linea(X,24,X,y,bianco);
      c.beginPath(); c.arc(X,y,4.5,0,Math.PI*2); c.fillStyle=blu; c.fill();
      scala('x₁ / L',base,['1/20','½','19/20']);
      c.restore();
    }
  });
  window.prove={densita,stato:()=>({a})};
})();
