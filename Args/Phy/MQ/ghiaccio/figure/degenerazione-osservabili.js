// Spessori proporzionali alle probabilità congiunte. Il tratto sottile resta come guida.
(() => {
  const {bianco,voce,tratto}=figura.colori;
  function pesi(p,t) {
    const a=t*Math.PI/180;
    return [p*Math.cos(a)**2,p*Math.sin(a)**2,1-p];
  }
  let p=.8,t=32,sx,w,base;
  function scegli([a,b]) {p=Math.max(0,Math.min(1,Math.round(a*100)/100));t=Math.max(0,Math.min(90,Math.round(b)))}
  figura('raffina',{
    scegli,
    misura(W,H) {w=Math.min(W-122,630);sx=(W-w)/2+16;base=H-110},
    prese:{
      peso:{asse:'x',valore:()=>p,metti:x=>scegli([x,t]),passo:.01,scala:()=>w,dove:()=>[sx+w*p,base]},
      direzione:{asse:'x',valore:()=>t,metti:x=>scegli([p,x]),passo:1,scala:()=>w/90,dove:()=>[sx+w*t/90,base+64]}
    },
    numeri:{npa:()=>figura.due(p),nb:()=>figura.due(1-p)},
    disegna(c,W) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };

      const X=W/2, d=Math.min(W*.278,206), top=46,Y=base-99;
      const val=pesi(p,t),col=['#a1ebff','#ffbf9b','#ccc1ff'];
      function ramo(x,y,u,v,a,h){
        c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x,y+(v-y)*.48,u,y+(v-y)*.52,u,v);
        c.strokeStyle=a>1e-14?h:tratto; c.lineWidth=Math.max(1,a*24);c.stroke();
      }
      testo('A',X-d*1.52,top); testo('B',X-d*1.52,Y);
      const xa=X-d/2;
      linea(xa-28,top,xa+28,top,bianco,3); testo('a',xa,top-22);
      linea(X+d-28,top,X+d+28,top,col[2],3); testo('b',X+d,top-22,col[2]);
      for(let i=0;i<3;i++){
        const x=X+d*(i-1), v=val[i];
        ramo(i===2?x:xa+(i===0?-12*val[1]:12*val[0]),top+3,x,Y-16,v,col[i]);
        testo(['+1','−1','0'][i],x,Y,col[i]); testo(figura.due(v),x,Y+26);
      }
      for(const [y,s,m] of [[base,'p(a)',1],[base+64,'θ',90]]){
        testo(s,sx-42,y);linea(sx,y,sx+w,y,tratto,2);
        testo(m===1?'0':'0°',sx,y+24,voce); testo(m===1?'1':'90°',sx+w,y+24,voce);
        testo(m===1?figura.due(p):t+'°',sx+w/2,y+24);
      }
      c.restore();
    }
  });
  window.prove={pesi,stato:()=>({p,t})};
})();
