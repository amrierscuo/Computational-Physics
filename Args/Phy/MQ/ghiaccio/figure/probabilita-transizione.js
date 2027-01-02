// Integrale da 0 a u di exp(2 pi i x v) dv, con u=t/T, x=omega_fi T/(2 pi).
(() => {
  function impulso(x, u = 1) {
    const a = Math.PI * x * u;
    const modulo = !a ? u : Number.isInteger(x * u) ? 0 : u * Math.sin(a) / a;
    return { re: modulo * Math.cos(a), im: modulo * Math.sin(a), P: modulo ** 2 };
  }
  const { bianco, voce, tratto } = figura.colori, rosa = '#ffabb9', gelo = '#9bdeff';
  let x = .65, centro, passo, base, largo;
  const metti = v => x = Math.max(-3, Math.min(3, Math.round(100 * v) / 100));
  figura('impulso', {
    misura(W, H) {
      largo = W >= 700;
      centro = W * (largo ? .66 : .5);
      passo = (largo ? Math.min(W * .6, 660) : W - 80) / 6;
      base = H - 82;
    },
    prese: { fase: { asse: 'x', valore: () => x, passo: .05, metti, scala: () => passo, dove: () => [centro + x * passo, base + 27] } },
    scegli([v]) { metti(v) },
    numeri: { nfase: () => figura.due(x), nprob: () => impulso(x).P },
    disegna(c, W, H) {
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
      // Il tracciato azzurro mostra la somma parziale, la corda è la somma finale.
      const R = largo ? Math.min(H * .52, W * .17) : H * .25;
      const X = (largo ? W * .17 : W / 2) - R * .36, Y = H * (largo ? .46 : .233);
      linea(X - R * .38, Y, X + R * 1.1, Y, tratto);
      linea(X, Y - .74 * R, X, Y + .74 * R, tratto);
      testo('Im', X - 21, Y - R * .68, voce); testo('Re', X + R * 1.1, Y + 18, voce);
      linea(X + R, Y - 5, X + R, Y + 5);
      testo('1', X + R, Y - 18, voce);
      c.beginPath();
      for (let k = 0; k <= 300; ++k) {
        const a = impulso(x, k / 300);
        c.lineTo(X + R * a.re, Y - R * a.im);
      }
      c.strokeStyle = gelo; c.lineWidth = 2.4; c.stroke();
      const f = impulso(x), tx = X + R * f.re, ty = Y - R * f.im, ang = Math.atan2(-f.im, f.re);
      linea(X, Y, tx, ty, rosa, 3.2);
      const punta = Math.min(12, Math.sqrt(f.P) * R * .55);
      for (const a of [ang - .43, ang + .43]) linea(tx, ty, tx - punta * Math.cos(a), ty - punta * Math.sin(a), rosa, 3);
      punto(X, Y);
      const A = centro - 3 * passo, B = centro + 3 * passo, h = H * (largo ? .58 : .265);
      linea(A, base + 27, B, base + 27, tratto); linea(A, base, B, base); linea(centro, base, centro, base - h, tratto);
      testo('1', A - 15, base - h, voce);
      c.setLineDash([3, 5]); linea(A, base - h, B, base - h, tratto); c.setLineDash([]);
      testo('P / Pᵣᵢₛ', A + 43, base - h - 18);
      for (let k = -3; k <= 3; ++k) {
        const a = centro + k * passo;
        linea(a, base + 22, a, base + 32);
        testo(String(k).replace('-', '−'), a, base + 52, voce);
      }
      c.beginPath();
      for (let k = -600; k <= 600; ++k) c.lineTo(centro + passo * k / 200, base - h * impulso(k / 200).P);
      c.strokeStyle = rosa; c.lineWidth = 2.7; c.stroke();
      const a = centro + x * passo, b = base - h * f.P;
      linea(a, base + 19, a, b, bianco, 1.6); punto(a, b);
      c.restore();
    }
  });
  window.prove = { impulso, stato: () => ({ x, ...impulso(x) }) };
})();
