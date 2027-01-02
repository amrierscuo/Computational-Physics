// Dominio dell'integrale di Dyson, in unità del tempo finale t.
(() => {
  const { bianco, voce, tratto } = figura.colori, prima = '#a4ddfc', dopo = '#ffafba';
  const limite = document.querySelector('#dyson .secondo');
  const tempi = (a, b) => {
    const t1 = Math.min(1, Math.max(0, a));
    return { t1, t2: Math.min(t1, Math.max(0, b)) };
  };
  let s = tempi(.75, .3), x, y, lato;
  const arrotonda = v => Math.round(100 * v) / 100;
  const X = () => x + lato * s.t1, Y = () => y - lato * s.t2;
  figura('dyson', {
    misura(W, H) {
      lato = Math.min(W - 130, H - 115);
      x = (W - lato) / 2 + 17; y = (H + lato) / 2 - 13;
    },
    prese: {
      primo: { asse: 'x', valore: () => s.t1, passo: .02, scala: () => lato, dove: () => [X(), y + 42],
        metti(v) { s = tempi(arrotonda(v), s.t2) } },
      secondo: { asse: 'y', valore: () => s.t2, passo: .02, scala: () => -lato, dove: () => [x - 44, Y()],
        metti(v) { s = tempi(s.t1, arrotonda(v)) } }
    },
    dopo() { limite.setAttribute('aria-valuemax', s.t1); limite.setAttribute('aria-disabled', String(s.t1 === 0)) },
    numeri: { nt1: () => figura.due(s.t1), nt2: () => figura.due(s.t2) },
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
      const a = X(), b = Y(), fine = x + lato, cima = y - lato, h = y - lato * s.t1;
      c.beginPath(); c.moveTo(x, y); c.lineTo(fine, y); c.lineTo(fine, cima); c.closePath();
      c.fillStyle = 'rgba(255,154,169,.16)'; c.fill();
      linea(x, cima, fine, cima, tratto); linea(fine, cima, fine, y, voce);
      linea(x, y, fine, cima, dopo, 2.2); linea(x, y, fine, y); linea(x, cima, x, y);
      c.translate(x + lato * .32, y - lato * .68); c.rotate(-Math.PI / 4);
      testo('t₂ > t₁', 0, 0, voce); c.restore(); c.save();
      linea(x - 44, y, x - 44, cima, tratto); linea(x, y + 42, fine, y + 42, tratto);
      testo('t₂', x - 44, cima - 26, prima); testo('t₁', fine + 28, y + 42, dopo);
      testo('0', x - 13, y + 16, voce); testo('t', fine, y + 17, voce); testo('t', x - 15, cima, voce);
      c.setLineDash([4, 5]);
      linea(x - 34, b, a, b, prima); linea(a, y + 32, a, y, dopo);
      c.setLineDash([]);
      linea(a, y, a, h, prima, 3.5);
      punto(a, h, dopo, 4); punto(a, b, bianco, 6);
      c.restore();
    }
  });
  window.prove = { tempi, stato: () => s };
})();
