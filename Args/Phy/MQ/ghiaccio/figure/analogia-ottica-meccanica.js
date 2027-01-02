// A 10 eV, V1=0 e V2=6 eV. Componenti del vettore d'onda in unità di k1.
(() => {
  const rad = Math.PI / 180, n = Math.sqrt(4 / 10), critico = Math.asin(n) / rad;
  function rifrazione(gradi) {
    const kx = Math.sin(gradi * rad), d = n * n - kx * kx;
    const ky = Math.sqrt(Math.max(0, d)), kappa = Math.sqrt(Math.max(0, -d));
    return { kx, ky, kappa, theta: gradi > critico ? null : Math.atan2(kx, ky) / rad };
  }
  let ang = 30, sx, u, base;
  const { bianco, voce, tratto } = figura.colori, azzurro = '#a4ddfc', ambra = '#ffdb90';
  const metti = a => ang = Math.min(60, Math.max(0, Math.round(a * 10) / 10));
  figura('rifrazione', {
    misura(W,H) { u = Math.min(800, W - 90) / 60; sx = W / 2 - 30 * u; base = H - 48 },
    prese: { angolo: { asse: 'x', valore: () => ang, metti, passo: .5, scala: () => u, dove: () => [sx + u * ang, base] } },
    scegli([a]) { metti(a) },
    numeri: {
      nt: () => figura.due(ang) + '°', nr: () => ang > critico ? '—' : figura.due(rifrazione(ang).theta) + '°',
      nc: () => figura.due(critico) + '°'
    },
    disegna(c, W, H) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };

      const X = W / 2, Y = (H - 81) / 2, L = Math.min(X - 15, 468), passo = 26;
      const { kx, ky, kappa, theta } = rifrazione(ang);
      // I due fasci hanno lo stesso kx. Le linee di fase intersecano il gradino negli stessi punti.
      function fronti(q, verso, colore) {
        c.save(); c.beginPath(); c.rect(X - L, verso < 0 ? 8 : Y, 2 * L, Y - 8); c.clip();
        const norm = Math.hypot(kx, q), a = kx / norm, b = q / norm, R = Math.hypot(L, Y);
        c.globalAlpha = .53;
        let penna = colore;
        if (kappa && verso > 0) {
          const g = c.createLinearGradient(0, Y, 0, Y + passo / (2 * Math.PI * kappa) * 6);
          for (let k = 0; k <= 12; ++k) g.addColorStop(k/12, 'rgba(255,219,144,' + Math.exp(-k/2) + ')');
          penna = g;
        }
        for (let k = -Math.ceil(R / passo); k <= Math.ceil(R / passo); ++k) {
          const x = X + k * passo * a / norm, y = Y + k * passo * b / norm;
          linea(x - b * R, y + a * R, x + b * R, y - a * R, penna);
        }
        c.restore();
      }
      fronti(Math.cos(ang * rad), -1, azzurro); fronti(ky, 1, ambra);
      linea(X - L, Y, X + L, Y, bianco, 1.8);
      c.setLineDash([4, 6]); linea(X, 6, X, 2 * Y - 6, voce); c.setLineDash([]);
      function raggio(a, segno, colore) {
        const d = segno * Math.min((Y - 12) / Math.max(1e-10, Math.cos(a)), (L - 4) / Math.max(1e-10, Math.sin(a)));
        const x = d * Math.sin(a), y = d * Math.cos(a);
        linea(X, Y, X + x, Y + y, colore, 3.2);
        for (const z of [-.47,.47]) linea(X + x * .67, Y + y * .67, X + x * .67 - 14 * Math.sin(a+z), Y + y * .67 - 14 * Math.cos(a+z), colore, 3);
        c.beginPath(); const b = segno === 1 ? Math.PI/2 : -Math.PI/2;
        c.arc(X,Y,39,b-a,b); c.lineWidth=2; c.stroke();
      }
      raggio(ang * rad, -1, azzurro); if (theta !== null) raggio(theta * rad, 1, ambra);
      linea(sx, base, sx + u * 60, base, tratto, 2);
      for (const a of [0, 15, 30, critico, 60]) {
        const x = sx + a * u;
        linea(x, base - 5, x, base + 5);
        testo(a === critico ? 'θc' : a + '°', x, base + 23, a === critico ? ambra : bianco);
      }
      c.restore();
    }
  });
  window.prove = { rifrazione, critico, stato: () => ({ ang, ...rifrazione(ang) }) };
})();
