// t in microsecondi, tassi in 10^6 s^-1, E-E0 in hbar/microsecondo.
// La Lorentziana è una densità per unità di questa ascissa. L'area è uno anche cambiando W.
(() => {
  function canali(w1, w2) {
    const W = w1 + w2, tau = 1 / W, gamma = W, g = gamma / 2;
    return {
      W, tau, gamma, B1: w1 / W, B2: w2 / W,
      P: t => Math.exp(-t / tau),
      L: dE => g / (Math.PI * (dE * dE + g * g))
    };
  }
  const { bianco, voce, tratto } = figura.colori, tempo = '#a4ddfc', energia = '#ffafba';
  const w1 = 3, max = 6, riferimento = canali(w1, 0).L(0);
  const presa = document.querySelector('#vita .canale');
  let w2, s, origine, passo, base;
  function metti(v) {
    w2 = Math.round(Math.max(0, Math.min(max, v)) * 10) / 10;
    s = canali(w1, w2);
  }
  metti(1);
  const posizione = () => origine + passo * s.W;
  // Anche quando si arrotondano i due rapporti a due decimali, la loro somma resta uno.
  const centesimi = () => Math.round(100 * s.B1);
  figura('vita', {
    misura(W, H) {
      passo = Math.min(640, W - 76) / (w1 + max);
      origine = (W - passo * (w1 + max)) / 2;
      base = H - 29;
    },
    prese: {
      canale: { asse: 'x', valore: () => w2, passo: .1, metti, scala: () => passo, dove: () => [posizione(), base] }
    },
    scegli([v]) { metti(v) },
    numeri: {
      nTau: () => figura.due(1000 * s.tau), nG: () => figura.due(s.gamma),
      nB1: () => figura.due(centesimi() / 100), nB2: () => figura.due((100 - centesimi()) / 100)
    },
    dopo() { presa.setAttribute('aria-valuetext', figura.due(w2) + ' × 10⁶ s⁻¹') },
    disegna(c, W, H) {
      c.save();
      const fianco = W >= 760, totale = Math.min(1120, W), margine = (W - totale) / 2;
      const colonna = fianco ? (totale - 28) / 2 : totale;
      const riga = (H - 84) / (fianco ? 1 : 2), altezza = riga - 63;
      const sin = margine + 48, larghezza = colonna - 84;
      const dx = fianco ? sin + colonna + 28 : sin;
      const yT = riga - 29, yE = fianco ? yT : 2 * riga - 29;
      const x0 = dx + larghezza / 2;
      const testo = (str, x, y, colore = bianco, font = '19px Ghiaccio, sans-serif') => {
        c.fillStyle = colore; c.font = font;
        c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(str, x, y);
      };
      const lettera = 'italic 23px KaTeX_Math, serif';
      function linea(x, y, X, Y, colore = voce, sp = 1.2) {
        c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y);
        c.strokeStyle = colore; c.lineWidth = sp; c.stroke();
      }
      function punto(x, y, colore) {
        c.beginPath(); c.arc(x, y, 4, 0, 2 * Math.PI); c.fillStyle = colore; c.fill();
      }
      function assi(x, y, nome, variabile) {
        linea(x, y - altezza - 4, x, y);
        linea(x, y, x + larghezza, y);
        testo(nome, x + 8, y - altezza - 19, bianco, 'italic 21px Ghiaccio, serif');
        testo(variabile, x + larghezza + 16, y, bianco, lettera);
      }
      function curva(x, y, f, colore) {
        // Un numero pari di intervalli mantiene il campione E0 proprio sul massimo.
        const n = Math.ceil(larghezza) * 2;
        c.beginPath();
        for (let i = 0; i <= n; ++i) {
          const u = i / n;
          c.lineTo(x + larghezza * u, y - altezza * f(u));
        }
        c.strokeStyle = colore; c.lineWidth = 2.8; c.stroke();
        c.lineTo(x + larghezza, y); c.lineTo(x, y); c.closePath();
        c.globalAlpha = .09; c.fillStyle = colore; c.fill(); c.globalAlpha = 1;
      }
      // Da zero a 1 microsecondo. L'intersezione con 1/e dà la vita media.
      assi(sin, yT, 'Pᵢ(t)', 't');
      const xt = sin + larghezza * s.tau, yt = yT - altezza * s.P(s.tau);
      testo('1', sin - 17, yT - altezza, voce);
      testo('1/e', sin - 24, yt, voce);
      testo('0', sin, yT + 17, voce);
      c.setLineDash([4, 4]);
      linea(sin, yt, xt, yt, tempo); linea(xt, yt, xt, yT, tempo);
      c.setLineDash([]);
      curva(sin, yT, s.P, tempo);
      punto(xt, yt, bianco);
      testo('τ', xt, yT + 17, tempo, lettera);

      // Da −12 a +12 attorno a E0, con scala verticale fissa. Si misura la larghezza a metà altezza.
      assi(dx, yE, 'L(E)', 'E');
      curva(dx, yE, u => s.L((u - .5) * 24) / riferimento, energia);
      const picco = altezza * s.L(0) / riferimento, ym = yE - picco / 2;
      const mezzo = larghezza * s.gamma / 48, a = x0 - mezzo, b = x0 + mezzo;
      c.setLineDash([4, 4]); linea(x0, yE, x0, yE - picco, voce); c.setLineDash([]);
      testo('E₀', x0, yE + 17, voce, 'italic 20px Ghiaccio, serif');
      linea(a, ym, b, ym, bianco, 2);
      punto(a, ym, bianco); punto(b, ym, bianco);
      linea(b + 8, ym, b + 24, ym, voce);
      testo('Γ', b + 39, ym, bianco, '23px KaTeX_Main, serif');

      // Un segmento per ogni tasso parziale. Solo l'estremo del secondo si sposta.
      const limite = origine + passo * w1, fine = W - origine, x = posizione();
      linea(origine, base, fine, base, tratto, 2);
      for (let k = 0; k <= max; ++k) {
        const p = limite + k * passo;
        linea(p, base - 5, p, base + 5);
      }
      linea(origine, base, limite - 2, base, voce, 5);
      if (w2) linea(limite, base, x, base, energia, 5);
      testo('W₁', (origine + limite) / 2, base - 28, voce, 'italic 21px Ghiaccio, serif');
      const valore = 'W₂ = ' + figura.due(w2) + ' × 10⁶ s⁻¹';
      c.font = '19px Ghiaccio, sans-serif';
      const semi = c.measureText(valore).width / 2;
      testo(valore, Math.min(W - semi - 14, Math.max(limite - 12 + semi, x)), base - 28, energia);
      c.restore();
    }
  });
  window.prove = { canali, stato: () => ({ w1, w2, ...s }) };
})();
