// Energia in unità di hbar/T0. Il livello k è a k*pi/8, gli zeri a ±2*pi/T.
(() => {
  const pi = Math.PI, { bianco, voce, tratto } = figura.colori, rosa = '#ffafba', gelo = '#9bdeff';
  function kernel(T, e) {
    const z = e * T / 2;
    return z === 0 ? T * T : (T * Math.sin(z) / z) ** 2;
  }
  function griglia(T) {
    const livelli = [];
    for (let k = -24; k <= 24; ++k) {
      const e = pi * k / 8;
      // T sul cursore procede per centesimi. Escludere gli zeri anche in caso di coincidenza.
      livelli.push({ k, e, y: kernel(T, e), dentro: Math.abs(k) * T < 16 - 1e-12 });
    }
    return { livelli, N: livelli.filter(a => a.dentro).length, area: 2 * pi * T, zero: 2 * pi / T };
  }
  let T = 2.4, dati = griglia(T), sx, w, base;
  figura('continuo', {
    misura(W, H) {
      w = Math.min(868, W - 100); sx = (W - w) / 2; base = H - 115;
    },
    prese: { durata: { asse: 'x', valore: () => T, passo: .05, scala: () => w / 2, dove: () => [sx + w * (T - 1) / 2, base + 66],
      metti(t) { T = Math.round(100 * Math.min(3, Math.max(1, t))) / 100; dati = griglia(T) } } },
    numeri: {
      ndurata: () => figura.due(T), nstati: () => String(dati.N),
      nalto: () => figura.due(kernel(T, 0)), narea: () => figura.due(dati.area / (2 * pi))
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
      const centro = sx + w / 2, dx = sx + w, unita = w / (6 * pi), v = (base - 42) / 9;
      const X = e => centro + unita * e, Y = k => base - k * v;
      linea(sx, base, dx, base); testo('ΔE', dx + 23, base, voce);
      for (const k of [1, 4, 9]) {
        c.setLineDash([3, 5]); linea(sx, Y(k), dx, Y(k), tratto); c.setLineDash([]);
        testo(k, sx - 19, Y(k), voce);
      }
      testo('K', sx, 16); testo('T', sx + 12, 21); testo('/ T₀²', sx + 44, 16);
      // Stessa scala per tutte le durate. Le aste rappresentano i singoli livelli.
      for (const a of dati.livelli) {
        const x = X(a.e);
        linea(x, base, x, Y(a.y), a.dentro ? gelo : voce, 1.6);
        linea(x, base + 4, x, base + 12, a.dentro ? gelo : tratto, 2);
      }
      c.beginPath();
      for (let k = -720; k <= 720; k++) {
        const e = k * pi / 240;
        c.lineTo(X(e), Y(kernel(T, e)));
      }
      c.strokeStyle = rosa; c.lineWidth = 2.6; c.stroke();
      for (const segno of [-1, 1]) {
        const x = X(segno * dati.zero);
        punto(x, base, bianco);
        testo((segno < 0 ? '−' : '+') + '2πℏ/T', centro + segno * Math.max(46, unita * dati.zero + 9), base + 30);
      }
      testo('0', centro, base + 30, voce);
      linea(sx, base + 66, dx, base + 66, tratto, 2);
      for (let k = 1; k <= 3; ++k) {
        const x = sx + w * (k - 1) / 2;
        linea(x, base + 61, x, base + 71);
        testo(k, x, base + 90);
      }
      c.restore();
    }
  });
  window.prove = { kernel, griglia, stato: () => ({ T, N: dati.N }) };
})();
