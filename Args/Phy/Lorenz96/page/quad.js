// The dial. 1: the ring of forty numbers and its two hands (the runs are those of the page before, computed by core.js).
// 2: the hands of the drawn dials. 3: Lorenz-63, the equations and two networks from the same start (l63.js).
(function () {
  'use strict';
  const { N, DT, step, apart } = L96, $ = i => document.getElementById(i), it = window.CP_LANGUAGE === 'it', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // the project's own first test state (data/l96_small.npz, test[0])
  const START = Float64Array.from([2.4340355413547794,-3.7621137967269846,-0.4857268289774586,-3.2704357470009593,8.893043284889961,0.10533513721016446,-1.8703091902111335,-1.6468139150138157,7.014818957766726,-1.6133526460506389,-0.747139565461616,-2.447750191001393,4.426239841427141,4.822139664990869,-6.299829715315089,3.6836471251437564,6.939999877505877,3.470724393671577,4.250751567820321,4.310268634531824,-1.4563057057258346,-1.622587179845546,0.26983851726934815,2.859920213827981,8.50693690580519,-1.1886382818022256,-1.2028229716506287,0.15034200516982527,2.5620927931849833,6.573663412736464,7.368844809539731,-1.1660160565318702,4.390702360726619,4.200288647920653,5.787228419982739,7.20615349811953,0.08595033751856646,4.529252572399231,6.434632566721228,4.480901534620525]);
  const INK = '#22160b', BLUE = '#123f73', RED = '#a92716', ORANGE = '#b4410e', VIOLET = '#53298c', BRASS = '#dabb6f', RATE = 50; // steps in a second
  const ring = $('ring'), LOST = +ring.dataset.lost, TURN = +ring.dataset.turn;
  const S = it ? {
    held: (k, v) => `La variabile ${k} valeva ${v}. Riscritta come`, t: (t, d) => `Tempo ${t}, giorno ${d}.`, same: 'Le due linee coincidono.', d: v => `Le due linee distano ${v}.`, far: 'Due stati del tempo senza nulla in comune distano circa 5.', wait: 'Si leggono i pesi della rete.', bad: 'La rete non si è aperta. Le equazioni continuano.',
    which: k => `la variabile ${k}. Sopra le equazioni, sotto l'altra linea, a destra i giorni passati. Lorenz contava cinque giorni per unità di tempo.`, num: 'Serve un numero fra −20 e 20.', val: (k, v) => `variabile ${k}, valore ${v}`, lost: t => `La lancetta rossa si è fermata a ${t}.`,
    fly: [['Un passo alla volta', 'Fino a cinque passi'], (a, b) => `${a} unità di tempo, ${b} tempi di Lyapunov.`, t => `con la verità, ${t}.`, 'con la verità per tutto il giro.']
  } : {
    held: (k, v) => `Variable ${k} was ${v}. Typed again as`, t: (t, d) => `Time ${t}, day ${d}.`, same: 'The two lines are one.', d: v => `The two lines are ${v} apart.`, far: 'Two weathers with nothing in common are about 5 apart.', wait: 'Reading the weights of the network.', bad: 'The network did not open. The equations go on.',
    which: k => `variable ${k}. The equations above, the other line below, the days gone by on the right. Lorenz counted five days for one unit of time.`, num: 'It takes a number between −20 and 20.', val: (k, v) => `variable ${k}, value ${v}`, lost: t => `The red hand stopped at ${t}.`,
    fly: [['One step at a time', 'Up to five steps'], (a, b) => `${a} time units, ${b} Lyapunov times.`, t => `with the truth, ${t}.`, 'with the truth for the whole turn.']
  };
  const fix = (v, n) => v.toFixed(n).replace('-', '−'), small = v => v >= .1 ? fix(v, 1) : v >= 1e-6 ? v.toFixed(Math.min(7, 1 - Math.floor(Math.log10(v)))) : '0.000001';
  const turn = (id, a) => $(id).setAttribute('transform', `rotate(${a.toFixed(3)})`);

  /* ---- the two runs ---- */
  let x = START.slice(), y = START.slice(), from = START.slice(), n = 0, k = 3, who = 'slip', typed = 0, on = !still, trouble = '', job = 0, queue = [], tail = null, asked = false, over = -1, lost = -1;
  const SPAN = Math.round(TURN / DT), GAP = Math.round(SPAN / 12), trace = new Float32Array(SPAN), TR = JSON.parse(ring.dataset.trace); // the distance between the two lines at each step of the last turn
  let past = []; // [state of the equations, state of the other] of the last steps
  let worker = null; const listen = {};
  function ask(tag, who, start, steps, got) { if (!worker) { worker = new Worker('page/core.js'); worker.onmessage = e => listen[e.data.tag]?.(e.data); worker.onerror = e => { for (const t in listen) listen[t]({ id: -1, error: e.message || 'worker' }) } } listen[tag] = got; worker.postMessage({ id: ++job, tag, who, from: Array.from(start), steps }); return job }
  function more() { if (asked || who === 'slip') return; asked = true; let left = 400; const mine = ask('line', who, tail || from, left, d => { if (d.id !== mine && d.id !== -1) return; if (d.error) { trouble = S.bad; asked = false; pick('slip'); say(); return } for (let i = 0; i < d.rows.length; i += N) queue.push(d.rows.subarray(i, i + N)); tail = d.end; left -= d.rows.length / N; if (!left) asked = false; dirty = true }) }
  function begin(at, w) { // both lines, and both hands, leave from the same state
    who = w; from = Float64Array.from(at); x = from.slice(); y = from.slice(); n = 0; lost = -1; past = []; queue = []; tail = null; asked = false;
    if (w === 'slip') { typed = Number.isFinite(typed) ? typed : 0; y[k] = typed } else more();
    past.push([x, y]); $('typed').classList.toggle('off', w !== 'slip'); { const hs = S.held(k, fix(from[k], 6)), cut = hs.indexOf('. ') + 1; $('held').textContent = hs.slice(0, cut); $('again').textContent = hs.slice(cut + 1) } $('which').textContent = S.which(k); dirty = true
  }
  function advance() {
    if (who !== 'slip') { if (queue.length < 200) more(); if (!queue.length) return false; y = queue.shift() } else y = step(y);
    x = step(x); n++; past.push([x, y]); if (past.length > 700) past.shift();
    const d = apart(x, y); trace[n % SPAN] = d; if (lost < 0 && !(d < LOST)) lost = n; // the second hand stays where the forecast is lost
    return dirty = true
  }
  function pick(w) { document.querySelector(`#who [value=${w}]`).checked = true; const at = x; who = w; if (w === 'slip') { typed = Math.round(at[k] * 1000) / 1000; $('value').value = typed.toFixed(3) } begin(at, w) }
  function choose(j) { k = j; ring.setAttribute('aria-valuenow', k); if (who === 'slip') { typed = Math.round(x[k] * 1000) / 1000; $('value').value = typed.toFixed(3); begin(x, 'slip') } else { $('which').textContent = S.which(k); dirty = true } ring.setAttribute('aria-valuetext', S.val(k, fix(x[k], 2))) }
  function run(v) { on = v; $('stop').setAttribute('aria-pressed', !v); $('compute').setAttribute('aria-pressed', v); dirty = true; if (v) wake() }
  let said = 0; function say() { const d = apart(x, y); $('now').textContent = S.t(fix(n * DT, 2), Math.floor(n * DT * 5)) + ' ' + (d === 0 ? S.same : S.d(small(d))) + '\n' + (trouble || (who !== 'slip' && !queue.length && n < 1 ? S.wait : lost >= 0 ? S.lost(fix(lost * DT, 2)) : S.far)) }

  $('stop').onclick = () => run(false); $('compute').onclick = () => run(true);
  $('one').onclick = () => { run(false); advance(); paint(); say() };
  $('normal').onclick = () => { trouble = ''; x = START.slice(); if (who === 'slip') { typed = Math.round(x[k] * 1000) / 1000; $('value').value = typed.toFixed(3) } begin(START, who); wake() };
  $('input').onclick = () => { if (who !== 'slip') { trouble = ''; pick('slip') } $('value').focus(); $('value').select() };
  document.querySelectorAll('#who input').forEach(i => i.onchange = () => { trouble = ''; pick(i.value); wake() });
  function enter() { const v = +$('value').value.trim().replace(',', '.').replace('−', '-'); if (!$('value').value.trim() || !(Math.abs(v) <= 20)) { trouble = S.num; say(); return } trouble = ''; if (v === typed && n) return; typed = v; begin(from, 'slip'); if (!still) run(true); wake() }
  $('typed').onsubmit = e => { e.preventDefault(); typed = NaN; enter(); $('value').blur() }; $('value').onchange = enter;

  /* ---- drawing ---- */
  let dirty = true, W = 0, ratio = 1; const g = ring.getContext('2d'), tubes = $('tubes'), h = tubes.getContext('2d');
  const fit = (c, r = Math.min(2, devicePixelRatio || 1)) => { const w = Math.round(c.clientWidth * r), q = Math.round(c.clientHeight * r); if (c.width !== w || c.height !== q) { c.width = w; c.height = q } return r };
  // the pole of the engraved chart is the pivot of the hands; the ring lies along 45 degrees north and is counted eastwards. 2600 = units of the printed chart across the dial
  const at = (j, v) => { const a = -Math.PI / 2 - j * 2 * Math.PI / N, r = (610 + 15 * v) * W / 2600; return [W / 2 + r * Math.cos(a), W / 2 + r * Math.sin(a)] };
  function loop(s, colour, width, alpha) { const P = Array.from({ length: N }, (_, j) => at(j, Math.max(-28, Math.min(30, s[j])))); g.beginPath(); g.moveTo(...P[0]); for (let j = 0; j < N; j++) { const a = P[(j + N - 1) % N], b = P[j], c = P[(j + 1) % N], d = P[(j + 2) % N]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, ...c) } g.closePath(); g.strokeStyle = colour; g.lineWidth = width * ratio; g.globalAlpha = alpha; g.stroke(); g.globalAlpha = 1; return P }
  function paint() {
    ratio = fit(ring); W = ring.width; g.clearRect(0, 0, W, ring.height); g.lineJoin = 'round'; const L = past.length, z = Math.max(.72, Math.min(1, W / ratio / 640));
    if (n > 1) { // the red trace: one turn is TURN time units, the radius is the distance on a scale of decades; the newest part wipes the oldest
      const c0 = W / 2, rr = d => (TR.r0 + (Math.log10(Math.min(10 ** TR.hi, Math.max(10 ** TR.lo, d))) - TR.lo) / (TR.hi - TR.lo) * (TR.r1 - TR.r0)) * W / 200, xy = i => { const a = i / SPAN * 2 * Math.PI - Math.PI / 2, r = rr(trace[i % SPAN]); return [c0 + r * Math.cos(a), c0 + r * Math.sin(a)] }, first = Math.max(1, n - SPAN + GAP);
      g.beginPath(); let pen = false; for (let i = first; i <= n; i++) { if (!(trace[i % SPAN] > 0)) { pen = false; continue } const p = xy(i); pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true } g.strokeStyle = RED; g.lineWidth = 1.8 * z * ratio; g.stroke();
      if (lost >= first) { g.fillStyle = RED; g.beginPath(); g.arc(...xy(lost), 3.4 * z * ratio, 0, 7); g.fill() }
    }
    for (let i = 4; i; i--) if (L > i * 9) loop(past[L - 1 - i * 9][0], BLUE, 1, .07 + .05 * (4 - i));
    const Q = loop(y, RED, 4.4 * z, 1), P = loop(x, BLUE, 2.4 * z, 1); g.fillStyle = BLUE; for (const p of P) { g.beginPath(); g.arc(...p, 2.6 * z * ratio, 0, 7); g.fill() }
    for (const j of over >= 0 && over !== k ? [over, k] : [k]) { const mine = j === k, t = at(j, -14), R = 13.5 * z * ratio; g.strokeStyle = mine ? BLUE : INK; g.lineWidth = ratio * (mine ? 1.7 : .8); g.beginPath(); g.moveTo(...at(j, -9)); g.lineTo(...at(j, 15)); g.stroke(); g.beginPath(); g.arc(...t, R, 0, 7); g.fillStyle = mine ? BLUE : BRASS; g.fill(); g.lineWidth = ratio * 1.3; g.strokeStyle = mine ? BRASS : INK; g.stroke(); g.font = `${17 * z * ratio}px Routed,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = mine ? '#f1e8d5' : INK; g.fillText(j, t[0], t[1] + .5 * ratio) }
    g.fillStyle = RED; g.beginPath(); g.arc(...Q[k], 4.5 * z * ratio, 0, 7); g.fill(); g.fillStyle = BLUE; g.beginPath(); g.arc(...P[k], 4.5 * z * ratio, 0, 7); g.fill();
    turn('h0', n * DT / TURN * 360); turn('h1', (lost < 0 ? n : lost) * DT / TURN * 360);
    if (seen.get(tubes)) glass()
  }
  function glass() { // the three windows of the photograph, 1920x1030
    fit(tubes); const s = tubes.width / 1920; h.setTransform(s, 0, 0, s, 0, 0); h.clearRect(0, 0, 1920, 1030);
    const pane = (a, b, c, d, w) => { h.beginPath(); h.moveTo(...a); h.lineTo(...b); h.lineTo(...c); h.lineTo(...d); h.closePath(); h.save(); h.shadowColor = '#ffe7b0'; h.shadowBlur = 16 * s; h.fillStyle = 'rgba(255,238,200,0.42)'; h.fill(); h.restore(); h.save(); h.clip(); w(); h.restore() };
    const line = (q, y0, dy, c) => { h.beginPath(); const M = 600, L = past.length; for (let i = Math.max(0, L - M); i < L; i++) { const X = 1408 - (L - 1 - i) * 875 / M, Y = y0 + dy - (Math.max(-9, Math.min(14, past[i][q][k])) + 9) / 23 * dy; i === Math.max(0, L - M) ? h.moveTo(X, Y) : h.lineTo(X, Y) } h.strokeStyle = c; h.lineWidth = Math.max(3, 1.7 * ratio / s); h.lineJoin = 'round'; h.stroke() };
    pane([526, 516], [1418, 511], [1418, 581], [526, 585], () => line(0, 519, 59, '#0c2f5a')); pane([529, 646], [1416, 640], [1416, 705], [529, 711], () => line(1, 650, 53, '#9a1d0d'));
    pane([1019, 381], [1360, 379], [1360, 450], [1020, 453], () => { h.fillStyle = '#1c130a'; h.font = '50px Routed,sans-serif'; h.textAlign = 'right'; h.textBaseline = 'middle'; h.fillText((n * DT * 5).toFixed(1), 1335, 418) })
  }
  const seen = new Map, eye = new IntersectionObserver(l => { for (const e of l) seen.set(e.target, e.isIntersecting); dirty = true; wake() }); [ring, tubes].forEach(e => eye.observe(e));
  let live = false, then = 0, debt = 0; const shown = () => !document.hidden && (seen.get(ring) || seen.get(tubes));
  function wake() { if (!live) { live = true; then = performance.now(); requestAnimationFrame(frame) } }
  function frame(t) { live = false; if (on && shown()) { debt = Math.min(6, debt + (t - then) / 1000 * RATE); while (debt >= 1) { debt--; if (!advance()) { debt = 0; break } } } then = t; if (dirty && shown()) { dirty = false; paint() } if (t - said > 160) { said = t; say() } if (shown()) { live = true; requestAnimationFrame(frame) } }
  document.addEventListener('visibilitychange', wake); addEventListener('resize', () => { dirty = true; wake() }); document.fonts?.ready.then(() => { dirty = true; wake() });

  const near = e => { const r = ring.getBoundingClientRect(), a = e.clientX - r.left - r.width / 2, b = e.clientY - r.top - r.width / 2, d = Math.hypot(a, b) / r.width * 2600; if (d < 330 || d > 940) return -1; return ((Math.round((-Math.PI / 2 - Math.atan2(b, a)) / (2 * Math.PI) * N) % N) + N) % N };
  ring.addEventListener('click', e => { const j = near(e); if (j >= 0) { trouble = ''; choose(j); wake() } });
  ring.addEventListener('pointermove', e => { const j = e.pointerType === 'mouse' ? near(e) : -1; if (j !== over) { over = j; dirty = true } }); ring.addEventListener('pointerleave', () => { over = -1; dirty = true });
  ring.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], z = { Home: 0, End: N - 1 }[e.key]; if (d || z !== undefined) { e.preventDefault(); choose(d ? (k + d + N) % N : z); wake() } });

  typed = Math.round(START[k] * 1000) / 1000; $('value').value = typed.toFixed(3); begin(START, 'slip'); if (still) { for (let i = 0; i < 1500 && (lost < 0 || n < lost + 40); i++) advance() } run(on); wake(); say();

  /* ---- 2. the hands of the drawn dials leave from zero when their dial comes into view, and each stops at its number ---- */
  const sweeps = [...document.querySelectorAll('svg.sweep')];
  if (!still && sweeps.length) {
    const zero = s => s.querySelectorAll('.hand').forEach(q => q.setAttribute('transform', 'rotate(0)')); sweeps.forEach(zero);
    const io = new IntersectionObserver(l => l.forEach(e => {
      if (!e.isIntersecting) return; io.unobserve(e.target); const hs = [...e.target.querySelectorAll('.hand')], t0 = performance.now();
      (function f(t) { const a = Math.max(0, t - t0) / 1000 * 150; let left = false; for (const q of hs) { const A = +q.dataset.a; q.setAttribute('transform', `rotate(${Math.min(a, A).toFixed(2)})`); if (a < A) left = true } if (left) requestAnimationFrame(f) })(t0)
    }), { threshold: .4 }); sweeps.forEach(s => io.observe(s))
  }

  /* ---- 3. Lorenz-63: the true path engraved in the plate, and two networks that leave with the truth from the start the hand chooses ---- */
  const c = $('fly'); if (!c || !window.L63) return;
  const F = JSON.parse(c.dataset.fig), { path, net, apart: far, EVERY, NET_DT } = L63, q = c.getContext('2d');
  const P = path(Float64Array.from(F.origin), F.points), M = Math.round(F.end / L63.H), MOST = Math.round(F.end / NET_DT), LAST = F.points - M, U = .0135; // U: one unit of x or z, as a share of the dial
  const X = i => .5 + P[3 * i] * U, Y = i => .5 - (P[3 * i + 2] - 24) * U, COL = [ORANGE, VIOLET];
  const nets = [null, null], runs = [0, 1].map(() => new Float64Array(3 * (MOST + 1))), done = [0, 0], gone = [-1, -1];
  let i0 = F.start, t = 0, state = '', busy = false, vis = false, plate = null, need = true, was = 0;
  function start(i) { i0 = Math.max(0, Math.min(LAST, Math.round(i))); t = 0; for (const j of [0, 1]) { done[j] = 0; gone[j] = -1; runs[j].set(P.subarray(3 * i0, 3 * i0 + 3)) } c.setAttribute('aria-valuenow', i0); need = true; go() }
  function load() { if (state) return; state = 'wait'; Promise.all(['one', 'five'].map(f => fetch('page/l63_' + f + '.bin').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer() }).then(net))).then(a => { nets[0] = a[0]; nets[1] = a[1]; state = 'ok'; need = true; go() }).catch(() => { state = 'bad'; need = true; go() }) }
  function compute() { // a few steps at a time: never a long stop
    let left = 24; const truth = P.subarray(3 * i0);
    for (const j of [0, 1]) while (nets[j] && gone[j] < 0 && done[j] < MOST && (done[j] + 1) * NET_DT <= t + 1e-9 && left-- > 0) { const d = ++done[j]; nets[j](runs[j].subarray(3 * d - 3, 3 * d), runs[j].subarray(3 * d, 3 * d + 3)); if (!(far(runs[j], 3 * d, truth, 3 * EVERY * d) < F.half)) gone[j] = d; need = true }
    return [0, 1].some(j => nets[j] && gone[j] < 0 && done[j] < MOST && (done[j] + 1) * NET_DT <= t + 1e-9)
  }
  function engrave(w) { plate = document.createElement('canvas'); plate.width = plate.height = w; const e = plate.getContext('2d'); e.beginPath(); for (let i = 0; i <= F.points; i++) e.lineTo(X(i) * w, Y(i) * w); e.strokeStyle = INK; e.globalAlpha = .34; e.lineWidth = Math.max(1, w / 900); e.lineJoin = 'round'; e.stroke() }
  function draw() {
    const r = fit(c), w = c.width, z = Math.max(.7, Math.min(1, w / r / 600)); if (!plate || plate.width !== w) engrave(w); q.clearRect(0, 0, w, w); q.drawImage(plate, 0, 0); q.lineJoin = q.lineCap = 'round';
    const upto = Math.min(M, Math.round(t / L63.H)), cut = gone[0] >= 0 && gone[1] >= 0 ? Math.min(upto, Math.max(gone[0], gone[1]) * EVERY) : upto;
    q.beginPath(); for (let i = 0; i <= cut; i++) q.lineTo(X(i0 + i) * w, Y(i0 + i) * w); q.strokeStyle = BLUE; q.lineWidth = 1.8 * z * r; q.stroke();
    if (cut < upto) { q.beginPath(); for (let i = cut; i <= upto; i++) q.lineTo(X(i0 + i) * w, Y(i0 + i) * w); q.globalAlpha = .45; q.lineWidth = r; q.stroke(); q.globalAlpha = 1 }
    for (const j of [0, 1]) if (done[j]) { const R = runs[j], px = d => (.5 + R[3 * d] * U) * w, py = d => (.5 - (R[3 * d + 2] - 24) * U) * w, D = done[j]; q.beginPath(); q.moveTo(px(0), py(0)); for (let d = 0; d < D; d++) { const a = Math.max(0, d - 1), b = Math.min(D, d + 2); q.bezierCurveTo(px(d) + (px(d + 1) - px(a)) / 6, py(d) + (py(d + 1) - py(a)) / 6, px(d + 1) - (px(b) - px(d)) / 6, py(d + 1) - (py(b) - py(d)) / 6, px(d + 1), py(d + 1)) } q.strokeStyle = COL[j]; q.lineWidth = (j ? 3.6 : 5.6) * z * r; q.stroke(); if (gone[j] >= 0) { q.fillStyle = COL[j]; q.beginPath(); q.arc(px(D), py(D), 6 * z * r, 0, 7); q.fill(); q.strokeStyle = BRASS; q.lineWidth = 1.5 * r; q.stroke() } }
        q.fillStyle = BLUE; q.beginPath(); q.arc(X(i0 + upto) * w, Y(i0 + upto) * w, 4 * z * r, 0, 7); q.fill();
    q.beginPath(); q.arc(X(i0) * w, Y(i0) * w, 9 * z * r, 0, 7); q.fillStyle = BLUE; q.fill(); q.strokeStyle = BRASS; q.lineWidth = 2 * r; q.stroke(); q.beginPath(); q.arc(X(i0) * w, Y(i0) * w, 13.5 * z * r, 0, 7); q.strokeStyle = BLUE; q.lineWidth = 1.2 * r; q.stroke();
    turn('f0', t / F.turn * 360); for (const j of [0, 1]) turn('f' + (j + 1), (gone[j] >= 0 ? gone[j] * NET_DT : Math.min(t, done[j] * NET_DT)) / F.turn * 360);
    for (const j of [0, 1]) $('fr' + j).textContent = S.fly[0][j] + ': ' + (state === 'bad' ? S.bad : state !== 'ok' ? S.wait : gone[j] >= 0 ? S.fly[1](fix(gone[j] * NET_DT, 2), fix(gone[j] * NET_DT / F.lyapunov, 1)) : done[j] >= MOST ? S.fly[3] : S.fly[2](fix(done[j] * NET_DT, 2)))
  }
  function go() { if (!busy) { busy = true; was = performance.now(); requestAnimationFrame(tick) } }
  function tick(now) {
    busy = false; if (!vis || document.hidden) return; const behind = compute();
    if (!behind && t < F.end) { t = still ? F.end : Math.min(F.end, t + Math.min(.1, (now - was) / 1000) * 1.6); need = true } was = now;
    if (need) { need = false; draw() } if (behind || t < F.end || compute()) go()
  }
  new IntersectionObserver(l => { if (l[0].isIntersecting) load() }, { rootMargin: '900px' }).observe(c);
  new IntersectionObserver(l => { vis = l[0].isIntersecting; need = true; go() }).observe(c);
  document.addEventListener('visibilitychange', go); addEventListener('resize', () => { need = true; go() }); document.fonts?.ready.then(() => { need = true; go() });
  // the nearest point of the engraving; while the hand slides, a point of the same loop is preferred, so the dot does not hop between loops
  const touch = (e, slide) => { const r = c.getBoundingClientRect(), a = (e.clientX - r.left) / r.width, b = (e.clientY - r.top) / r.width; let best = -1, bd = .012; for (let i = 0; i <= LAST; i += 2) { let d = (X(i) - a) ** 2 + (Y(i) - b) ** 2; if (slide && Math.abs(i - i0) > 160) d += .0036; if (d < bd) { bd = d; best = i } } if (best >= 0 && best !== i0) start(best) };
  // a mouse moves the start at once. A finger moves it with a touch (lifted within 10 px) or by sliding sideways; a scroll up or down that begins here leaves it alone. Twice, or Home: back to the first start
  let down = null;
  c.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse', slide: false }; if (down.mouse) { try { c.setPointerCapture(e.pointerId) } catch (_) { } touch(e, false) } });
  c.addEventListener('pointermove', e => { if (!down) return; if (down.mouse) { touch(e, true); return } const dx = e.clientX - down.x, dy = e.clientY - down.y; if (!down.slide && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { down.slide = true; try { c.setPointerCapture(e.pointerId) } catch (_) { } } if (down.slide) touch(e, true) });
  c.addEventListener('pointerup', e => { if (down && !down.mouse && !down.slide && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10) touch(e, false); down = null });
  c.addEventListener('pointercancel', () => { down = null });
  c.addEventListener('dblclick', e => { e.preventDefault(); start(F.start) });
  c.addEventListener('keydown', e => { const d = { ArrowRight: 25, ArrowUp: 25, ArrowLeft: -25, ArrowDown: -25 }[e.key], z = { Home: F.start, End: LAST }[e.key]; if (d || z !== undefined) { e.preventDefault(); start(d ? i0 + d : z) } });
  c.setAttribute('aria-valuemax', LAST); start(i0);
  window.FLY = { start, get now() { return { start: i0, state, t, done: done.slice(), lost: gone.map(d => d < 0 ? null : +(d * NET_DT).toFixed(2)), from: Array.from(P.subarray(3 * i0, 3 * i0 + 3)) } } };
})();
