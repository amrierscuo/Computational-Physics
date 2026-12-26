/* Draws the three exercises: Venus on the paper of the printer, three bodies on the dark glass, the bar in the lamps. The numbers come from calc.js. */
(function () {
  'use strict';
  var it = window.CP_LANGUAGE === 'it', C = window.Calc, $ = function (i) { return document.getElementById(i); }, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function t(en, ita) { return it ? ita : en; }
  function num(v, d) { return v.toLocaleString(it ? 'it-IT' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function fit(c) { var r = c.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * k), h = Math.round(c.clientHeight * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } var g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); return { g: g, w: c.clientWidth, h: c.clientHeight, k: k }; }
  function pick(id, fn) { $(id).addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; $(id).querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); fn(b.dataset.v); }); }
  var seen = {}, eye = new IntersectionObserver(function (l) { l.forEach(function (x) { seen[x.target.id] = x.isIntersecting; }); wake(); }, { rootMargin: '-12% 0px' });
  ['paper', 'sky', 'curve'].forEach(function (i) { eye.observe($(i)); });
  var parts = [], on = false, last = 0;
  function wake() { if (!on && !document.hidden) { on = true; last = 0; requestAnimationFrame(tick); } }
  function tick(now) { var s = last ? Math.min(0.05, (now - last) / 1000) : 0.016, go = false; last = now; parts.forEach(function (p) { if (seen[p.id] && p.run(s)) go = true; }); if (go && !document.hidden) requestAnimationFrame(tick); else on = false; }
  document.addEventListener('visibilitychange', wake);
  var worker = null, wait = {}, held = {}, id = 0; function here(q) { setTimeout(function () { var f = wait[q.id]; delete wait[q.id]; if (f) f(q.what === 'heat' ? C.heat(q.alpha, q.lambda, q.part, q.frames) : C.solve(q.name)); }, 30); } try { worker = new Worker('room/calc.js'); worker.onmessage = function (m) { var f = wait[m.data.id]; delete wait[m.data.id]; delete held[m.data.id]; if (f) f(m.data); }; worker.onerror = function () { worker = null; Object.keys(held).forEach(function (k) { here(held[k]); }); held = {}; }; } catch (e) { worker = null; }
  function ask(q, fn) { q.id = ++id; wait[id] = fn; if (worker) { held[id] = q; worker.postMessage(q); } else here(q); return q.id; }

  /* ---------- Venus ---------- */
  /* the edges of the hanging paper, measured on the photograph (fractions of the picture): v, left x y, right x y */
  var edge = [[0, 410, 965, 1497, 935], [.34, 380, 1345, 1455, 1405], [.505, 325, 1515, 1427, 1600], [.67, 262, 1700, 1385, 1804], [.835, 197, 1890, 1338, 2010], [1, 138, 2040, 1281, 2203], [1.14, 134, 2190, 1277, 2300], [1.28, 150, 2357, 1277, 2380]].map(function (r) { var X = function (x) { return (406.1 + x / 4.053 - 320) / 920; }, Y = function (y) { return (288.7 + y / 4.053 - 345) / 620; }; return [r[0], X(r[1]), Y(r[2]), X(r[3]), Y(r[4])]; });
  function onPaper(u, v, w, h) { var i = 1; while (i < edge.length - 1 && v > edge[i][0]) i++; var a = edge[i - 1], b = edge[i], k = (v - a[0]) / (b[0] - a[0]), m = function (j) { return a[j] + (b[j] - a[j]) * k; }; return [(m(1) + (m(3) - m(1)) * u) * w, (m(2) + (m(4) - m(2)) * u) * h]; }
  var steps = [3600, 10800, 21600, 43200, 86400, 172800, 259200, 432000, 604800, 2592000], ink = { euler: '#a8201a', cromer: '#1d4a94', verlet: '#141414' }, V = { id: 'paper', at: 0, dt: 86400, years: 1, data: null };
  function stepName(s) { return s < 86400 ? (s === 3600 ? t('1 hour', '1 ora') : s / 3600 + t(' hours', ' ore')) : (s === 86400 ? t('1 day', '1 giorno') : s / 86400 + t(' days', ' giorni')); }
  var U = 1.7e11, CU = .52, CV = .59, HALF = .45;
  function place(p, f) { return onPaper(CU + p[0] / U * HALF, CV - p[1] / U * HALF, f.w, f.h); }
  function write(f, s, u, v, size, align, color) { var a = onPaper(u, v, f.w, f.h), b = onPaper(u + .1, v, f.w, f.h), c = onPaper(u, v + .05, f.w, f.h), g = f.g, wide = Math.hypot(onPaper(1, .5, f.w, f.h)[0] - onPaper(0, .5, f.w, f.h)[0], 0), q = size * wide / 432, bx = (b[0] - a[0]) / (.1 * wide), by = (b[1] - a[1]) / (.1 * wide), cx = (c[0] - a[0]) / (.05 * wide * 1.06), cy = (c[1] - a[1]) / (.05 * wide * 1.06); g.save(); g.transform(bx, by, cx, cy, a[0], a[1]); g.font = q + 'px Tabulato, "Courier New", monospace'; g.textAlign = align || 'left'; g.fillStyle = color || '#26241f'; g.fillText(s, 0, 0); g.restore(); }
  function outline(f) { var g = f.g, i, p, E = [.1, .34, .505, .67, .835, 1, 1.065]; g.beginPath(); for (i = 0; i < E.length; i++) { p = onPaper(.03, E[i], f.w, f.h); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } for (i = E.length - 1; i >= 0; i--) { p = onPaper(.965, E[i], f.w, f.h); g.lineTo(p[0], p[1]); } g.closePath(); }
  function dash(k, z) { return k === 'euler' ? [6 * z, 4 * z] : k === 'cromer' ? [8 * z, 3 * z, 1.5 * z, 3 * z] : []; }
  function sheet() {
    var f = fit($('paper')), g = f.g, z = f.w / 1440; V.f = f; g.clearRect(0, 0, f.w, f.h);
    write(f, t('VENUS  STEP ', 'VENERE  PASSO ') + V.dt + ' S', .1, .08, 16); var a = onPaper(CU, CV, f.w, f.h); g.fillStyle = '#141414'; g.beginPath(); g.arc(a[0], a[1], 4.5 * z, 0, 7); g.fill();
    [['euler', t('EULER', 'EULERO'), .08], ['cromer', t('EULER-CROMER', 'EULERO-CROMER'), .32], ['verlet', 'VERLET', .75]].forEach(function (k) { var p = onPaper(k[2], 1.09, f.w, f.h), q = onPaper(k[2] + .14, 1.09, f.w, f.h); g.strokeStyle = ink[k[0]]; g.lineWidth = 1.8 * z; g.setLineDash(dash(k[0], z)); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]); write(f, k[1], k[2], 1.15, 15, 'left', ink[k[0]]); });
    V.drawn = 0;
  }
  function draw(to) { /* from what is already on the paper up to the share "to" of the run */
    var f = V.f, g = f.g, z = f.w / 1440, n = V.data.euler.length; to = Math.min(n - 1, Math.floor(to * (n - 1))); if (to <= V.drawn) return; g.save(); outline(f); g.clip(); g.lineJoin = 'round';
    ['euler', 'cromer', 'verlet'].forEach(function (k) { var d = V.data[k], i = V.drawn, m = Math.min(to, d.length - 1), p; if (i >= m) return; g.strokeStyle = ink[k]; g.lineWidth = (V.years > 1 ? 1.1 : 1.8) * z; g.setLineDash(dash(k, z)); g.lineDashOffset = V.off[k]; g.beginPath(); p = place(d[i], f); g.moveTo(p[0], p[1]); for (i++; i <= m; i++) { var q = place(d[i], f); g.lineTo(q[0], q[1]); V.off[k] += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } g.stroke(); });
    g.restore(); V.drawn = to;
  }
  function newVenus() { V.data = C.venus(V.dt, V.years); V.at = still ? 1 : 0; V.off = { euler: 0, cromer: 0, verlet: 0 };
    var s = stepName(V.dt); $('step-v').textContent = s; $('step').setAttribute('aria-valuetext', s); [['far-e', 'euler'], ['far-c', 'cromer'], ['far-v', 'verlet']].forEach(function (x) { $(x[0]).textContent = num(C.farthest(V.data[x[1]]) / 1e9, 1); }); sheet(); if (V.at) draw(1); wake(); }
  V.run = function (s) { if (V.at >= 1) return false; V.at = Math.min(1, V.at + s / (V.years > 1 ? 14 : 7)); draw(V.at); return V.at < 1; };
  $('far-t').textContent = num(C.ellipse().aphelion / 1e9, 1); Object.keys(C.kepler).forEach(function (p) { var k = C.kepler[p]; $('k-' + p).textContent = num(k.T * k.T / Math.pow(k.a, 3), 5); });
  $('step').addEventListener('input', function () { V.dt = steps[+this.value]; newVenus(); }); pick('years', function (v) { V.years = +v; newVenus(); }); parts.push(V);

  /* ---------- three bodies ---------- */
  var B = { id: 'sky', name: 'lagrange', at: 0, go: true, az: -60 * Math.PI / 180, el: 52 * Math.PI / 180, size: 1.25, layer: document.createElement('canvas') }, tint = ['255,214,160', '236,120,84', '196,214,236'], unit = C.t_end / (C.points - 1) * C.t_nd / 31536000;
  function side(i, a, b) { var x = B.d.xyz, p = 9 * i + 3 * a, q = 9 * i + 3 * b; return Math.hypot(x[p] - x[q], x[p + 1] - x[q + 1], x[p + 2] - x[q + 2]); }
  function broken(i) { return Math.max(Math.abs(side(i, 0, 1) / B.s0[0] - 1), Math.abs(side(i, 0, 2) / B.s0[1] - 1), Math.abs(side(i, 1, 2) / B.s0[2] - 1)) > .1; }
  function story() {
    var s = B.name, years = function (n) { return num(Math.round(n * unit), 0); }, i = 1, turn;
    if (s === 'lagrange' || s === 'nudged') while (i < B.d.count && !broken(i)) i++;
    if (s === 'lagrange') { turn = 2 * Math.PI / (C.K2 * C.starts.lagrange[10]) / (C.t_end / (C.points - 1)); return t('It turns as one piece, but it is unstable: with each turn a small error grows about 85 times. Here the triangle gives way after ' + num(i / turn, 1) + ' turns.', 'Ruota tutto d’un pezzo, ma è instabile: a ogni giro un piccolo errore cresce circa 85 volte. Qui il triangolo cede dopo ' + num(i / turn, 1) + ' giri.'); }
    if (s === 'euler') return t('The middle star stays still and the other two go round it. It lasts only because the symmetry is exact.', 'La stella al centro sta ferma e le altre due le girano intorno. Dura solo perché la simmetria è esatta.');
    if (s === 'nudged') { turn = 2 * Math.PI / (C.K2 * C.starts.euler[10]) / (C.t_end / (C.points - 1)); return t('The middle star starts one millionth of the distance off centre. The line breaks after ' + num(i / turn, 1) + ' turns.', 'La stella centrale parte spostata di un milionesimo della distanza. La fila si rompe dopo ' + num(i / turn, 1) + ' giri.'); }
    if (s === 'alpha') return t('Chaotic. Two stars stay in a tight orbit and the third leaves alone.', 'Moto caotico. Due stelle restano in orbita stretta e la terza se ne va da sola.');
    if (s === 'mirrored') return t('Knots and exchanges first, then two stars leave together and one alone.', 'Prima nodi e scambi, poi due stelle se ne vanno insieme e una da sola.');
    if (s === 'slower') return t('The first two stay in a tight orbit. The third makes a wide turn and comes back.', 'Le prime due restano in orbita stretta. La terza fa un giro largo e poi torna.');
    if (s === 'isosceles') return t('Not one of Lagrange’s solutions: chaotic, with very close encounters.', 'Non è una soluzione di Lagrange: moto caotico, con incontri molto ravvicinati.');
    if (s === 'rest') return t('With no speed they fall straight in and all meet at the centre after ' + years(B.d.count - 1) + ' years. The calculation stops there.', 'Senza velocità cadono dritte e si scontrano tutte al centro dopo ' + years(B.d.count - 1) + ' anni. Il calcolo si ferma lì.');
    return t('Already moving towards the centre, they all meet there after ' + years(B.d.count - 1) + ' years. The calculation stops there.', 'Già dirette verso il centro, si scontrano tutte lì dopo ' + years(B.d.count - 1) + ' anni. Il calcolo si ferma lì.');
  }
  function where(f) { return f.w > 820 ? [f.w * .65, f.h * .39, Math.min(f.h * .36, f.w * .3)] : [f.w / 2, f.h / 2, Math.min(f.h, f.w) * .46]; }
  function eyeOf(i, b, f, o) { var x = B.d.xyz, j = 9 * i + 3 * b, X = x[j], Y = x[j + 1], Z = x[j + 2], s = Math.sin(B.az), c = Math.cos(B.az), k = o[2] / B.size; return [o[0] + (-X * s + Y * c) * k, o[1] - (-(X * c + Y * s) * Math.sin(B.el) + Z * Math.cos(B.el)) * k]; }
  function trail(g, f, o, from, to, w, jump) { for (var b = 0; b < 3; b++) { g.strokeStyle = 'rgba(' + tint[b] + ',.62)'; g.lineWidth = w; g.beginPath(); for (var i = from; i < to; i += jump) { var p = eyeOf(i, b, f, o); i === from ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1]); } p = eyeOf(to, b, f, o); g.lineTo(p[0], p[1]); g.stroke(); } }
  function paintSky() {
    var f = fit($('sky')), g = f.g, i = Math.floor(B.at), o = where(f), x = B.d.xyz, need = 1.25, cap = B.name === 'slower' ? 14 : 4, key; g.clearRect(0, 0, f.w, f.h);
    for (var q = 0; q < 9; q++) need = Math.max(need, Math.min(cap, Math.abs(x[9 * i + q]) * 1.12)); if (need > B.size) B.size = Math.min(cap, Math.max(B.size * 1.012, B.size + (need - B.size) * .2));
    key = [f.w, f.h, B.az, B.el, B.size, B.name].join(); var L = B.layer, lg = L.getContext('2d');
    if (key !== B.key || i < B.cut) { if (L.width !== $('sky').width || L.height !== $('sky').height) { L.width = $('sky').width; L.height = $('sky').height; } lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, L.width, L.height); lg.setTransform(f.k, 0, 0, f.k, 0, 0); B.cut = 0; B.key = key; }
    if (i > B.cut) { trail(lg, f, o, B.cut, i, 1.1, i - B.cut > 4000 ? 2 : 1); B.cut = i; } g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(L, 0, 0); g.setTransform(f.k, 0, 0, f.k, 0, 0);
    for (var b = 0; b < 3; b++) { for (var j = Math.max(0, i - 60); j < i; j += 4) { var p = eyeOf(j, b, f, o), r = eyeOf(Math.min(i, j + 4), b, f, o); g.strokeStyle = 'rgba(' + tint[b] + ',' + (1 - (i - j) / 64) + ')'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(r[0], r[1]); g.stroke(); } p = eyeOf(i, b, f, o); g.fillStyle = 'rgb(' + tint[b] + ')'; g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fill(); }
    $('year').textContent = t('Year ', 'Anno ') + num(Math.floor(i * unit), 0);
  }
  function gone() { var x = B.d.xyz, i = 9 * Math.floor(B.at), b; for (b = 0; b < 3; b++) if (Math.hypot(x[i + 3 * b], x[i + 3 * b + 1], x[i + 3 * b + 2]) < (B.name === 'slower' ? 20 : 7)) return false; return true; }
  function keys() { $('k-start').classList.toggle('down', B.go); $('k-stop').classList.toggle('down', !B.go); }
  function newBodies(name) { B.name = name; var mine = ask({ what: 'three', name: name }, function (d) { if (mine !== B.ask) return; B.d = d; B.s0 = [side(0, 0, 1), side(0, 0, 2), side(0, 1, 2)]; B.at = 0; B.size = 1.25; B.key = ''; B.go = !still; if (still) { B.at = Math.min(d.count - 1, 900); B.size = /^(lagrange|euler|rest|inward)$/.test(name) ? 1.25 : 4; } keys(); $('tell').textContent = story(); paintSky(); wake(); }); B.ask = mine; }
  B.run = function (s) { if (!B.d || !B.go) return false; var pace = B.d.met ? 30 : B.name === 'isosceles' ? 90 : 240; B.at = Math.min(B.d.count - 1, B.at + s * pace); paintSky(); if (B.at >= B.d.count - 1 || gone()) { B.go = false; keys(); } return B.go; };
  parts.push(B); pick('starts', newBodies);
  $('k-start').addEventListener('click', function () { if (!B.d) return; if (B.at >= B.d.count - 1 || gone()) { B.at = 0; B.size = 1.25; } B.go = true; keys(); wake(); });
  $('k-stop').addEventListener('click', function () { B.go = false; keys(); });
  $('k-reset').addEventListener('click', function () { if (!B.d) return; B.at = 0; B.size = 1.25; B.go = false; keys(); paintSky(); });
  var hand = null, sky = $('sky'); sky.addEventListener('pointerdown', function (e) { hand = [e.clientX, e.clientY]; sky.setPointerCapture(e.pointerId); });
  function turn(a, b) { B.az += a; B.el = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, B.el + b)); if (B.d) paintSky(); }
  sky.addEventListener('pointermove', function (e) { if (!hand) return; turn(-(e.clientX - hand[0]) * .008, (e.clientY - hand[1]) * .008); hand = [e.clientX, e.clientY]; });
  ['pointerup', 'pointercancel'].forEach(function (n) { sky.addEventListener(n, function () { hand = null; }); });
  sky.addEventListener('keydown', function (e) { var k = { ArrowLeft: [.1, 0], ArrowRight: [-.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (k) { e.preventDefault(); turn(k[0], k[1]); } });

  /* ---------- heat ---------- */
  var H = { id: 'curve', alpha: 5, lambda: 25, part: 1, at: 0, strip: document.createElement('canvas') };
  function paintHeat() {
    var d = H.d, n = d.N, i = Math.min(d.frames - 1, Math.round(H.at * (d.frames - 1))), T = d.film.subarray(n * i, n * (i + 1)), f = fit($('curve')), g = f.g, pad = f.w > 820 ? f.w * .06 : 20, top = 26, low = f.h - 22, y = function (v) { return low - (v - 480) / 40 * (low - top); }, k;
    g.clearRect(0, 0, f.w, f.h); g.strokeStyle = 'rgba(185,183,174,.35)'; g.lineWidth = 1; [480, 500, 520].forEach(function (v) { g.beginPath(); g.moveTo(0, Math.round(y(v)) + .5); g.lineTo(f.w, Math.round(y(v)) + .5); g.stroke(); });
    g.save(); g.beginPath(); g.rect(0, 0, f.w, f.h); g.clip(); g.strokeStyle = '#f3c994'; g.lineWidth = 2; g.beginPath(); for (k = 0; k < n; k++) { var X = k / (n - 1) * f.w, Y = Math.max(-40, Math.min(f.h + 40, y(T[k]))); k ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.restore();
    g.fillStyle = '#ecebe6'; g.strokeStyle = '#111'; g.lineWidth = 5; g.lineJoin = 'round'; g.font = '15px Tabulato, "Courier New", monospace'; g.textAlign = 'left'; g.strokeText('520 K', pad, y(520) - 7); g.fillText('520 K', pad, y(520) - 7); g.strokeText('480 K', pad, y(480) + 17); g.fillText('480 K', pad, y(480) + 17); g.textAlign = 'right'; g.strokeText('100 m', f.w - pad, y(480) + 17); g.fillText('100 m', f.w - pad, y(480) + 17);
    var s = H.strip, sg; s.width = n; s.height = 1; sg = s.getContext('2d'); var m = sg.createImageData(n, 1), hi = -1e9, lo = 1e9; for (k = 0; k < n; k++) { var b = Math.max(0, Math.min(1, (T[k] - 480) / 40)); m.data[4 * k] = 12; m.data[4 * k + 1] = 11; m.data[4 * k + 2] = 9; m.data[4 * k + 3] = 247 * (1 - b); hi = Math.max(hi, T[k]); lo = Math.min(lo, T[k]); } sg.putImageData(m, 0, 0);
    var l = fit($('dim')); l.g.clearRect(0, 0, l.w, l.h); l.g.imageSmoothingEnabled = true; l.g.drawImage(s, 0, 0, n, 1, 0, 0, l.w, l.h);
    var sec = d.at[i], dig = d.theory < 1 ? 3 : d.theory < 10 ? 2 : 1; $('h-time').textContent = num(sec, dig) + ' s'; $('h-amp').textContent = '± ' + num((hi - lo) / 2, 1) + ' K';
    if (H.at >= 1 && !H.told) { H.told = true; $('h-tell').textContent = d.below ? t('At step ' + num(d.done, 0) + ' of ' + num(d.steps, 0) + ' a point of the bar falls below absolute zero. Past the limit every small error grows at each step, here from the ends inwards.', 'Al passo ' + num(d.done, 0) + ' di ' + num(d.steps, 0) + ' un punto della barra scende sotto lo zero assoluto. Oltre il limite ogni piccolo errore cresce a ogni passo, qui a partire dagli estremi.') : t('Down to 1/e in ' + num(d.tau, d.tau < 1 ? 4 : d.tau < 10 ? 3 : 2) + ' s. The formula gives ' + num(d.theory, d.theory < 1 ? 4 : d.theory < 10 ? 3 : 2) + ' s.', 'Scende a 1/e in ' + num(d.tau, d.tau < 1 ? 4 : d.tau < 10 ? 3 : 2) + ' s. La formula dà ' + num(d.theory, d.theory < 1 ? 4 : d.theory < 10 ? 3 : 2) + ' s.'); }
  }
  function limit() { return H.part < 1 ? t('Half the largest stable step.', 'Metà del massimo passo stabile.') : H.part === 1 ? t('The exercise uses the largest stable step.', 'L’esercizio usa il massimo passo stabile.') : t('A little more than the largest stable step.', 'Poco più del massimo passo stabile.'); }
  function newHeat() { var mine = ask({ what: 'heat', alpha: H.alpha, lambda: H.lambda, part: H.part, frames: 420 }, function (d) { if (mine !== H.ask) return; H.d = d; H.at = still ? 1 : 0; H.told = false; $('h-tell').textContent = limit(); paintHeat(); wake(); }); H.ask = mine; }
  H.run = function (s) { if (!H.d || H.at >= 1) return false; H.at = Math.min(1, H.at + s / (H.d.below ? 5 : Math.max(5, 7 + 1.6 * Math.log10(H.d.theory / 3)))); paintHeat(); return H.at < 1; };
  parts.push(H); pick('alpha', function (v) { H.alpha = +v; newHeat(); }); pick('wave', function (v) { H.lambda = +v; newHeat(); }); pick('part', function (v) { H.part = +v; newHeat(); });
  $('again').addEventListener('click', function () { if (!H.d) return; H.at = 0; H.told = false; $('h-tell').textContent = limit(); paintHeat(); wake(); if (still) { H.at = 1; paintHeat(); } });

  function all() { V.off = { euler: 0, cromer: 0, verlet: 0 }; sheet(); draw(V.at); if (B.d) paintSky(); if (H.d) paintHeat(); }
  var wide = innerWidth, later; addEventListener('resize', function () { clearTimeout(later); later = setTimeout(all, 120); });
  newVenus(); newBodies('lagrange'); newHeat(); if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('13px Tabulato'), document.fonts.load('18px Sala')]).then(all, all);
  window.addEventListener('load', all);
  window.Room = { V: V, B: B, H: H };
})();
