// x = ωfi/ω, n = ωT/(2π). Ogni curva è |D_T(Δ)/T|², senza elementi di matrice.
(() => {
  function finestra(cicli) {
    if (cicli === 0) return 1;
    // Si può togliere un numero intero di semiperiodi nel seno al quadrato.
    const resto = cicli - Math.round(cicli);
    return (Math.sin(Math.PI * resto) / (Math.PI * cicli)) ** 2;
  }
  function canali(x, n) {
    return { emissione: finestra(n * (x + 1)), assorbimento: finestra(n * (x - 1)) };
  }
  function zeri(s, n) {
    return [s - 1 / n, s + 1 / n];
  }

  const el = id => document.getElementById(id);
  const { bianco, voce, tratto, riga } = figura.colori;
  const rosa = '#ffb5be';
  let x = 1, n = 2, centro, passo, ampiezza, inizio, semilivello;
  const alto = 116, base = 247, gap = 293, durata = 352;
  const X = v => centro + v * passo, Y = v => base - v * (base - alto);
  const limita = (v, min, max) => Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  const misura = (id, x, y) => {
    el(id).style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
  };
  const lettura = v => v < 1e-28 ? figura.num(0) : figura.num(v);

  figura('risonanza', {
    misura(w) {
      centro = w / 2;
      ampiezza = Math.min(1140, w - 112);
      inizio = centro - ampiezza / 2;
      passo = ampiezza / 4;
      semilivello = Math.min(87, passo * .4);
      for (const [nome, s] of [['em', -1], ['as', 1]]) {
        misura(nome + 'A', X(s) - semilivello - 19, 21);
        misura(nome + 'B', X(s) - semilivello - 19, 84);
        misura(nome + 'Q', X(s) + 27, 52);
      }
      misura('meno', X(-1), base + 19);
      misura('centro', centro, base + 19);
      misura('piu', X(1), base + 19);
      misura('massimo', inizio - 20, alto);
      misura('scalaGap', inizio - 33, gap);
      misura('scalaT', inizio - 33, durata);
    },
    prese: {
      gap: { asse: 'x', valore: () => x, metti: v => x = limita(v, -2, 2),
        scala: () => passo, passo: .05, dove: () => [X(x), gap] },
      durata: { asse: 'x', valore: () => n, metti: v => n = limita(v, 1, 6),
        scala: () => ampiezza / 5, passo: .1, dove: () => [inizio + (n - 1) * ampiezza / 5, durata] }
    },
    numeri: {
      nGap: () => figura.due(x), nT: () => figura.due(n),
      nEm: () => lettura(canali(x, n).emissione), nAs: () => lettura(canali(x, n).assorbimento)
    },
    scegli([s]) { x = s },
    disegna(c) {
      function linea(x0, y0, x1, y1, tinta, sp = 1.4) {
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
        c.strokeStyle = tinta; c.lineWidth = sp; c.stroke();
      }
      function livelli(s, tinta) {
        const a = X(s);
        const partenza = s > 0 ? 84 : 21, arrivo = s > 0 ? 21 : 84;
        for (const y of [21, 84]) linea(a - semilivello, y, a + semilivello, y, tinta, 2.2);
        linea(a, partenza, a, arrivo, tinta, 2);
        for (const k of [-1, 1]) linea(a, arrivo, a + k * 6, arrivo + s * 10, tinta, 2);
      }
      c.lineCap = c.lineJoin = 'round';
      livelli(-1, rosa);
      livelli(1, bianco);
      linea(X(-2), base, X(2), base, riga);
      c.setLineDash([3, 6]);
      linea(X(-2), alto, X(2), alto, tratto);
      for (const s of [-1, 0, 1]) linea(X(s), alto, X(s), base, tratto);
      c.setLineDash([]);

      // Il campionamento passa esattamente per entrambi i massimi.
      const k = Math.max(100, Math.ceil(passo * 2));
      function curva(s, tinta) {
        c.beginPath();
        for (let i = -2 * k; i <= 2 * k; i++) {
          const v = i / k;
          c.lineTo(X(v), Y(finestra(n * (v - s))));
        }
        c.strokeStyle = tinta; c.lineWidth = 2.4; c.stroke();
        c.lineTo(X(2), base); c.lineTo(X(-2), base); c.closePath();
        c.fillStyle = tinta; c.globalAlpha = .085; c.fill(); c.globalAlpha = 1;
      }
      curva(-1, rosa);
      curva(1, bianco);
      // I due primi zeri di ogni componente delimitano una larghezza 4π/T.
      for (const s of [-1, 1]) {
        const [l, r] = zeri(s, n).map(X), tinta = s < 0 ? rosa : bianco;
        const y = alto + 32, a = Math.min(5, (r - l) / 5);
        c.save(); c.globalAlpha = .77;
        c.setLineDash([3, 5]);
        for (const z of [l, r]) linea(z, y, z, base, tinta, 1.1);
        c.setLineDash([]);
        linea(l, y, r, y, tinta);
        for (const d of [-1, 1]) {
          linea(l, y, l + a, y + d * a, tinta);
          linea(r, y, r - a, y + d * a, tinta);
        }
        c.restore();
      }
      linea(X(x), alto - 6, X(x), base, voce, 1.2);
      const { emissione, assorbimento } = canali(x, n);
      function punto(v, tinta, r) {
        c.beginPath(); c.arc(X(x), Y(v), r, 0, 2 * Math.PI);
        c.fillStyle = '#0e0b12'; c.fill();
        c.lineWidth = 2.5; c.strokeStyle = tinta; c.stroke();
      }
      punto(emissione, rosa, Math.abs(emissione - assorbimento) < .09 ? 8 : 5);
      punto(assorbimento, bianco, 4.5);

      for (const [y, divisioni] of [[gap, 4], [durata, 5]]) {
        linea(X(-2), y, X(2), y, riga);
        for (let j = 0; j <= divisioni; j++) {
          const a = inizio + j * ampiezza / divisioni;
          linea(a, y - 5, a, y + 5, voce);
        }
      }
    }
  });
  window.prove = { finestra, canali, zeri, stato: () => ({ x, n }) };
})();
