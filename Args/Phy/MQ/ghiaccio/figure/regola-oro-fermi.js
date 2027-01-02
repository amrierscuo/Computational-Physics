// Nei rapporti si semplifica 2π/ℏ. Il canale b resta aperto e fisso.
(() => {
  const tasso = (g, r) => g * g * r, parita = g => 1 / (g * g);
  const { bianco, voce, tratto } = figura.colori, rosa = '#ffafba', gelo = '#9bdeff';
  const regola = v => Math.round(Math.max(0, Math.min(2, v)) * 100) / 100;
  let g = 1.25, r = .9, sx, base, u, v;
  const X = () => sx + g * u, Y = () => base - r * v;
  figura('fermi', {
    misura(W, H) {
      u = Math.min(284, (W - 128) / 2);
      sx = W / 2 - u + 24; base = H - 83; v = (base - 44) / 2;
    },
    prese: {
      legame: { asse: 'x', valore: () => g, passo: .05, metti: z => g = regola(z), scala: () => u, dove: () => [X(), base + 39] },
      densita: { asse: 'y', valore: () => r, passo: .05, metti: z => r = regola(z), scala: () => -v, dove: () => [sx - 49, Y()] }
    },
    scegli([a, b]) { g = regola(a); r = regola(b) },
    numeri: { ng: () => figura.due(g), nr: () => figura.due(r), nw: () => tasso(g, r) },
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
      const dx = sx + 2 * u, top = base - 2 * v;
      // Nelle due regioni prevalgono canali diversi. Il confine soddisfa g² r = 1.
      c.fillStyle = 'rgba(144,210,255,.07)'; c.fillRect(sx, top, 2 * u, 2 * v);
      c.beginPath();
      for (let k = 0; k <= 320; ++k) {
        const a = Math.SQRT1_2 + (2 - Math.SQRT1_2) * k / 320;
        c.lineTo(sx + a * u, base - v * parita(a));
      }
      c.lineWidth = 2.4; c.strokeStyle = bianco; c.stroke();
      c.lineTo(dx, top); c.closePath(); c.fillStyle = 'rgba(255,136,157,.18)'; c.fill();
      linea(sx, top, dx, top, tratto); linea(dx, top, dx, base, tratto);
      linea(sx, top, sx, base); linea(sx, base, dx, base);
      linea(sx - 49, top, sx - 49, base, tratto, 2); linea(sx, base + 39, dx, base + 39, tratto, 2);
      for (let k = 0; k <= 2; k++) {
        const a = sx + k * u, b = base - k * v;
        linea(a, base + 34, a, base + 44); linea(sx - 54, b, sx - 44, b);
        testo(k, a, base + 17, voce); testo(k, sx - 19, b, voce);
      }
      // Indici a e b come in pagina, anche nei nomi degli assi.
      const pedice = (s, x, y, colore) => {
        testo(s, x, y, colore); testo('a', x + 12, y + 6, colore);
      };
      const rapporto = (s, x, y) => {
        pedice(s, x - 31, y - 2); testo('/', x, y);
        testo(s, x + 19, y - 2); testo('b', x + 31, y + 4);
      };
      rapporto('ρ', sx - 23, top - 26);
      testo('|g', sx + u - 41, base + 63); testo('a', sx + u - 26, base + 69); testo('| / |g', sx + u + 5, base + 63); testo('b', sx + u + 33, base + 69); testo('|', sx + u + 46, base + 63);
      const segno = (x, y, s, colore) => {
        pedice('W', x - 33, y - 2, colore); testo(s, x, y, colore);
        testo('W', x + 21, y - 2, colore); testo('b', x + 34, y + 4, colore);
      };
      segno(sx + .52 * u, base - .48 * v, '<', gelo);
      segno(sx + 1.45 * u, base - 1.56 * v, '>', rosa);
      const a = X(), b = Y();
      c.setLineDash([3, 5]); linea(sx - 38, b, a, b, voce); linea(a, base + 29, a, b, voce); c.setLineDash([]);
      punto(a, b, '#0e0b12', 9); punto(a, b, tasso(g, r) === 1 ? bianco : tasso(g, r) > 1 ? rosa : gelo, 6);
      c.restore();
    }
  });
  window.prove = { tasso, parita, stato: () => ({ g, r, rapporto: tasso(g, r) }) };
})();
