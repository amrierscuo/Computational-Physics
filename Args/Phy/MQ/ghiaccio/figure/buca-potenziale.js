// The finite well of the page, exact: hbar^2/2m = 1, V = -V0 for |x| < a, 0 outside.  The levels are the crossings of z^2 + y^2 = z0^2 with z tan z = y (even) and -z cot z = y (odd), one in each quarter turn, found by halving.
(() => { const P2 = Math.PI / 2;
  function risolvi(V, a) { const z0 = a * Math.sqrt(V), L = [];
    for (let n = 0; n * P2 < z0; n++) { const pari = n % 2 === 0, g = z => { const y = Math.sqrt(Math.max(0, z0 * z0 - z * z)); return pari ? z * Math.sin(z) - y * Math.cos(z) : z * Math.cos(z) + y * Math.sin(z) }; let lo = n * P2, hi = Math.min(z0, (n + 1) * P2); const s = n % 4 < 2 ? 1 : -1; for (let i = 0; i < 80; i++) { const c = (lo + hi) / 2; g(c) * s * (n % 2 ? -1 : 1) > 0 ? hi = c : lo = c }
      const z = (lo + hi) / 2, y = Math.sqrt(Math.max(0, z0 * z0 - z * z)), q = z / a, k = y / a, bordo = pari ? Math.cos(z) : Math.sin(z), top = pari || z >= P2 ? 1 : Math.abs(Math.sin(z));
      L.push({ n, pari, z, y, q, kappa: k, E: -k * k, psi: x => { const u = Math.abs(x), v = u <= a ? (pari ? Math.cos(q * u) : Math.sin(q * u)) : bordo * Math.exp(-k * (u - a)); return (pari || x >= 0 ? v : -v) / top } }) }
    return { z0, livelli: L } }
  const { bianco, riga, tratto } = figura.colori, lim = (v, a, b) => Math.max(a, Math.min(b, v)), verde = '#8fd36f', ZM = 6.7; let V = 3.2, a = 1.85, w = 0, xc = 0, Wp = 0, Ux = 0, y0 = 0, hV = 0, gx = 0, gy = 0, gs = 0, fondo = 0, F, sol = risolvi(V, a);
  const dentro = new Image; dentro.src = figura.qui + 'dentro04.webp'; dentro.onload = () => F && F.disegna();
  const metti = (id, x, y) => document.getElementById(id).style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`;
  const o = { misura(W, H) { w = W; const largo = W >= 560; Wp = largo ? W * .56 : W; fondo = largo ? H : 372; xc = Wp / 2; Ux = Math.min(Wp / 8.6, 82); y0 = 46; hV = (fondo - y0 - 62) / 6;
      const lato = largo ? Math.min(W - Wp - 118, H - 96) : Math.min(W - 130, H - fondo - 80); gs = lato / ZM; gx = largo ? Wp + (W - Wp - lato) / 2 - 20 : 46; gy = largo ? (H + lato) / 2 - 4 : H - 46;
      metti('lz', gx + lato + 42, gy - 1); metti('ly', gx + 34, gy - lato - 16); [1, 2, 3, 4].forEach(i => metti('l' + i, gx + i * P2 * gs, gy + 24)); },
    scegli([v, l]) { V = v; a = l },
    numeri: { nZ: () => figura.due((sol = risolvi(V, a)).z0), nN: () => '' + sol.livelli.length },
    prese: { v: { asse: 'y', valore: () => V, metti: v => V = lim(v, .12, 6), scala: () => hV, passo: .1, dove: () => [xc, y0 + V * hV] }, l: { asse: 'x', valore: () => a, metti: v => a = lim(v, .35, 2.6), scala: () => Ux, passo: .05, dove: () => [xc + a * Ux, y0] } },
    disegna(c, W, H) { const A = xc - a * Ux, B = xc + a * Ux, yb = y0 + V * hV, passo = sol.livelli.slice(1).reduce((m, s, i) => Math.min(m, s.E - sol.livelli[i].E), 1) * hV, amp = Math.min(24, passo * .48);
      // the well is cut into the crystal of this chapter
      c.save(); c.beginPath(); c.moveTo(0, y0); c.lineTo(A, y0); c.lineTo(A, yb); c.lineTo(B, yb); c.lineTo(B, y0); c.lineTo(Wp, y0); c.lineTo(Wp, fondo); c.lineTo(0, fondo); c.closePath(); c.clip(); c.globalAlpha = .5; if (dentro.naturalWidth) { const s = Math.max(Wp / 500, (fondo - y0) / 190); c.drawImage(dentro, 0, y0 - 6, 520 * s, 200 * s) }
      // its free edges melt into the page
      c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; const via = (x0, y0, x1, y1) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, W, H) }; via(0, Math.min(yb + 4, fondo - 60), 0, fondo); if (W >= 560) via(Wp - 70, 0, Wp, 0); c.restore();
      c.strokeStyle = riga; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, y0); c.lineTo(A, y0); c.lineTo(A, yb); c.lineTo(B, yb); c.lineTo(B, y0); c.lineTo(Wp, y0); c.stroke();
      for (const s of sol.livelli) { const y = y0 - s.E * hV; c.strokeStyle = tratto; c.lineWidth = 1.2; c.setLineDash([2, 7]); c.beginPath(); c.moveTo(0, y); c.lineTo(Wp, y); c.stroke(); c.setLineDash([]); c.strokeStyle = s.pari ? bianco : verde; c.lineWidth = 2.3; c.lineJoin = 'round'; c.beginPath(); for (let X = 0; X <= Wp; X += 2) c[X ? 'lineTo' : 'moveTo'](X, y - amp * s.psi((X - xc) / Ux)); c.stroke() }
      // the same levels in the plane (z, y)
      c.save(); c.strokeStyle = tratto; c.lineWidth = 1; c.setLineDash([3,5]); c.beginPath();
      for (let i = 1; i <= 4; i++) { const X = gx + i * P2 * gs; c.moveTo(X, gy); c.lineTo(X, gy - ZM * gs) }
      c.stroke(); c.restore();
      const lato = ZM * gs; c.strokeStyle = riga; c.lineWidth = 1.4; c.beginPath(); c.moveTo(gx, gy - lato); c.lineTo(gx, gy); c.lineTo(gx + lato, gy); for (let i = 1; i < 5; i++) { c.moveTo(gx + i * P2 * gs, gy); c.lineTo(gx + i * P2 * gs, gy + 6) } c.stroke();
      c.save(); c.beginPath(); c.rect(gx, gy - lato, lato, lato); c.clip(); for (let n = 0; n * P2 < ZM; n++) { c.strokeStyle = n % 2 ? verde : bianco; c.globalAlpha = .75; c.lineWidth = 1.8; c.beginPath(); let su = false; for (let z = n * P2 + 1e-4; z < (n + 1) * P2 && z <= ZM; z += .01) { const y = n % 2 ? -z / Math.tan(z) : z * Math.tan(z); c[su ? 'lineTo' : 'moveTo'](gx + z * gs, gy - Math.min(y, ZM * 2) * gs); su = true; if (y > ZM) break } c.stroke() } c.globalAlpha = 1;
      c.strokeStyle = bianco; c.lineWidth = 2.6; c.beginPath(); c.arc(gx, gy, sol.z0 * gs, -P2, 0); c.stroke(); c.restore();
      for (const s of sol.livelli) { c.fillStyle = '#0e0b12'; c.strokeStyle = s.pari ? bianco : verde; c.lineWidth = 2.4; c.beginPath(); c.arc(gx + s.z * gs, gy - s.y * gs, 5.5, 0, 7); c.fill(); c.stroke() } } };
  F = figura('buca', o); window.prove = { risolvi, stato: () => ({ V, a, z0: sol.z0, N: sol.livelli.length, E: sol.livelli.map(s => s.E) }) } })();
