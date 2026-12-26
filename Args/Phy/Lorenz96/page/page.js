(function () {
  'use strict';
  const { N, F, DT, step, apart } = L96, $ = i => document.getElementById(i), it = window.CP_LANGUAGE === 'it', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // the project's own first test state (data/l96_small.npz, test[0])
  const START = Float64Array.from([2.4340355413547794,-3.7621137967269846,-0.4857268289774586,-3.2704357470009593,8.893043284889961,0.10533513721016446,-1.8703091902111335,-1.6468139150138157,7.014818957766726,-1.6133526460506389,-0.747139565461616,-2.447750191001393,4.426239841427141,4.822139664990869,-6.299829715315089,3.6836471251437564,6.939999877505877,3.470724393671577,4.250751567820321,4.310268634531824,-1.4563057057258346,-1.622587179845546,0.26983851726934815,2.859920213827981,8.50693690580519,-1.1886382818022256,-1.2028229716506287,0.15034200516982527,2.5620927931849833,6.573663412736464,7.368844809539731,-1.1660160565318702,4.390702360726619,4.200288647920653,5.787228419982739,7.20615349811953,0.08595033751856646,4.529252572399231,6.434632566721228,4.480901534620525]);
  const INK = '#16242b', BLUE = '#123f73', RED = '#a92716', GREEN = '#2f5d3a', RATE = 50; // steps in a second
  const S = it ? {
    held: (k, v) => `La variabile ${k} valeva ${v}. Riscritta come`, t: (t, d) => `Tempo ${t}, giorno ${d}.`, same: 'Le due linee coincidono.', d: v => `Le due linee distano ${v}.`, far: 'Due stati del tempo senza nulla in comune distano circa 5.', wait: 'Si leggono i pesi della rete.', bad: 'La rete non si è aperta. Le equazioni continuano.',
    which: k => `la variabile ${k}. Sopra le equazioni, sotto l'altra linea, a destra i giorni passati. Lorenz contava cinque giorni per unità di tempo.`, num: 'Serve un numero fra −20 e 20.', read: (t, a) => `Tempo ${t}. Distanza dalle equazioni: CNN che impara la variazione ${a[0]}, CNN ${a[1]}, MLP ${a[2]}.`, val: (k, v) => `variabile ${k}, valore ${v}`, time: 'tempo', names: ['CNN, variazione', 'CNN', 'MLP']
  } : {
    held: (k, v) => `Variable ${k} was ${v}. Typed again as`, t: (t, d) => `Time ${t}, day ${d}.`, same: 'The two lines are one.', d: v => `The two lines are ${v} apart.`, far: 'Two weathers with nothing in common are about 5 apart.', wait: 'Reading the weights of the network.', bad: 'The network did not open. The equations go on.',
    which: k => `variable ${k}. The equations above, the other line below, the days gone by on the right. Lorenz counted five days for one unit of time.`, num: 'It takes a number between −20 and 20.', read: (t, a) => `Time ${t}. Distance from the equations: CNN learning the change ${a[0]}, CNN ${a[1]}, MLP ${a[2]}.`, val: (k, v) => `variable ${k}, value ${v}`, time: 'time', names: ['CNN, change', 'CNN', 'MLP']
  };
  const fix = (v, n) => v.toFixed(n).replace('-', '−'), small = v => v >= .1 ? fix(v, 1) : v >= 1e-6 ? v.toFixed(Math.min(7, 1 - Math.floor(Math.log10(v)))) : '0.000001';

  /* ---- the two runs ---- */
  let x = START.slice(), y = START.slice(), from = START.slice(), n = 0, k = 3, who = 'slip', typed = 0, on = !still, trouble = '', job = 0, queue = [], tail = null, asked = false, over = -1;
  let past = []; // [state of the equations, state of the other] of the last steps
  let worker = null; const listen = {};
  function ask(tag, who, start, steps, got) { if (!worker) { worker = new Worker('page/core.js'); worker.onmessage = e => listen[e.data.tag]?.(e.data); worker.onerror = e => { for (const t in listen) listen[t]({ id: -1, error: e.message || 'worker' }) } } listen[tag] = got; worker.postMessage({ id: ++job, tag, who, from: Array.from(start), steps }); return job }
  function more() { if (asked || who === 'slip') return; asked = true; let left = 400; const mine = ask('line', who, tail || from, left, d => { if (d.id !== mine && d.id !== -1) return; if (d.error) { trouble = S.bad; asked = false; pick('slip'); say(); return } for (let i = 0; i < d.rows.length; i += N) queue.push(d.rows.subarray(i, i + N)); tail = d.end; left -= d.rows.length / N; if (!left) asked = false; dirty = true }) }
  function begin(at, w) { // both lines leave from the same state
    who = w; from = Float64Array.from(at); x = from.slice(); y = from.slice(); n = 0; past = []; queue = []; tail = null; asked = false;
    if (w === 'slip') { typed = Number.isFinite(typed) ? typed : 0; y[k] = typed } else more();
    past.push([x, y]); $('typed').classList.toggle('off', w !== 'slip'); $('held').textContent = S.held(k, fix(from[k], 6)); $('which').textContent = S.which(k); dirty = true
  }
  function advance() {
    if (who !== 'slip') { if (queue.length < 200) more(); if (!queue.length) return false; y = queue.shift() } else y = step(y);
    x = step(x); n++; past.push([x, y]); if (past.length > 700) past.shift(); return dirty = true
  }
  function pick(w) { document.querySelector(`#who [value=${w}]`).checked = true; const at = x; who = w; if (w === 'slip') { typed = Math.round(at[k] * 1000) / 1000; $('value').value = typed.toFixed(3) } begin(at, w) }
  function choose(j) { k = j; const c = $('ring'); c.setAttribute('aria-valuenow', k); if (who === 'slip') { typed = Math.round(x[k] * 1000) / 1000; $('value').value = typed.toFixed(3); begin(x, 'slip') } else { $('which').textContent = S.which(k); dirty = true } c.setAttribute('aria-valuetext', S.val(k, fix(x[k], 2))) }
  function run(v) { on = v; $('stop').setAttribute('aria-pressed', !v); $('compute').setAttribute('aria-pressed', v); dirty = true; if (v) wake() }
  let said = 0; function say() { const d = apart(x, y); $('now').textContent = S.t(fix(n * DT, 2), Math.floor(n * DT * 5)) + ' ' + (d === 0 ? S.same : S.d(small(d))) + '\n' + (trouble || (who !== 'slip' && !queue.length && n < 1 ? S.wait : S.far)) }

  $('stop').onclick = () => run(false); $('compute').onclick = () => run(true);
  $('one').onclick = () => { run(false); advance(); paint(); say() };
  $('normal').onclick = () => { trouble = ''; x = START.slice(); if (who === 'slip') { typed = Math.round(x[k] * 1000) / 1000; $('value').value = typed.toFixed(3) } begin(START, who); wake() };
  $('input').onclick = () => { if (who !== 'slip') { trouble = ''; pick('slip') } $('value').focus(); $('value').select() };
  document.querySelectorAll('#who input').forEach(i => i.onchange = () => { trouble = ''; pick(i.value); wake() });
  function enter() { const v = +$('value').value.trim().replace(',', '.').replace('−', '-'); if (!$('value').value.trim() || !(Math.abs(v) <= 20)) { trouble = S.num; say(); return } trouble = ''; if (v === typed && n) return; typed = v; begin(from, 'slip'); if (!still) run(true); wake() }
  $('typed').onsubmit = e => { e.preventDefault(); typed = NaN; enter(); $('value').blur() }; $('value').onchange = enter;

  /* ---- drawing ---- */
  let dirty = true, W = 0, ratio = 1; const ring = $('ring'), g = ring.getContext('2d'), tubes = $('tubes'), h = tubes.getContext('2d');
  const fit = (c, r = Math.min(2, devicePixelRatio || 1)) => { const w = Math.round(c.clientWidth * r), q = Math.round(c.clientHeight * r); if (c.width !== w || c.height !== q) { c.width = w; c.height = q } return r };
  // the pole of the printed chart is at (1039,828) of 2080x1959; the ring lies along 45 degrees north and is counted eastwards
  const at = (j, v) => { const a = -Math.PI / 2 - j * 2 * Math.PI / N, r = (610 + 15 * v) * W / 2080; return [1039 * W / 2080 + r * Math.cos(a), 828 * W / 2080 + r * Math.sin(a)] };
  function loop(s, colour, width, alpha) { const P = Array.from({ length: N }, (_, j) => at(j, Math.max(-28, Math.min(34, s[j])))); g.beginPath(); g.moveTo(...P[0]); for (let j = 0; j < N; j++) { const a = P[(j + N - 1) % N], b = P[j], c = P[(j + 1) % N], d = P[(j + 2) % N]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, ...c) } g.closePath(); g.strokeStyle = colour; g.lineWidth = width * ratio; g.globalAlpha = alpha; g.stroke(); g.globalAlpha = 1; return P }
  function paint() {
    ratio = fit(ring); W = ring.width; g.clearRect(0, 0, W, ring.height); g.lineJoin = 'round'; const L = past.length;
    for (let i = 4; i; i--) if (L > i * 9) loop(past[L - 1 - i * 9][0], BLUE, 1, .07 + .05 * (4 - i));
    const Q = loop(y, RED, 4.4, 1), P = loop(x, BLUE, 2.4, 1); g.fillStyle = BLUE; for (const p of P) { g.beginPath(); g.arc(...p, 2.6 * ratio, 0, 7); g.fill() }
    for (const j of over >= 0 && over !== k ? [k, over] : [k]) { g.strokeStyle = INK; g.lineWidth = ratio * (j === k ? 1.4 : .8); g.beginPath(); g.moveTo(...at(j, -11)); g.lineTo(...at(j, 17)); g.stroke(); const t = at(j, -14.5); g.font = `${18 * ratio}px Routed,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5 * ratio; g.strokeStyle = '#d3d5c6'; g.strokeText(j, ...t); g.fillStyle = INK; g.fillText(j, ...t) }
    g.fillStyle = RED; g.beginPath(); g.arc(...Q[k], 4.5 * ratio, 0, 7); g.fill(); g.fillStyle = BLUE; g.beginPath(); g.arc(...P[k], 4.5 * ratio, 0, 7); g.fill();
    if (seen.get(tubes)) glass()
  }
  function glass() { // the three windows of the photograph, 1920x1030
    fit(tubes); const s = tubes.width / 1920; h.setTransform(s, 0, 0, s, 0, 0); h.clearRect(0, 0, 1920, 1030);
    const pane = (a, b, c, d, w) => { h.beginPath(); h.moveTo(...a); h.lineTo(...b); h.lineTo(...c); h.lineTo(...d); h.closePath(); h.save(); h.shadowColor = '#ffe7b0'; h.shadowBlur = 16 * s; h.fillStyle = 'rgba(255,238,200,0.42)'; h.fill(); h.restore(); h.save(); h.clip(); w(); h.restore() };
    const line = (q, y0, dy, c) => { h.beginPath(); const M = 600, L = past.length; for (let i = Math.max(0, L - M); i < L; i++) { const X = 1408 - (L - 1 - i) * 875 / M, Y = y0 + dy - (Math.max(-9, Math.min(14, past[i][q][k])) + 9) / 23 * dy; i === Math.max(0, L - M) ? h.moveTo(X, Y) : h.lineTo(X, Y) } h.strokeStyle = c; h.lineWidth = Math.max(3, 1.7 * ratio / s); h.lineJoin = 'round'; h.stroke() };
    pane([526, 516], [1418, 511], [1418, 581], [526, 585], () => line(0, 519, 59, '#0c2f5a')); pane([529, 646], [1416, 640], [1416, 705], [529, 711], () => line(1, 650, 53, '#9a1d0d'));
    pane([1019, 381], [1360, 379], [1360, 450], [1020, 453], () => { h.fillStyle = '#1c130a'; h.font = '50px Routed,sans-serif'; h.textAlign = 'right'; h.textBaseline = 'middle'; h.fillText((n * DT * 5).toFixed(1), 1335, 418) })
  }
  const seen = new Map, eye = new IntersectionObserver(l => { for (const e of l) seen.set(e.target, e.isIntersecting); dirty = true; if (seen.get($('bands'))) weave(); wake() }); [ring, tubes, $('bands')].forEach(e => eye.observe(e));
  let live = false, then = 0, debt = 0; const shown = () => !document.hidden && (seen.get(ring) || seen.get(tubes));
  function wake() { if (!live) { live = true; then = performance.now(); requestAnimationFrame(frame) } }
  function frame(t) { live = false; if (on && shown()) { debt = Math.min(6, debt + (t - then) / 1000 * RATE); while (debt >= 1) { debt--; if (!advance()) { debt = 0; break } } } then = t; if (dirty && shown()) { dirty = false; paint() } if (t - said > 160) { said = t; say() } if (shown()) { live = true; requestAnimationFrame(frame) } }
  document.addEventListener('visibilitychange', wake); addEventListener('resize', () => { dirty = true; wake(); if (cloth) cloth() }); document.fonts?.ready.then(() => { dirty = true; wake(); if (cloth) cloth() });

  const near = e => { const r = ring.getBoundingClientRect(), a = e.clientX - r.left - r.width * 1039 / 2080, b = e.clientY - r.top - r.width * 828 / 2080, d = Math.hypot(a, b) / r.width * 2080; if (d < 330 || d > 940) return -1; return ((Math.round((-Math.PI / 2 - Math.atan2(b, a)) / (2 * Math.PI) * N) % N) + N) % N };
  ring.addEventListener('click', e => { const j = near(e); if (j >= 0) { trouble = ''; choose(j); wake() } });
  ring.addEventListener('pointermove', e => { const j = e.pointerType === 'mouse' ? near(e) : -1; if (j !== over) { over = j; dirty = true } }); ring.addEventListener('pointerleave', () => { over = -1; dirty = true });
  ring.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], z = { Home: 0, End: N - 1 }[e.key]; if (d || z !== undefined) { e.preventDefault(); choose(d ? (k + d + N) % N : z); wake() } });

  /* ---- the four cloths and the error: ten units of time from the project's start ---- */
  const T = 1000, WHO = ['equations', 'change', 'cnn', 'mlp'], rows = WHO.map(() => new Float32Array((T + 1) * N)), done = [0, 0, 0, 0], err = [0, 1, 2, 3].map(() => new Float32Array(T + 1)); let cloth = null, cur = -1;
  // results/l96_mlp_vs_cnn_rollout_diagnostics.txt
  const SAVED = [null, null, [[.1, .493], [.25, .955], [.5, 2.041], [1, 2.694], [2.5, 5.446], [5, 4.387], [10, 6.318]], [[.1, 2.143], [.25, 4.313], [.5, 6.582], [1, 5.762], [2.5, 9.351], [5, 16.694], [10, 27.716]]], LINE = [null, GREEN, BLUE, RED];
  function weave() {
    if (cloth) return; const pic = WHO.map((_, i) => { const c = document.createElement('canvas'); c.width = T; c.height = N; return c }), from = [0, 0, 0, 0];
    const tint = v => { const u = Math.max(-1, Math.min(1, v < 0 ? v / 8 : v / 13)), a = Math.abs(u) ** .8, c = u < 0 ? [18, 63, 115] : [150, 44, 20]; return c.map((q, i) => [211, 213, 198][i] + (q - [211, 213, 198][i]) * a) };
    let wait = false; const draw = cloth = () => { if (!wait) { wait = true; requestAnimationFrame(() => { wait = false; show() }) } };
    function show() {
      WHO.forEach((_, i) => { const c = $('b' + i), x = c.getContext('2d'), m = done[i] - from[i]; if (m > 0) { const q = pic[i].getContext('2d'), I = q.createImageData(m, N); for (let t = 0; t < m; t++) for (let j = 0; j < N; j++) { const o = 4 * (j * m + t), [r, g, b] = tint(rows[i][(from[i] + t + 1) * N + j]); I.data[o] = r; I.data[o + 1] = g; I.data[o + 2] = b; I.data[o + 3] = 255 } q.putImageData(I, from[i], 0); from[i] = done[i] } fit(c); x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, c.width, c.height); x.drawImage(pic[i], 0, 0, c.width, c.height); if (cur >= 0) { x.fillStyle = INK; x.fillRect(cur / T * c.width, 0, Math.max(1, ratio), c.height) } });
      const c = $('curve'), x = c.getContext('2d'), r = fit(c), w = c.width / r, H = c.height / r; x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, H); const X = t => t / 10 * w, Y = v => H - 26 - v / 29 * (H - 40); x.font = '16px Routed,sans-serif'; x.textBaseline = 'middle';
      const lm = innerWidth < 900 ? 20 : 48; for (const v of [0, 10, 20]) { x.fillStyle = '#16242b44'; x.fillRect(0, Y(v), w, 1); x.fillStyle = INK; x.textAlign = 'left'; if (v) x.fillText(v, lm, Y(v) - 11) } x.textAlign = 'center'; for (const t of [2, 4, 6, 8]) { x.fillStyle = INK; x.fillText(t === 2 ? S.time + ' 2' : t, X(t), H - 11) }
      for (const i of [3, 2, 1]) { x.beginPath(); for (let t = 0; t <= Math.min(done[i], done[0]); t++) x.lineTo(X(t * DT), Y(err[i][t])); x.strokeStyle = LINE[i]; x.lineWidth = 2; x.stroke(); if (SAVED[i]) { x.lineWidth = 1.5; for (const [t, v] of SAVED[i]) { const a = Math.min(X(t), w - 7), b = Y(v); x.beginPath(); x.moveTo(a - 5, b - 5); x.lineTo(a + 5, b + 5); x.moveTo(a + 5, b - 5); x.lineTo(a - 5, b + 5); x.stroke() } } }
      x.textAlign = 'left'; [[3, 6.3, 24.4], [2, 7.2, 10.8], [1, 3.3, 8.2]].forEach(([i, t, v]) => { x.fillStyle = LINE[i]; x.fillText(S.names[i - 1], X(t), Y(v)) });
      if (cur >= 0) { x.fillStyle = INK; x.fillRect(X(cur * DT), 0, 1, H - 26) }
      const t = cur >= 0 ? cur : T; $('read').textContent = done.every(d => d >= t) ? S.read(fix(t * DT, 2), [1, 2, 3].map(i => fix(err[i][t], 1))) : trouble2
    }
    let trouble2 = ''; WHO.forEach((w, i) => { rows[i].set(START); const mine = ask('cloth' + i, w, START, T, d => { if (d.id !== mine && d.id !== -1) return; if (d.error) { trouble2 = S.bad; draw(); return } rows[i].set(d.rows, (d.at + 1) * N); done[i] = d.at + d.rows.length / N; for (let j = 1; j < 4; j++) for (let t = Math.min(sofar[j], done[j]); t <= Math.min(done[0], done[j]); t++) { err[j][t] = apart(rows[0].subarray(t * N, t * N + N), rows[j].subarray(t * N, t * N + N)); sofar[j] = t } draw() }) }); draw()
  }
  const sofar = [0, 0, 0, 0];
  $('bands').addEventListener('pointermove', e => { cur = Math.max(0, Math.min(T, Math.round(e.clientX / $('bands').clientWidth * T))); cloth?.() }); $('bands').addEventListener('pointerleave', () => { cur = -1; cloth?.() });

  typed = Math.round(START[k] * 1000) / 1000; $('value').value = typed.toFixed(3); begin(START, 'slip'); if (still) { for (let i = 0; i < 480; i++) advance() } run(on); wake(); say()
})();
