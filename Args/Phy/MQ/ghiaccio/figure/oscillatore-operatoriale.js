// The coherent state of the page, exact.  Lengths in units of x0 = sqrt(hbar/2m omega), energies in units of hbar omega: V = x^2/4, levels n + 1/2.  alpha(t) = alpha e^{-i omega t}, <x> = 2 x0 Re alpha(t), Delta x = x0, P_n = e^{-|alpha|^2} |alpha|^{2n}/n!
(() => { const P = (n, a) => { let p = Math.exp(-a * a); for (let i = 1; i <= n; i++) p *= a * a / i; return p }, centro = (a, wt) => 2 * a * Math.cos(wt), densita = (x, a, wt) => Math.exp(-((x - centro(a, wt)) ** 2) / 2) / Math.sqrt(2 * Math.PI);
  const media = a => { let m = 0, q = 0, s = 0; for (let n = 0; n < 90; n++) { const p = P(n, a); s += p; m += n * p; q += n * n * p } return { s, m, d: Math.sqrt(Math.max(0, q - m * m)) } };
  const { bianco, riga, tratto } = figura.colori, lim = (v, a, b) => Math.max(a, Math.min(b, v)), NL = 14; let al = 1.7, w = 0, xc = 0, U = 0, y0 = 0, hE = 0, xb = 0, Lb = 0, t0 = 0, azzera = true, F, st = media(al);
  const dentro = new Image; dentro.src = figura.qui + '05.webp'; dentro.onload = () => F && F.disegna();
  const y = e => y0 - e * hE, metti = (id, x, q) => document.getElementById(id).style.transform = `translate(${x}px,${q}px) translate(-50%,-50%)`;
  const o = { moto: true, misura(W, H) { w = W; xc = W * .5; U = Math.min(W / 16.2, 38); y0 = H - 44; hE = (y0 - 14) / (NL + .5); xb = W < 720 ? 14 : xc - 8.6 * U; Lb = 5.6 * U; metti('lP', xb + 18, y0 + 22); metti('lx', W < 720 ? W - 16 : xc + 8.6 * U, y0 + 22) },
    numeri: { nA: () => (st = media(al), figura.due(al)), nN: () => figura.due(st.m), nD: () => figura.due(st.d), nP: () => P(0, al) },
    prese: { x: { asse: 'x', valore: () => al, metti: v => { al = lim(v, 0, 2.5); azzera = true }, scala: () => 2 * U, passo: .1, dove: () => [xc + 2 * al * U, y(al * al + .5)] } },
    disegna(c, W, H, t) { if (azzera) { t0 = t; azzera = false } const wt = (t - t0) * 1.5, m = al * al, yE = y(m + .5), X = Math.sqrt(4 * (NL + .4)) * U, par = x => y((x / U) ** 2 / 4);
      // the parabola is cut into the crystal of this chapter
      const sx = 0, dx = W;
      c.save(); c.beginPath(); c.moveTo(xc - X, par(X)); for (let q = -X; q <= X; q += 3) c.lineTo(xc + q, par(q)); c.lineTo(xc + X, par(X)); c.lineTo(dx, par(X)); c.lineTo(dx, y0 + 40); c.lineTo(sx, y0 + 40); c.lineTo(sx, par(X)); c.closePath(); c.clip(); c.globalAlpha = .3; if (dentro.naturalWidth) c.drawImage(dentro, 188, 89, 190, 62, sx, par(X) - 2, dx - sx, y0 + 46 - par(X)); c.restore();
      c.strokeStyle = riga; c.lineWidth = 1.8; c.beginPath(); for (let q = -X; q <= X; q += 3) c[q === -X ? 'moveTo' : 'lineTo'](xc + q, par(q)); c.stroke();
      // the levels, as bright as they are probable, and at the left P_n as a length
      for (let n = 0; n < NL; n++) { const p = P(n, al), q = Math.sqrt(4 * (n + .5)) * U; c.strokeStyle = `rgba(243,236,221,${.13 + .8 * Math.min(1, p * 2.4)})`; c.lineWidth = 1.3; c.beginPath(); c.moveTo(xc - q, y(n + .5)); c.lineTo(xc + q, y(n + .5)); c.stroke(); c.strokeStyle = bianco; c.lineWidth = Math.min(9, hE * .42); if (p * Lb > .3) { c.beginPath(); c.moveTo(xb, y(n + .5)); c.lineTo(xb + p * Lb, y(n + .5)); c.stroke() } }
      // the packet stands on its mean energy |alpha|^2 + 1/2 and goes to and fro between the two ends of the classical motion
      const A = hE * 4.9 / densita(0, 0, 0), f = q => yE - A * densita(q / U, al, wt); c.beginPath(); const cx = centro(al, wt) * U, a = cx - 3.3 * U, b = cx + 3.3 * U; c.moveTo(xc + a, yE); for (let q = a; q <= b; q += 2) c.lineTo(xc + q, f(q)); c.lineTo(xc + b, yE); c.fillStyle = 'rgba(243,236,221,.26)'; c.fill(); c.strokeStyle = bianco; c.lineWidth = 2.6; c.stroke();
      c.strokeStyle = tratto; c.setLineDash([2, 6]); c.beginPath(); c.moveTo(xc + cx, yE); c.lineTo(xc + cx, par(cx)); c.stroke(); c.setLineDash([]); c.fillStyle = bianco; c.beginPath(); c.arc(xc + cx, par(cx), 4.5, 0, 7); c.fill() } };
  F = figura('coerente', o); window.prove = { P, centro, densita, media, stato: () => ({ al, ...st }) } })();
