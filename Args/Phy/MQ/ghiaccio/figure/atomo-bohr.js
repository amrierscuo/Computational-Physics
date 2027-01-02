// The Bohr orbits of hydrogen, exact from the formulas of the page with Z = 1 and mu = m_e:  r_n = n^2 a_0,  E_n = -13.6057 eV / n^2,  v_n = alpha c / n,  2 pi r_n = n lambda_dB.  Lengths in pm, energies in eV.
// The four orbits are in true scale; on the chosen one the wave closes with n wavelengths; beside, the four levels in true scale under E = 0.
(() => { const A0 = 52.917721, RY = 13.6057, ALFA = 1 / 137.035999, NMAX = 4;
  function orbita(n, Z = 1) { const r = n * n * A0 / Z, E = -RY * Z * Z / (n * n); return { n, r, E, v: Z * ALFA / n, T: -E, V: 2 * E, ldb: 2 * Math.PI * r / n } }
  const { bianco, riga, voce, tratto } = figura.colori, lim = (v, a, b) => Math.max(a, Math.min(b, v)), num = figura.num, el = i => document.getElementById(i), f = el('orbite');
  let n = 3, W = 0, H = 0, bx = 12, cx = 0, cy = 0, R = 100, s = 6, yr = 0, lx0 = 0, lx1 = 0, yT = 40, sE = 15, luce = bianco, u = orbita(n);
  const testo = (e, x, y) => e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
  const o = { misura(w, h) { W = w; H = h; const stretto = W < 720; bx = stretto ? 12 : Math.max(60, (W - 1280) / 2 + 2); yr = H - 30; R = Math.min((yr - 38) / 2, W * .27); cx = bx + R; cy = (yr - 14) / 2; s = R / (NMAX * NMAX);
      lx0 = cx + R + (stretto ? 28 : 80); lx1 = lx0 + (stretto ? Math.min(70, W - lx0 - 62) : 120); yT = 40; sE = (yr - 34 - yT) / RY; luce = getComputedStyle(document.body).getPropertyValue('--luce').trim() || bianco },
    numeri: { nN: () => (u = orbita(n), String(n)), nR: () => num(u.r, 1) + ' pm', nE: () => num(u.E, 3) + ' eV', nL: () => num(u.ldb, 1) + ' pm' },
    dopo() { testo(el('oE'), lx1 + 22, yT - u.E * sE); testo(el('oZ'), (lx0 + lx1) / 2 + 6, yT - 17); testo(el('oR'), cx + R + 26, yr); f.querySelector('.presa.n').setAttribute('aria-valuetext', 'n = ' + n) },
    prese: { n: { asse: 'x', valore: () => n, metti: v => n = lim(Math.round(v), 1, NMAX), scala: () => 1, passo: 1, dove: () => [cx + n * n * s, yr] } },
    disegna(c) { if (!(W>0 && H>0 && R>0)) return;
      const linea = (a, b, d, e) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke() }, r = n * n * s, A = Math.min(.22 * r, 9); c.lineCap = 'round'; c.lineJoin = 'round';
      // the allowed orbits
      for (let k = 1; k <= NMAX; k++) { c.strokeStyle = k === n ? riga : tratto; c.lineWidth = 1.4; c.beginPath(); c.arc(cx, cy, k * k * s, 0, 7); c.stroke() }
      // n wavelengths close on the circumference of the chosen one
      c.strokeStyle = luce; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i < 720; i++) { const a = i * Math.PI / 360, q = r + A * Math.sin(n * a); c[i ? 'lineTo' : 'moveTo'](cx + q * Math.cos(a), cy - q * Math.sin(a)) } c.closePath(); c.stroke();
      c.fillStyle = bianco; c.beginPath(); c.arc(cx, cy, 2.5, 0, 7); c.fill();
      // the ruler of the radii: only the marks can be reached
      c.strokeStyle = riga; c.lineWidth = 1.4; c.setLineDash([2, 6]); linea(cx + r, cy, cx + r, yr - 12); c.setLineDash([]); linea(cx, yr, cx + R, yr); for (let k = 0; k <= NMAX; k++) linea(cx + k * k * s, yr - 6, cx + k * k * s, yr + 6); c.strokeStyle = bianco; c.lineWidth = 3; linea(cx, yr, cx + r, yr);
      // the levels, and the limit E = 0
      c.strokeStyle = voce; c.lineWidth = 1.4; c.setLineDash([3, 6]); linea(lx0, yT, lx1, yT); c.setLineDash([]); for (let k = 1; k <= NMAX; k++) { c.strokeStyle = k === n ? luce : riga; c.lineWidth = k === n ? 3 : 1.6; const y = yT + RY / (k * k) * sE; linea(lx0, y, lx1, y) } } };
  const F = figura('orbite', o);
  // the finger pulls the radius: it stops only on the allowed ones
  const p = f.querySelector('.presa.n'), cv = f.querySelector('canvas'); let preso = false; p.onpointerdown = e => { p.setPointerCapture(e.pointerId); preso = true }; p.onpointermove = e => { if (!preso) return; const x = e.clientX - cv.getBoundingClientRect().left - cx, k = lim(Math.round(Math.sqrt(Math.max(0, x) / s)), 1, NMAX); if (k !== n) { n = k; F.aggiorna() } }; p.onpointerup = p.onpointercancel = () => preso = false;
  window.prove = { orbita, A0, RY, stato: () => ({ ...u }) } })();
