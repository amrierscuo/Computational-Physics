// The rectangular barrier, exact: hbar^2/2m = 1, incident amplitude A = 1, barrier from 0 to L.  Nothing is fitted: the four matching conditions of the page give B, C, D, F.
(() => { const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], ex = t => [Math.cos(t), Math.sin(t)], add = (a, b) => [a[0] + b[0], a[1] + b[1]], div = (a, b) => { const n = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n] }, m2 = a => a[0] * a[0] + a[1] * a[1];
  function risolvi(E, V, L) {
    // Propagate the value and derivative at x=L back through the barrier.
    // sinh(s*x)/s and sin(s*x)/s both tend to x at the threshold.
    const k = Math.sqrt(E), d = V-E, sotto = d >= 0, s = Math.sqrt(Math.abs(d));
    const c = sotto ? x => Math.cosh(s*x) : x => Math.cos(s*x);
    const f = s === 0 ? x => x : sotto ? x => Math.sinh(s*x)/s : x => Math.sin(s*x)/s;
    const Z = div([1,0], [c(L), (d-E)*f(L)/(2*k)]);
    const F = mul(Z, ex(-k*L)), B = mul(Z, [0, -V*f(L)/(2*k)]);
    function psi(x) {
      if(x<0) return add(ex(k*x),mul(B,ex(-k*x)));
      if(x>L) return mul(F,ex(k*x));
      return mul(Z,[c(x-L), k*f(x-L)]);
    }
    return { k, s, sotto, T:m2(F), R:m2(B), psi };
  }
  function formula(E, V, L) {
    if(E === V) return 1/(1+V*L*L/4);
    const w = Math.sqrt(Math.abs(V-E))*L;
    const a = E<V ? Math.sinh(w) : Math.sin(w);
    return 1/(1+V*V*a*a/(4*E*Math.abs(V-E)));
  }
  const { bianco, riga, velo, tratto } = figura.colori, lim = (v, a, b) => Math.max(a, Math.min(b, v)), $ = s => F.el.querySelector(s); let E = .62, V = 1, L = 2.4, w = 0, U = 26, x0 = 0, y0 = 0, hV = 0, sol, F;
  const dentro = new Image; dentro.src = figura.qui + 'dentro04.webp'; dentro.onload = () => F && F.disegna();
  const o = { moto: true, misura(W, H) { w = W; U = Math.max(15, Math.min(28, W / 46)); x0 = W * (W < 720 ? .4 : .46); y0 = H - 26; hV = H * .5; sol = risolvi(E, V, L) },
    numeri: { nT: () => (sol = risolvi(E, V, L)).T, nR: () => sol.R, nK: () => figura.due(sol.s * L), nE: () => figura.due(E / V) }, dopo() { const f = document.getElementById('barriera'); f.querySelector('.sottob').hidden = !sol.sotto; f.querySelector('.soprab').hidden = sol.sotto },
    prese: { e: { asse: 'y', valore: () => E, metti: v => E = lim(v, .04, 1.72), scala: () => -hV, passo: .02, dove: () => [w < 720 ? 34 : Math.max(60, w * .06), y0 - E * hV] }, v: { asse: 'y', valore: () => V, metti: v => V = lim(v, .12, 1.72), scala: () => -hV, passo: .02, dove: () => [w < 720 ? w - 34 : x0 + L * U / 2, y0 - V * hV] }, l: { asse: 'x', valore: () => L, metti: v => L = lim(v, .25, Math.min(12, (w - x0 - 60) / U)), scala: () => U, passo: .1, dove: () => [x0 + L * U, y0 - Math.min(V, 1) * hV * .2] } },
    scegli([r, v, phase]) {
      V = v; E = r * v;
      // The selected phase is kappa L below, k L at threshold and q L above.
      L = phase / Math.sqrt(E === V ? E : Math.abs(V-E));
    },
    disegna(c, W, H, t) { const yE = y0 - E * hV, amp = H * .105, om = 2.1;
      // the barrier is a piece of the crystal of this chapter
      c.save(); c.beginPath(); c.rect(x0, y0 - V * hV, L * U, V * hV); c.clip(); c.globalAlpha = .62; if (dentro.naturalWidth) { const s = Math.max(12.5 * U / 520, hV * 1.75 / 200); c.drawImage(dentro, x0, y0 - 200 * s, 520 * s, 200 * s) } c.restore();
      c.strokeStyle = riga; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, y0); c.lineTo(W, y0); c.stroke(); c.strokeStyle = tratto; c.setLineDash([2, 7]); c.beginPath(); c.moveTo(0, yE); c.lineTo(W, yE); c.stroke(); if (W < 720) { c.beginPath(); c.moveTo(x0 + L * U, y0 - V * hV); c.lineTo(W, y0 - V * hV); c.stroke() } c.setLineDash([]);
      const u = ex(-om * t * E), P2 = []; for (let X = 0; X <= W; X += 2) { const z = sol.psi((X - x0) / U); P2.push([X, z[0] * u[0] - z[1] * u[1], Math.hypot(z[0], z[1])]) }
      c.fillStyle = velo; c.beginPath(); P2.forEach(([X, , a], i) => c[i ? 'lineTo' : 'moveTo'](X, yE - a * amp)); for (let i = P2.length - 1; i >= 0; i--) c.lineTo(P2[i][0], yE + P2[i][2] * amp); c.fill();
      c.strokeStyle = bianco; c.lineWidth = 2.6; c.lineJoin = 'round'; c.beginPath(); P2.forEach(([X, r], i) => c[i ? 'lineTo' : 'moveTo'](X, yE - r * amp)); c.stroke() } };
  F = figura('barriera', o); window.prove = { risolvi, formula, stato: () => ({ E, V, L, T: sol.T, R: sol.R }) } })();
