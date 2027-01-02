// W = [d, g; g, -d]. Il segno di g cambia il mescolamento, non la separazione.
(() => {
  function doppietto(d, g) {
    const w = Math.hypot(d, g);
    return { piu: w, meno: -w, salto: 2 * w, angolo: w ? Math.atan2(g, d) / 2 : null };
  }
  const { bianco, voce, tratto } = figura.colori, sopra = '#ffb2b9', sotto = '#a4ddfc';
  const regola = (v, m) => Math.round(100 * Math.max(-m, Math.min(m, v))) / 100 || 0;
  let d = .5, g = .8, centro, y, u, v, sx, base;
  const stato = () => ({ d, g, ...doppietto(d, g) });
  figura('doppietto', {
    misura(W, H) {
      centro = W / 2 + 23; u = Math.min(179, (W - 144) / 4);
      y = (H - 85) / 2 + 8; v = (y - 19) / 2.5;
      sx = centro - 2 * u; base = H - 51;
    },
    prese: {
      diag: { asse: 'x', valore: () => d, passo: .05, metti: z => d = regola(z, 2), scala: () => u, dove: () => [centro + d * u, base] },
      acc: { asse: 'y', valore: () => g, passo: .05, metti: z => g = regola(z, 1.5), scala: () => -v, dove: () => [sx - 58, y - g * v] }
    },
    scegli([a, b]) { d = regola(a, 2); g = regola(b, 1.5) },
    numeri: {
      nd: () => figura.due(d), ng: () => figura.due(g),
      ns: () => figura.due(stato().salto),
      nt: () => stato().angolo === null ? '—' : figura.due(stato().angolo * 180 / Math.PI) + '°'
    },
    disegna(c) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };
      const punto = (x, y, colore = bianco, r = 4) => {
        c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = colore; c.fill();
      };
      const dx = centro + 2 * u, x = centro + d * u, amp = v * stato().piu;
      linea(sx, y, dx, y, tratto);
      linea(centro, y - 2.5 * v, centro, y + 2.5 * v, tratto);
      c.setLineDash([5, 6]);
      linea(sx, y - 2 * v, dx, y + 2 * v, voce);
      linea(sx, y + 2 * v, dx, y - 2 * v, voce);
      linea(x, y + amp, x, base - 9, tratto);
      c.setLineDash([]);
      for (const sign of [1, -1]) {
        const col = sign > 0 ? sopra : sotto;
        c.beginPath();
        for (let k = -240; k <= 240; ++k) {
          const a = k / 120;
          c.lineTo(centro + u * a, y - sign * v * doppietto(a, g).piu);
        }
        c.strokeStyle = col; c.lineWidth = 2.8; c.stroke();
        testo(sign > 0 ? 'w₊' : 'w₋', dx + 23, y - sign * v * doppietto(2, g).piu, col);
      }
      linea(x, y - amp, x, y + amp, bianco, 1.8);
      punto(x, y - amp, sopra, 5); punto(x, y + amp, sotto, 5);
      if (!amp) punto(x, y, bianco, 5);
      linea(sx - 58, y - 1.5 * v, sx - 58, y + 1.5 * v, voce);
      testo('g', sx - 58, y - 1.5 * v - 25);
      for (const k of [-1, 0, 1]) {
        const b = y - k * v;
        linea(sx - 63, b, sx - 53, b);
        testo(String(k).replace('-', '−'), sx - 28, b, voce);
      }
      linea(sx, base, dx, base, voce); testo('δ', dx + 24, base);
      for (let k = -2; k <= 2; k++) {
        const a = centro + k * u;
        linea(a, base - 5, a, base + 5);
        testo(String(k).replace('-', '−'), a, base + 25, voce);
      }
      c.restore();
    }
  });
  window.prove = { doppietto, stato };
})();
