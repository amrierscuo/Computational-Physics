// x = omega_fi T/(2 pi), n = omega T/(2 pi). Sommare le ampiezze prima del modulo quadro.
(() => {
  function finestra(x) {
    const a = Math.PI * x, s = x === 0 ? 1 : Number.isInteger(x) ? 0 : Math.sin(a) / a;
    return [s * Math.cos(a), s * Math.sin(a)];
  }
  function risposta(x, n) {
    const [a, b] = finestra(x - n), [c, d] = finestra(x + n);
    return ((a + c) ** 2 + (b + d) ** 2) / 4;
  }
  const { bianco, voce, tratto } = figura.colori, blu = '#9bdeff', rosa = '#ffafba';
  let n = 1.5, sx, u, base;
  figura('coseno', {
    misura(W, H) {
      u = Math.min(880, W - 108); sx = (W - u) / 2 + 11; base = H - 48;
    },
    prese: { onde: { asse: 'x', valore: () => n, passo: .05, metti: v => n = Math.min(3, Math.max(0, Math.round(v * 100) / 100)),
      scala: () => u / 3, dove: () => [sx + n * u / 3, base] } },
    numeri: { ngiri: () => figura.due(n) },
    disegna(c, W, H) {
      c.save();
      const linea = (x, y, X, Y, colore = voce, sp = 1.2) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      };
      const testo = (s, x, y, colore = bianco) => {
        c.fillStyle = colore; c.font = '19px Ghiaccio, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
      };
      const dx = sx + u, centro = sx + u / 2, h = H * .118, y = 24 + h;
      linea(sx, y, dx, y, tratto); linea(sx, y - h, sx, y + h, tratto);
      testo('1', sx - 20, y - h, voce); testo('−1', sx - 20, y + h, voce);
      testo('0', sx - 20, y, voce); testo('T', dx + 18, y);
      c.beginPath(); c.moveTo(sx, y);
      for (let k = 0; k <= 800; ++k) c.lineTo(sx + k * u / 800, y - h * Math.cos(2 * Math.PI * n * k / 800));
      c.lineTo(dx, y); c.strokeStyle = blu; c.lineWidth = 2.5; c.stroke();
      // Stessa scala orizzontale per tutti i valori di n. L'ordinata porta il valore di riferimento.
      const b = base - 52, altezza = b - y - h - 48, dati = [];
      for (let k = -500; k <= 500; ++k) dati.push(risposta(k / 100, n));
      const max = Math.max(.25, Math.ceil(Math.max(...dati) * 4) / 4);
      testo('P / P₀', sx - 15, b - altezza - 22, rosa);
      testo(figura.due(max), sx - 31, b - altezza, voce);
      linea(sx, b, dx, b); c.setLineDash([3, 5]); linea(sx, b - altezza, dx, b - altezza, tratto);
      for (const segno of [-1, 1]) {
        const a = centro + segno * n * u / 10;
        linea(a, b, a, b - altezza, voce);
        if (n * u / 10 > 19) testo(segno < 0 ? '−ω' : '+ω', a, b - altezza - 15);
      }
      c.setLineDash([]); c.beginPath();
      dati.forEach((v, k) => c.lineTo(sx + u * k / 1000, b - altezza * v / max));
      c.lineWidth = 2.6; c.strokeStyle = rosa; c.stroke();
      testo('−10π/T', sx, b + 18, voce); testo('10π/T', dx, b + 18, voce); testo('ω', centro - 6, b + 18); testo('fi', centro + 8, b + 23);
      linea(sx, base, dx, base, tratto, 2);
      for (let k = 0; k <= 3; ++k) {
        const a = sx + u * k / 3;
        linea(a, base - 5, a, base + 5);
        testo(k, a, base + 24);
      }
      c.restore();
    }
  });
  window.prove = { finestra, risposta, stato: () => ({ n }) };
})();
