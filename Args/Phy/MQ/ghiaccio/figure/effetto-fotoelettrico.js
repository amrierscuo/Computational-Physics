// The photoelectric line of the page, exact:  e V_s = K_max = h nu - Phi,  nu_0 = Phi / h,  lambda_0 = h c / Phi.  nu in 10^14 Hz, energies in eV (so V_s in volts is the same number as K_max in eV), lengths in nm.
(() => { const C_NM = 2997.92458, H_EV = (1.91 - 0.88) / (C_NM / 300 - C_NM / 400); // c = 299792458 m/s = 2997.92458 nm * 10^14 Hz;  h/e is the one of the page's own exercise (V_s = 1.91 V at 3000 angstrom, 0.88 V at 4000): 4.1229e-15 eV s, h = 6.6055e-34 J s, so the figure gives the numbers of the exercise
  function legge(nu, fi) { const E = H_EV * nu, K = E - fi, esce = K > 0; return { nu, fi, E, la: C_NM / nu, nu0: fi / H_EV, la0: H_EV * C_NM / fi, esce, K: esce ? K : 0, Vs: esce ? K : 0 } }
  const { bianco, riga, voce, tratto } = figura.colori, lim = (v, a, b) => Math.max(a, Math.min(b, v)), num = figura.num, due = figura.due, el = i => document.getElementById(i), NU = 15, SU = 5, GIU = 5.2;
  let nu = 8, fi = 2.21, W = 0, H = 0, x0 = 40, x1 = 300, yz = 0, sx = 1, sy = 1, luce = bianco, u = legge(nu, fi);
  const testo = (e, x, y, si = true) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; e.style.opacity = si ? 1 : 0 };
  const o = { misura(w, h) { W = w; H = h; x0 = W < 720 ? 40 : Math.max(60, (W - 1280) / 2 + 2); x1 = Math.min(W - (W < 720 ? 18 : x0), x0 + 820); sx = (x1 - x0) / NU; sy = (H - 28) / (SU + GIU); yz = 14 + SU * sy; luce = getComputedStyle(document.body).getPropertyValue('--luce').trim() || bianco },
    numeri: { nNu: () => (u = legge(nu, fi), due(nu) + ' · 10¹⁴ Hz'), nLa: () => num(u.la, 1) + ' nm', nE: () => due(u.E) + ' eV', nFi: () => due(fi) + ' eV', nK: () => u.esce ? due(u.K) + ' eV' : '–', nV: () => u.esce ? due(u.Vs) + ' V' : '–' },
    dopo() { const f = el('soglia'), xn = x0 + nu * sx, k = u.K * sy; testo(el('sN0'), x0 + u.nu0 * sx - 18, yz - 20); testo(el('sK'), xn - 36, Math.max(16, yz - k - 17), u.esce && k > 30); testo(el('sA'), x0 + 30, 26);
      f.querySelector('.presa.n').setAttribute('aria-valuetext', due(nu) + ' · 10¹⁴ Hz'); f.querySelector('.presa.f').setAttribute('aria-valuetext', due(fi) + ' eV') },
    prese: { n: { asse: 'x', valore: () => nu, metti: v => nu = lim(v, 1, NU), scala: () => sx, passo: .1, dove: () => [x0 + nu * sx, yz] }, f: { asse: 'y', valore: () => fi, metti: v => fi = lim(v, 1.5, 5), scala: () => sy, passo: .05, dove: () => [x0, yz + fi * sy] } },
    disegna(c) { const linea = (a, b, d, e) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke() }, xa = x0 + u.nu0 * sx, xn = x0 + nu * sx, yk = yz - u.K * sy; c.lineCap = 'round';
      // the two axes: frequency, and e V_s
      c.strokeStyle = riga; c.lineWidth = 1.2; linea(x0, yz, x1, yz); linea(x0, 14, x0, H - 14);
      // the line: under the threshold it is only the way to the intercept -Phi, above it is what is measured
      c.strokeStyle = tratto; c.lineWidth = 2; c.setLineDash([3, 7]); linea(x0, yz + fi * sy, xa, yz); c.setLineDash([]); c.strokeStyle = luce; c.lineWidth = 3; linea(xa, yz, x1, yz - (H_EV * NU - fi) * sy);
      c.strokeStyle = voce; c.lineWidth = 1.6; linea(xa, yz - 7, xa, yz + 7);
      // the electron that leaves: its largest kinetic energy stands on the frequency of the light
      if (u.esce) { c.strokeStyle = riga; c.lineWidth = 1.4; c.setLineDash([2, 6]); linea(x0, yk, xn, yk); c.setLineDash([]); c.strokeStyle = bianco; c.lineWidth = 3; linea(xn, yz, xn, yk); c.fillStyle = bianco; c.beginPath(); c.arc(xn, yk, 4.5, 0, 7); c.fill() } } };
  o.scegli = ([lambda]) => { nu = C_NM / lambda; fi = 2.21 };
  figura('soglia', o); window.prove = { legge, H_EV, C_NM, stato: () => ({ ...u }) } })();
