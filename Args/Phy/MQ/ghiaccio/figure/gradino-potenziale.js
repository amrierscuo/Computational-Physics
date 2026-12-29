// The potential step, exact: hbar^2/2m = 1, incident amplitude A = 1, the step at x = 0.  B and C are the r and t of the page; under the threshold q = i kappa.
(() => { const ex = t => [Math.cos(t), Math.sin(t)], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], div = (a, b) => { const n = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n] }, m2 = a => a[0] * a[0] + a[1] * a[1];
  function risolvi(E, V) { const k = Math.sqrt(E), sopra = E >= V, s = Math.sqrt(Math.abs(E - V)), q = sopra ? [s, 0] : [0, s], r = div([k - q[0], -q[1]], [k + q[0], q[1]]), t = div([2 * k, 0], [k + q[0], q[1]]);
    return { k, s, sopra, r, t, R: m2(r), T: sopra ? s / k * m2(t) : 0, t2: m2(t), inc: x => ex(k * x), rif: x => mul(r, ex(-k * x)), tra: x => sopra ? mul(t, ex(s * x)) : [t[0] * Math.exp(-s * x), t[1] * Math.exp(-s * x)], psi(x) { return x < 0 ? add(this.inc(x), this.rif(x)) : this.tra(x) } } }
  const formula = (E, V) => { if (E < V) return { R: 1, T: 0 }; const k = Math.sqrt(E), q = Math.sqrt(E - V); return { R: ((k - q) / (k + q)) ** 2, T: 4 * k * q / (k + q) ** 2 } };
  const { bianco, riga, velo, tratto } = figura.colori, lim = (v, a, b) => Math.max(a, Math.min(b, v)), verde = '#8fd36f', SOTTO = 128; let E = 1.2, V = 1, w = 0, U = 26, x0 = 0, y0 = 0, hV = 0, y1 = 0, F, sol = risolvi(E, V);
  const dentro = new Image; dentro.src = figura.qui + 'dentro04.webp'; dentro.onload = () => F && F.disegna();
  const metti = (id, x, y) => document.getElementById(id).style.transform = `translate(${x}px,${y}px)`;
  const o = { moto: true, misura(W, H) { w = W; U = lim(W / 40, 17, 27); x0 = Math.round(W * .5); y0 = H - SOTTO; y1 = H - 40; hV = y0 * .43; metti('gA', W < 720 ? 14 : 60, y0 + 12); metti('gB', x0 - (W < 720 ? 74 : 110), y0 + 12); metti('gC', x0 + (W < 720 ? 16 : 40), y0 + 12) },
    numeri: { nE: () => figura.due(E / V), nR: () => (sol = risolvi(E, V)).R, nT: () => sol.T, nt: () => sol.t2 }, dopo() { const f = document.getElementById('gradino'); f.querySelector('.soprav').hidden = !sol.sopra; f.querySelector('.sottov').hidden = sol.sopra },
    prese: { e: { asse: 'y', valore: () => E, metti: v => E = lim(v, .04, 2), scala: () => -hV, passo: .02, dove: () => [w < 720 ? 34 : Math.max(60, w * .06), y0 - E * hV] }, v: { asse: 'y', valore: () => V, metti: v => V = lim(v, .1, 1.75), scala: () => -hV, passo: .02, dove: () => [w - (w < 720 ? 34 : 70), y0 - V * hV] } },
    scegli([r]) { V = .5; E = r * V },
    disegna(c, W, H, t) { const yE = y0 - E * hV, amp = y0 * .1, u = ex(-2.1 * t * E), ora = z => z[0] * u[0] - z[1] * u[1];
      // the step is a piece of the crystal of this chapter
      c.save(); c.beginPath(); c.rect(x0, y0 - V * hV, W - x0, V * hV); c.clip(); c.globalAlpha = .55; if (dentro.naturalWidth) { const s = Math.max((W - x0) / 500, hV * 1.8 / 195); c.drawImage(dentro, x0 - 4, y0 - 198 * s, 520 * s, 200 * s) } c.restore();
      c.strokeStyle = riga; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, y0); c.lineTo(W, y0); c.stroke(); c.strokeStyle = tratto; c.setLineDash([2, 7]); c.beginPath(); c.moveTo(0, yE); c.lineTo(W, yE); c.moveTo(0, y1); c.lineTo(W, y1); c.stroke(); c.setLineDash([]);
      const P = [], linea = (f, a, b, y, am, col, sp) => { c.strokeStyle = col; c.lineWidth = sp; c.lineJoin = 'round'; c.beginPath(); for (let X = a; X <= b; X += 2) c[X === a ? 'moveTo' : 'lineTo'](X, y - am * ora(f((X - x0) / U))); c.stroke() };
      for (let X = 0; X <= W; X += 2) P.push([X, Math.hypot(...sol.psi((X - x0) / U))]);
      c.fillStyle = velo; c.beginPath(); P.forEach(([X, a], i) => c[i ? 'lineTo' : 'moveTo'](X, yE - a * amp)); for (let i = P.length - 1; i >= 0; i--) c.lineTo(P[i][0], yE + P[i][1] * amp); c.fill();
      linea(x => sol.psi(x), 0, W, yE, amp, bianco, 2.6);
      const pic = 15; linea(sol.inc, 0, x0, y1, pic, bianco, 1.8); linea(sol.rif, 0, x0, y1, pic, verde, 1.8); linea(sol.tra, x0, W, y1, pic, bianco, 1.8) } };
  F = figura('gradino', o); window.prove = { risolvi, formula, stato: () => ({ E, V, R: sol.R, T: sol.T, t2: sol.t2 }) } })();
