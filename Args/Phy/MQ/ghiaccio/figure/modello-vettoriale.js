// In unità di hbar. Il segmento nel piano del foglio è una generatrice, non una traiettoria.
(() => {
  function cono(l, m) {
    const L2 = l * (l + 1), L = Math.sqrt(L2), r = Math.sqrt(L2 - m * m);
    return { L, r, theta: l ? Math.atan2(r, m) : null };
  }
  const { bianco, voce, tratto } = figura.colori, azzurro = '#8fd0ff', rosa = '#ffb8ed';
  const cursore = document.querySelector('#cono .emme');
  let l = 2, m = 2, x, y, u, xm, xl, yl, passo;
  const stato = () => ({ l, m, ...cono(l, m) });
  const intero = (v, max) => Math.min(max, Math.max(-max, Math.round(v))) || 0;
  function scegli([a, b]) {
    l = Math.max(0, intero(a, 3));
    m = intero(b, l);
    cursore.setAttribute('aria-valuemin', -l);
    cursore.setAttribute('aria-valuemax', l);
    cursore.setAttribute('aria-disabled', String(!l));
  }
  figura('cono', {
    scegli,
    misura(W, H) {
      y = (H - 64) / 2;
      x = W / 2 + 23;
      const R = Math.min(y - 25, W / 2 - 43);
      u = R / Math.sqrt(12);
      xm = x - R - Math.min(64, W * .055);
      passo = Math.min(113, (W - 104) / 3);
      xl = x - 1.5 * passo;
      yl = H - 40;
    },
    prese: {
      elle: { asse: 'x', valore: () => l, passo: 1, scala: () => passo, dove: () => [xl + passo * l, yl],
        metti: v => scegli([v, m]) },
      emme: { asse: 'y', valore: () => m, passo: 1, scala: () => -u, dove: () => [xm, y - m * u],
        metti: v => scegli([l, v]) }
    },
    numeri: {
      nl: () => String(l), nm: () => String(m).replace('-', '−'),
      nL: () => figura.due(stato().L), nAng: () => l ? figura.due(stato().theta * 180 / Math.PI) + '°' : '—'
    },
    disegna(c) {
      const { r, L, theta } = stato(), rx = r * u, ry = rx / 6, h = y - m * u, X = x + rx;
      const trattoDa = (a, b, d, e, colore, sp = 1.4) => {
        c.strokeStyle = colore; c.lineWidth = sp; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke();
      };
      function scrivi(s, a, b, colore = bianco, simbolo = false) {
        c.fillStyle = colore; c.font = simbolo ? 'italic 25px KaTeX_Math,serif' : '18px Ghiaccio,sans-serif';
        c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(s, a, b);
      }
      c.save();
      c.lineCap = 'round';
      // Tacche a distanza di una hbar. La scala rimane la stessa anche cambiando l.
      trattoDa(xm, y - l * u, xm, y + l * u, tratto);
      scrivi('m', xm, y - l * u - 31, rosa, true);
      for (let k = -l; k <= l; ++k) {
        const q = y - k * u;
        trattoDa(xm - 5, q, xm + 5, q, voce);
        scrivi(String(k).replace('-', '−'), xm - 29, q + 1, k === m ? rosa : voce);
      }
      scrivi('l', xl - 32, yl, azzurro, true);
      trattoDa(xl, yl, xl + 3 * passo, yl, tratto);
      for (let k = 0; k <= 3; ++k) {
        const a = xl + passo * k;
        trattoDa(a, yl - 5, a, yl + 5, voce);
        scrivi(k, a, yl + 24, k === l ? azzurro : voce);
      }
      // Asse, proiezione e semicerchio dei punti alla distanza |L| dall'origine.
      trattoDa(x, 12, x, 2 * y - 5, voce);
      trattoDa(x - 4, 21, x, 12, voce); trattoDa(x + 4, 21, x, 12, voce);
      scrivi('z', x + 17, 15, bianco, true);
      c.setLineDash([4, 5]);
      trattoDa(xm + 12, h, X, h, rosa);
      if (l) {
        c.beginPath(); c.arc(x, y, u * L, -Math.PI / 2, Math.PI / 2); c.strokeStyle = tratto; c.stroke();
        c.beginPath(); c.ellipse(x, h, rx, ry, 0, Math.PI, 2 * Math.PI); c.strokeStyle = azzurro; c.stroke();
        c.setLineDash([]);
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, h);
        c.ellipse(x, h, rx, ry, 0, 0, Math.PI, m < 0); c.closePath();
        c.fillStyle = 'rgba(143,208,255,.13)'; c.fill();
        c.beginPath(); c.ellipse(x, h, rx, ry, 0, 0, Math.PI); c.stroke();
        trattoDa(x, y, x - rx, h, azzurro);
        trattoDa(x, y, x, h, rosa, 3.2);
        // L'angolo parte sempre da +z, anche nel semispazio inferiore.
        const a = -Math.PI / 2, rad = Math.min(u * L * .5, 37);
        c.beginPath(); c.arc(x, y, rad, a, a + theta);
        c.strokeStyle = bianco; c.lineWidth = 1.8; c.stroke();
        trattoDa(x, y, X, h, azzurro, 3.2);
        for (const lato of [-.4, .4]) {
          trattoDa(X, h, X - 11 * Math.sin(theta + lato), h + 11 * Math.cos(theta + lato), azzurro, 2.7);
        }
      }
      c.fillStyle = bianco; c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  });
  window.prove = { cono, stato };
})();
