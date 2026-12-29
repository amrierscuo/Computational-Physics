// The free Gaussian packet of the page, exact: hbar/m = 1, k0 = p0/hbar fixed.  The centre is dragged along x = x0 + p0 t/m: the hand moves the time.
(() => { const K0 = .2;
  function psi(x, t, x0, s0) { const tau = t / (2 * s0 * s0), d = 1 + tau * tau, u = x - x0 - K0 * t, g = u * u / (4 * s0 * s0 * d) /* real part of the exponent */, f = g * tau - Math.atan(tau) / 2 + K0 * (x - x0) - K0 * K0 * t / 2, m = Math.pow(2 * Math.PI * s0 * s0 * d, -.25) * Math.exp(-g); return [m * Math.cos(f), m * Math.sin(f), m] }
  const larga = (t, s0) => s0 * Math.sqrt(1 + (t / (2 * s0 * s0)) ** 2);
  const { bianco, riga, velo, tratto } = figura.colori, lim = (v, a, b) => Math.max(a, Math.min(b, v)); let s0 = 24, t = 1150, w = 0, s = 1, X0 = 0, fine = 0, yc = 0, ya = 0, A = 0, F;
  const o = { misura(W, H) { w = W; const v = W < 720 ? 520 : 900; s = W / v; X0 = W < 720 ? 95 : 130; fine = v - (W < 720 ? 60 : 90); yc = H * .4; ya = H - 78; A = H * .3 * Math.pow(2 * Math.PI * 144, .25); t = Math.min(t, (fine - X0) / K0); document.getElementById('lx0').style.transform = `translate(${X0 * s - 14}px,${ya + 18}px)` },
    numeri: { nT: () => figura.due(t / (2 * s0 * s0)), nS: () => figura.due(larga(t, s0) / s0) },
    prese: { s: { asse: 'x', valore: () => s0, metti: v => s0 = lim(v, 12, 60), scala: () => s, passo: 1, dove: () => [(X0 + s0) * s, yc - A * psi(X0 + s0, 0, X0, s0)[2]] }, x: { asse: 'x', valore: () => X0 + K0 * t, metti: v => t = lim((v - X0) / K0, 0, (fine - X0) / K0), scala: () => s, passo: 6, dove: () => [(X0 + K0 * t) * s, ya] } },
    disegna(c, W) { const xc = (X0 + K0 * t) * s, sg = larga(t, s0) * s, P = []; for (let X = 0; X <= W; X += 1.5) P.push([X, ...psi(X / s, t, X0, s0)]);
      c.strokeStyle = riga; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, ya); c.lineTo(W, ya); c.moveTo(X0 * s, ya - 7); c.lineTo(X0 * s, ya + 7); c.stroke();
      c.strokeStyle = tratto; c.lineWidth = 1.6; c.setLineDash([3, 6]); for (const v of [-1, 1]) { c.beginPath(); for (let X = 0; X <= W; X += 2) c[X ? 'lineTo' : 'moveTo'](X, yc + v * A * psi(X / s, 0, X0, s0)[2]); c.stroke() } c.beginPath(); c.moveTo(xc, yc); c.lineTo(xc, ya); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(243,236,221,.16)'; c.beginPath(); P.forEach(([X, , , m], i) => c[i ? 'lineTo' : 'moveTo'](X, yc - A * m)); for (let i = P.length - 1; i >= 0; i--) c.lineTo(P[i][0], yc + A * P[i][3]); c.fill();
      c.strokeStyle = bianco; c.lineWidth = 2.3; c.lineJoin = 'round'; c.beginPath(); P.forEach(([X, r], i) => c[i ? 'lineTo' : 'moveTo'](X, yc - A * r)); c.stroke();
      // on the axis: one sigma to the left and to the right of the centre
      c.strokeStyle = bianco; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(xc - sg, ya); c.lineTo(xc + sg, ya); c.stroke(); c.lineCap = 'butt' } };
  F = figura('pacchetto', o); window.prove = { psi, larga, K0, stato: () => ({ s0, t, s: larga(t, s0) / s0 }) } })();
