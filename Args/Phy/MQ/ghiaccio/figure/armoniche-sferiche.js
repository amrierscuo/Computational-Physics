// P_l^m con fase di Condon–Shortley, poi ricorrenza in l e normalizzazione su dΩ.
(() => {
  function armonica(l, m, z, phi) {
    const k = Math.abs(m), seno = Math.sqrt(Math.max(0, 1 - z * z));
    let p = 1, precedente = 0, norma = (2 * l + 1) / (4 * Math.PI);
    for (let j = 1; j <= k; j++) p *= -(2 * j - 1) * seno;
    for (let j = l - k + 1; j <= l + k; j++) norma /= j;
    for (let j = k + 1; j <= l; j++) {
      const t = ((2*j - 1) * z * p - (j + k - 1) * precedente) / (j - k);
      precedente = p; p = t;
    }
    const a = Math.sqrt(norma) * p * (m < 0 && k % 2 ? -1 : 1);
    return { re: a * Math.cos(m * phi), im: a * Math.sin(m * phi), q: a * a };
  }
  const { bianco, voce, tratto } = figura.colori;
  const emme = document.querySelector('#armoniche .emme'), mappa = document.createElement('canvas');
  let l = 2, m = 1, sx, w, base, chiave;
  const scegli = ([a, b]) => {
    l = Math.min(5, Math.max(0, Math.round(a)));
    m = Math.max(-l, Math.min(l, Math.round(b))) || 0;
    emme.setAttribute('aria-valuemin', -l); emme.setAttribute('aria-valuemax', l);
    emme.setAttribute('aria-disabled', String(!l));
  };
  function sfere(D) {
    const n = Math.ceil(1.6 * D), nuova = [l, m, n].join('/');
    if (nuova === chiave) return;
    chiave = nuova; mappa.width = n * 2; mappa.height = n;
    const c = mappa.getContext('2d'), img = c.createImageData(2 * n, n);
    const inclinazione = .34, a = Math.cos(inclinazione), b = Math.sin(inclinazione);
    const max = Math.sqrt((2 * l + 1) / (4 * Math.PI));
    for (let j = 0; j < n; ++j) for (let i = 0; i < n; ++i) {
      const y = (2*i+1)/n-1, h = 1-(2*j+1)/n, r = 1 - y*y - h*h;
      if (r < 0) continue;
      const d = Math.sqrt(r), z = a*h+b*d, phi = Math.atan2(y, a*d-b*h) + .58;
      const f = armonica(l, m, z, phi);
      const q = f.q / (max * max), amp = Math.abs(f.re) / max;
      const p = 4 * (2*n*j+i), t = p + 4*n;
      const ombra = .8 + .2 * d;
      const colore = f.re < 0 ? [240, 114, 132] : [98, 194, 240];
      for (let k = 0; k < 3; k++) {
        img.data[p+k] = (16 + 5*k + amp * colore[k]) * ombra;
        img.data[t+k] = (16 + 5*k + q * [274, 248, 192][k]) * ombra;
      }
      img.data[p+3] = img.data[t+3] = 255;
    }
    c.putImageData(img, 0, 0);
  }
  figura('armoniche', {
    scegli,
    misura(W,H) { w = Math.min(W - 118, 550); sx = W/2 - w/2 + 15; base = H - 108 },
    prese: {
      elle: { asse: 'x', valore: () => l, passo: 1, scala: () => w/5, metti: a => scegli([a,m]), dove: () => [sx+w*l/5,base] },
      emme: { asse: 'x', valore: () => m, passo: 1, scala: () => w/(2*l || 1), metti: a => scegli([l,a]), dove: () => [sx+w/2+w*m/(2*l||1),base+64] }
    },
    numeri: { nell: () => String(l), nm: () => String(m).replace('-', '−') },
    disegna(c,W,H) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };

      const D = Math.min(W*.42, H-166), cy = 35 + D/2;
      sfere(D);
      for (let k = 0; k <= 1; ++k) {
        const x = W/2 + (k-.5)*(D+Math.min(80,W*.08)), u = mappa.height;
        testo(k ? '|Y|²' : 'Re Y', x, 16);
        c.drawImage(mappa,k*u,0,u,u,x-D/2,cy-D/2,D,D);
        c.beginPath(); c.arc(x,cy,D/2,0,Math.PI*2); c.strokeStyle = voce; c.lineWidth=1; c.stroke();
      }
      function scala(y, nome, min, max) {
        testo(nome,sx-33,y); if (min !== max) linea(sx,y,sx+w,y,tratto,2);
        for (let k=min;k<=max;++k) {
          const x = sx + w*(max===min ? .5 : (k-min)/(max-min));
          linea(x,y-4,x,y+4);
          if (w >= 295 || max-min < 7 || k === min || k === max || !k) testo(String(k).replace('-', '−'),x,y+24,voce);
        }
      }
      scala(base,'ℓ',0,5); scala(base+64,'m',-l,l); c.restore();
    }
  });
  window.prove = { armonica, stato: () => ({l,m}) };
})();
