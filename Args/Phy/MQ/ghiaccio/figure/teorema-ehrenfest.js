// A Gaussian packet of center mu and width s in V = x^4 (lambda = 1) or V = x^2/2 (m omega^2 = 1). Exact: <F> = -4 (mu^3 + 3 mu s^2), or -mu. The third central moment of a Gaussian is zero.
(() => {
  const V = (x, n) => n === 4 ? x ** 4 : x * x / 2, F = (x, n) => n === 4 ? -4 * x ** 3 : -x, media = (m, s, n) => n === 4 ? -4 * (m ** 3 + 3 * m * s * s) : -m;
  const el = i => document.getElementById(i), { bianco, riga, voce, tratto } = figura.colori, ambra = '#ffc890', lim = (v, a, b) => Math.max(a, Math.min(b, Math.round(v * 100) / 100));
  let n = 4, mu = 1, s = .45, W, u, c0; const base = 214, yF = 254, yM = 290, yS = 340, X = x => c0 + x * u, kV = () => n === 4 ? 30 : 110, kF = () => u * (n === 4 ? .07 : .75), metti = (id, x, y) => { el(id).style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)` };
  const passo = () => 2.6 * u / .5, xS = v => c0 - 1.3 * u + (v - .1) * passo();
  figura('media', {
    misura(w) { W = w; c0 = w / 2; u = Math.min(150, (w - 84) / 3.9) },
    prese: {
      centro: { asse: 'x', valore: () => mu, metti: v => { mu = lim(v, -1.5, 1.5) }, scala: () => u, passo: .05, dove: () => [X(mu), base] },
      largo: { asse: 'x', valore: () => s, metti: v => { s = lim(v, .1, .6) }, scala: passo, passo: .01, dove: () => [xS(s), yS] }
    },
    numeri: { vS: () => mu ? figura.due(s / Math.abs(mu)) : '—', vR: () => mu ? figura.due(media(mu, s, n) / F(mu, n)) : '—' },
    dopo() { for (const b of el('media').querySelectorAll('.metti')) b.setAttribute('aria-pressed', String(+b.dataset.metti === n)) },
    scegli([k]) { n = k === 2 ? 2 : 4 },
    disegna(c) {
      const l = (x, y, X2, Y2, col, sp = 1.4) => { c.beginPath(); c.moveTo(x, y); c.lineTo(X2, Y2); c.strokeStyle = col; c.lineWidth = sp; c.stroke() };
      c.lineCap = c.lineJoin = 'round';
      l(X(-1.95), base, X(1.95), base, riga); c.setLineDash([3, 6]); l(X(mu), base, X(mu), yM + 12, tratto); c.setLineDash([]);
      c.save(); c.beginPath(); c.rect(0, 8, W, base - 7); c.clip(); c.beginPath(); for (let i = -195; i <= 195; i += 3) c.lineTo(X(i / 100), base - kV() * V(i / 100, n)); c.strokeStyle = voce; c.lineWidth = 2; c.stroke(); c.restore();
      c.beginPath(); for (let i = -120; i <= 120; i++) { const z = i / 30; c.lineTo(X(mu + z * s), base - 20 / s * Math.exp(-z * z / 2)) } c.strokeStyle = ambra; c.lineWidth = 2.6; c.stroke(); c.closePath(); c.fillStyle = ambra; c.globalAlpha = .14; c.fill(); c.globalAlpha = 1;
      for (const [f, y, col] of [[F(mu, n), yF, bianco], [media(mu, s, n), yM, ambra]]) { const d = f * kF(), a = X(mu), b = a + d, g = Math.sign(d); c.beginPath(); c.arc(a, y, 3, 0, 7); c.fillStyle = col; c.fill(); if (Math.abs(d) < 1) continue; l(a, y, b, y, col, 3); const h = Math.min(10, Math.abs(d)); l(b, y, b - g * h, y - h * .6, col, 3); l(b, y, b - g * h, y + h * .6, col, 3) }
      l(xS(.1), yS, xS(.6), yS, riga); for (const v of [.1, .2, .3, .4, .5, .6]) l(xS(v), yS - 5, xS(v), yS + 5, voce);
      const g = mu < 0 ? -1 : 1, bordo = x => Math.max(36, Math.min(W - 36, x)); metti('nF', bordo(X(mu) + g * 44), yF); metti('nM', bordo(X(mu) + g * 44), yM); metti('nX', X(mu) - g * 36, base + 18); metti('nS', xS(.1) - 32, yS); metti('nV', X(-g * 1.5) + g * 46, 24);
    }
  });
  window.prove = { V, F, media, stato: () => ({ n, mu, s }) };
})();
