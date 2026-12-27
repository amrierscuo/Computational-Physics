/* The three-body scenes for cinema.js. Every position comes from calcoli.js, the tested port of assignment2a.py: its own numbers at each of his 10000 times, and between two of them the same equations integrated in small steps.
   In the page: Tre.open(text of calcoli.js) once, then Tre.scene('alpha', C) -> a scene for Cinema(canvas, scene). In node: require('./tre.js').open() */
(function (root) {
  'use strict';
  var BLUE = '#5b78ff', RED = '#ff4438', PINK = '#ff40ea', IDS = ['1', '2', '3'], YEAR = 365 * 86400, SQ = Math.sqrt;

  /* the port keeps only the positions: the same source, also keeping the velocities, so that the way between two points can be followed */
  function open(text) {
    if (!text) text = require('fs').readFileSync('\\\\?\\' + require('path').join(__dirname, '../../fc/calcoli.js'), 'utf8');
    var a = 'wide[9 * i + q] = w[q];', b = 'for (q = 0; q < 9; q++) ' + a, all = new Float64Array(18 * 10000), m = { exports: {} };
    if (text.split(a).length !== 2 || text.split(b).length !== 2 || text.split('solve: solve,').length !== 2) throw Error('calcoli.js has changed');
    new Function('module', 'self', 'ALL', text.replace(b, '{ ' + b + ' ALL.set(w, 18 * i); }').replace('solve: solve,', 'solve: solve, f: threeBodies,'))(m, undefined, all);
    var C = m.exports; C.all = all; C.dt = C.t_end / (C.points - 1); C.year = C.dt * C.t_nd / YEAR; /* years between two of his points */ return C;
  }

  /* one step of the classical fourth order method, small near an encounter */
  function stepper(C, f) {
    var k = [0, 1, 2, 3].map(function () { return new Float64Array(18); }), z = new Float64Array(18), q; f = f || C.f;
    return function (w, left, part) { var near = f(w, k[0]), h = Math.min(left, (part || .008) * near * SQ(near)); for (q = 0; q < 18; q++) z[q] = w[q] + h / 2 * k[0][q]; f(z, k[1]); for (q = 0; q < 18; q++) z[q] = w[q] + h / 2 * k[1][q]; f(z, k[2]); for (q = 0; q < 18; q++) z[q] = w[q] + h * k[2][q]; f(z, k[3]); for (q = 0; q < 18; q++) w[q] += h / 6 * (k[0][q] + 2 * k[1][q] + 2 * k[2][q] + k[3][q]); return h; };
  }
  function nearest(w) { var m = 9; [[0, 1], [0, 2], [1, 2]].forEach(function (p) { m = Math.min(m, Math.hypot(w[3 * p[0]] - w[3 * p[1]], w[3 * p[0] + 1] - w[3 * p[1] + 1], w[3 * p[0] + 2] - w[3 * p[1] + 2])); }); return m; }

  /* rows of 9 positions with their time in points; a new row whenever a star has turned by `angle` degrees */
  function rows(w, one, i, T, X, go, angle, stop) {
    var left = one, at = i, was = [0, 1, 2].map(function (b) { return [w[9 + 3 * b], w[10 + 3 * b], w[11 + 3 * b]]; }), c = Math.cos(angle * Math.PI / 180), b, v, turned;
    while (left > one * 1e-9) {
      if (stop && nearest(w) < stop) return true; left -= go(w, left); if (left <= one * 1e-9) break; turned = false;
      for (b = 0; b < 3; b++) { v = was[b]; var x = w[9 + 3 * b], y = w[10 + 3 * b], z = w[11 + 3 * b], l = Math.hypot(x, y, z) * Math.hypot(v[0], v[1], v[2]); if (l > 1e-18 && (x * v[0] + y * v[1] + z * v[2]) / l < c) turned = true; }
      if (turned || one - left - (at - i) * one > one / 3) { at = i + (one - left) / one; T.push(at); for (b = 0; b < 9; b++) X.push(w[b]); was = [0, 1, 2].map(function (b) { return [w[9 + 3 * b], w[10 + 3 * b], w[11 + 3 * b]]; }); }
    }
    return false;
  }
  /* touch: his run ends where the stars meet; go on from the point before until they are this close, and stop there. tol: the port's tolerance, his 1e-10 when left out */
  function run(C, name, last, angle, touch, tol) {
    var S = C.solve(name, tol), T = [], X = [], w = new Float64Array(18), go = stepper(C), i, q; C.all.set(C.starts[name], 0); if (S.met) last = Math.min(last, S.count - 1);
    for (i = 0; i <= last; i++) { for (q = 0; q < 18; q++) w[q] = C.all[18 * i + q]; T.push(i); for (q = 0; q < 9; q++) X.push(S.wide[9 * i + q]); if (i < last || (S.met && touch)) if (rows(w, C.dt, i, T, X, go, angle || 1.2, touch)) { T.push(i + 1 - 1e-6); for (q = 0; q < 9; q++) X.push(w[q]); break; } }
    if (S.met && touch) { T.pop(); X.length -= 9; }
    return { T: T, X: X, n: T.length, met: S.met, count: S.count, wide: S.wide };
  }
  function split(X, n) { return [0, 1, 2].map(function (b) { var o = new Float32Array(3 * n); for (var i = 0; i < n; i++) { o[3 * i] = X[9 * i + 3 * b]; o[3 * i + 1] = X[9 * i + 3 * b + 1]; o[3 * i + 2] = X[9 * i + 3 * b + 2]; } return o; }); }
  function bodies(X, n) { return split(X, n).map(function (x, b) { return { id: IDS[b], colour: [BLUE, RED, PINK][b], xyz: x }; }); }

  /* two starts that are not in his file. twin: his mirrored start with the first star moved by a millionth. eight: the closed orbit found by Moore (1993), proved by Chenciner and Montgomery (2000), numbers by Simo; written in his units, so that his equations move it */
  function more(C) {
    var t = C.starts.mirrored.slice(), v = SQ(C.K1 / C.K2), x = .97000436, y = -.24308753, u = -.93240737, w = -.86473146; t[0] += 1e-6; C.starts.twin = t;
    C.starts.eight = [x, y, 0, -x, -y, 0, 0, 0, 0, -u / 2 * v, -w / 2 * v, 0, -u / 2 * v, -w / 2 * v, 0, u * v, w * v, 0]; C.eightTurn = 6.32591398 / SQ(C.K1 * C.K2) / C.dt; /* one turn, in points */
  }

  /* what each film shows: his start, the last of his points, seconds (or pace: [point, points a frame], …), camera. still = the second of the poster */
  var FILM = {
    lagrange: { run: 'lagrange', last: 6900, seconds: 18.4, still: 15.6, camera: { to: [54, -34] } },
    euler: { run: 'euler', last: 1865, seconds: 12, still: 6, camera: { to: [32, -84], drift: -3, fov: 60 }, q: { camera: { to: [46, -84], drift: -3, fov: 60 } } },
    'euler-off': { run: 'nudged', last: 2400, seconds: 16, still: 7.6, camera: { to: [50, -46] } },
    alpha: { run: 'alpha', last: 640, seconds: 15, still: 9.4, camera: { to: [-32, -98], drift: -1.6 } },
    mirror: { run: 'mirrored', last: 2150, seconds: 17, still: 8.2, camera: { to: [-28, -84], drift: -1.4 } },
    slower: { run: 'slower', last: 7720, pace: [[0, 2.6], [130, 2.6], [420, 30.92], [6900, 30.92], [7230, 2.6], [7720, 2.6]], still: 16.4, camera: { to: [-20, -32], drift: 1.6 } },
    isosceles: { run: 'isosceles', last: 2600, seconds: 17.3, still: 10, camera: { to: [54, -40] } },
    rest: { run: 'rest', last: 200, seconds: 9, still: 7.6, touch: .02, camera: { to: [48, -44], least: .32 } },
    inwards: { run: 'inward', last: 200, seconds: 9, still: 7, touch: .02, camera: { to: [34, -20], drift: 1.6, least: .3 } },
    twins: { run: 'mirrored', twin: 'twin', tol: 1e-13, last: 1900, seconds: 16, still: 15.4, camera: { to: [-28, -80], drift: -1.4 } },
    sling: { run: 'alpha', first: 330, last: 566, pace: [[330, 1.2], [440, 1.2], [458, .15], [474, .15], [497, .9], [566, .9]], still: 8.2, camera: { to: [-30, -92], drift: -1.4, least: .1 } },
    eight: { run: 'eight', turns: 3, seconds: 16.2, still: 3.4, loop: true, camera: { to: [36, 20], swing: [20, 10], fov: 56 } }
  };
  /* the clock of a film whose pace changes: points a frame between the keys, changing smoothly */
  function paced(keys) {
    var p = keys[0][0], last = keys[keys.length - 1][0], out = [p], i = 0; while (p < last) {
      while (i < keys.length - 2 && p >= keys[i + 1][0]) i++; var a = keys[i], b = keys[i + 1], s = Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0]))), v = a[1] * Math.pow(b[1] / a[1], s * s * (3 - 2 * s)); p = Math.min(last, p + v); out.push(p);
    } return out;
  }
  function scene(name, C) {
    if (!C.starts.eight) more(C); var F = FILM[name], y = C.year, last = F.last, R, T, i, q;
    if (F.loop) { /* one turn, and the same again before and after: the picture at the end is the picture at the beginning */
      last = Math.ceil(C.eightTurn); R = run(C, F.run, last, .8, 0, 1e-13); var n = R.n; while (R.T[n - 1] >= C.eightTurn - .02) n--; T = []; var X = []; for (var k = -2; k < F.turns + 1; k++) for (i = 0; i < n; i++) { T.push(R.T[i] + k * C.eightTurn); for (q = 0; q < 9; q++) X.push(R.X[9 * i + q]); } R = { T: T, X: X, n: T.length, wide: R.wide };
    } else R = run(C, F.run, last, 1.2, F.touch, F.tol);
    T = Float64Array.from(R.T, function (i) { return i * y; });
    var S = { name: name, times: T, seconds: F.seconds, from: (F.first || 0) * y, to: F.loop ? F.turns * C.eightTurn * y : T[T.length - 1], bodies: bodies(R.X, R.n), camera: F.camera, trail: F.trail, still: undefined, poster: F.still, loop: F.loop, q: F.q };
    if (F.pace) { var c = paced(F.pace), top = Math.max.apply(0, F.pace.map(function (k) { return k[1]; })); S.clock = Float64Array.from(c, function (p) { return p * y; }); S.seconds = (c.length - 1) / 30; S.slow = slowed(c, top); }
    if (F.twin) { var B = run(C, F.twin, last, 1.2, 0, F.tol); S.ghosts = split(B.X, B.n).map(function (x, b) { return { id: IDS[b] + 'b', colour: [BLUE, RED, PINK][b], xyz: x, times: Float64Array.from(B.T, function (i) { return i * y; }) }; }); }
    return S;
  }
  /* [first frame, last frame, how many times slower than the fastest part], where it is more than 1.25 times slower; a stretch ends where the factor has changed by a quarter */
  function slowed(c, top) { var o = [], a = 0, f0 = 0; for (var i = 1; i < c.length; i++) { var f = top / Math.max(1e-9, (i < c.length - 1 ? c[i] - c[i - 1] : c[i - 1] - c[i - 2])); if (!f0) f0 = f; if (Math.abs(Math.log(f / f0)) > .25 || i === c.length - 1) { if (f0 > 1.25) o.push([a, i - 1, +f0.toPrecision(3)]); a = i; f0 = f; } } return o; }
  /* ---- the numbers a page may quote. Lengths in AU, speeds in km/s, times in years from the start of the run ---- */
  var AU = 1.495978707e11, PAIRS = [[0, 1], [0, 2], [1, 2]];
  function facts(name, C) {
    if (!C.starts.eight) more(C); var F = FILM[name], y = C.year, unit = C.r_nd / AU, S = C.solve(F.run, F.tol), w = S.wide, v = (C.all.set(C.starts[F.run], 0), Float64Array.from(C.all)), last = Math.min(F.last || Math.ceil(C.eightTurn), S.count - 1), first = F.first || 0, o = {}, ev = [], i, k, r = function (x, n) { return +x.toPrecision(n || 4); };
    var D = function (i, p) { return Math.hypot(w[9 * i + 3 * p[0]] - w[9 * i + 3 * p[1]], w[9 * i + 3 * p[0] + 1] - w[9 * i + 3 * p[1] + 1], w[9 * i + 3 * p[0] + 2] - w[9 * i + 3 * p[1] + 2]); }, all = function (i) { return PAIRS.map(function (p) { return D(i, p); }); };
    var turnL = 2 * Math.PI / (C.K2 * C.starts.lagrange[10]) / C.dt, turnE = 2 * Math.PI / (C.K2 * C.starts.euler[10]) / C.dt, speed = function (x) { return r(30 * x, 3); };
    /* the pair closest at the end, since when, and how fast the third star leaves it */
    function lonely() {
      var d = all(last), m = d.indexOf(Math.min.apply(0, d)), since = last; while (since > 0) { d = all(since - 1); if (d.indexOf(Math.min.apply(0, d)) !== m) break; since--; } var p = PAIRS[m], q = 3 - p[0] - p[1], a = 18 * last, rr = [0, 1, 2].map(function (k) { return v[a + 3 * q + k] - (v[a + 3 * p[0] + k] + v[a + 3 * p[1] + k]) / 2; }), vv = [0, 1, 2].map(function (k) { return v[a + 9 + 3 * q + k] - (v[a + 9 + 3 * p[0] + k] + v[a + 9 + 3 * p[1] + k]) / 2; }), R = Math.hypot(rr[0], rr[1], rr[2]), V = Math.hypot(vv[0], vv[1], vv[2]), e = C.K2 * V * V / 2 - 3 * C.K1 / R;
      return { star: IDS[q], pair: IDS[p[0]] + IDS[p[1]], since: since, distance: R, speed: V, free: e > 0, final: e > 0 ? SQ(2 * e / C.K2) : 0 };
    }
    /* the closest two stars come, looked for between his points too */
    function closest(a, b) { var T = [], X = [], z = new Float64Array(18), go = stepper(C), best = { d: 9 }; for (var i = a; i < b; i++) { for (var q = 0; q < 18; q++) z[q] = v[18 * i + q]; var left = C.dt; while (left > C.dt * 1e-9) { PAIRS.forEach(function (p) { var d = Math.hypot(z[3 * p[0]] - z[3 * p[1]], z[3 * p[0] + 1] - z[3 * p[1] + 1], z[3 * p[0] + 2] - z[3 * p[1] + 2]); if (d < best.d) best = { d: d, at: i + 1 - left / C.dt, pair: IDS[p[0]] + IDS[p[1]] }; }); left -= go(z, left, .004); } } return best; }
    function event(id, at) { ev.push({ id: id, t: r(at * y, 6) }); }
    o.years = r((last - first) * y, 4); if (first) o.from_year = r(first * y, 4);
    if (name === 'lagrange') { for (i = 0; i < last; i++) { var d = all(i); if (Math.max.apply(0, d) / Math.min.apply(0, d) > 1.1) break; } o.turn_years = r(turnL * y); o.side_AU = r(SQ(3) * unit, 3); o.speed_km_s = speed(C.starts.lagrange[10]); o.break_year = r(i * y); o.turns_before_break = r(i / turnL, 2); event('break', i); }
    if (name === 'euler') { o.turn_years = r(turnE * y); o.distance_AU = r(unit, 3); o.speed_km_s = speed(C.starts.euler[10]); o.turns = r(last / turnE, 3); }
    if (name === 'euler-off') { for (i = 0; i < last; i++) if (Math.abs(D(i, [0, 1]) - 1) > .1) break; o.turn_years = r(turnE * y); o.moved_km = Math.round(1e-6 * C.r_nd / 1000); o.break_year = r(i * y); o.turns_before_break = r(i / turnE, 2); event('break', i); var far = 0, fi = 0; for (k = i; k < last; k++) { var m = D(k, [0, 2]); if (m > far) { far = m; fi = k; } else if (m < far - .5) break; } o.farthest_AU = r(far * unit, 3); o.farthest_year = r(fi * y); event('farthest', fi); }
    if (name === 'alpha' || name === 'mirror' || name === 'isosceles' || name === 'sling') { var c = closest(first, last), l = lonely(); o.closest_AU = r(c.d * unit, 2); o.closest_year = r(c.at * y); o.closest_pair = c.pair; event('closest', c.at); if (name !== 'isosceles') { o.thrown_star = l.star; o.pair = l.pair; o.pair_since_year = r(l.since * y); o.free = l.free; o.final_speed_km_s = speed(l.final); o.end_distance_AU = r(l.distance * unit, 3); event('thrown', l.since); } }
    if (name === 'isosceles') { var ch = 0, was = -1, held = 0; for (i = 0; i <= last; i++) { var e = all(i), n = e.indexOf(Math.min.apply(0, e)); if (n !== was) { ch++; was = n; } } o.partner_changes = ch - 1; o.farthest_AU = r(Math.max.apply(0, Array.from({ length: last + 1 }, function (_, i) { return Math.max.apply(0, all(i)); })) * unit, 3); }
    if (name === 'slower') { far = 0; for (i = 0; i <= last; i++) if (D(i, [0, 2]) > far) { far = D(i, [0, 2]); fi = i; } c = closest(7000, last); var pm = 0; for (i = 1000; i < 6500; i++) pm = Math.max(pm, D(i, [0, 1])); o.farthest_AU = r(far * unit, 3); o.farthest_year = r(fi * y); o.pair = '12'; o.pair_widest_AU = r(pm * unit, 2); for (var b = 9, bi = 7000; bi < last; bi++) { m = Math.min(D(bi, [0, 2]), D(bi, [1, 2])); if (m < b) { b = m; k = bi; } } o.back_year = r(k * y); o.back_within_AU = r(b * unit, 2); event('farthest', fi); event('back', k); }
    if (name === 'rest' || name === 'inwards') { o.meet_year = r((S.count - 1 + .5) * y, 3); o.side_AU = r(SQ(3) * unit, 3); o.start_speed_km_s = name === 'rest' ? 0 : 3; event('meet', S.count - .5); }
    if (name === 'twins') { var W2 = C.solve(F.twin, F.tol).wide, off = function (i) { var m = 0; for (var b = 0; b < 3; b++) m = Math.max(m, Math.hypot(w[9 * i + 3 * b] - W2[9 * i + 3 * b], w[9 * i + 3 * b + 1] - W2[9 * i + 3 * b + 1], w[9 * i + 3 * b + 2] - W2[9 * i + 3 * b + 2])); return m; }; o.moved_km = Math.round(1e-6 * C.r_nd / 1000); [['apart_1_AU_year', 1 / unit, 'apart-1'], ['apart_10_AU_year', 10 / unit, 'apart-10'], ['apart_start_side_year', 1, 'apart']].forEach(function (z) { for (i = 0; i < last && off(i) < z[1]; i++); o[z[0]] = r(i * y); event(z[2], i); }); o.end_AU = r(off(last) * unit, 2); }
    if (name === 'sling') { var at = c.at, before = v.subarray(18 * 440, 18 * 441), after = v.subarray(18 * 490, 18 * 491); o.speed_before_km_s = speed(Math.hypot(before[12], before[13], before[14])); o.speed_after_km_s = speed(Math.hypot(after[12], after[13], after[14])); o.before_year = r(440 * y); o.after_year = r(490 * y); o.slowed_times = 8; }
    if (name === 'eight') { delete o.years; o.turn_years = r(C.eightTurn * y); o.turns = F.turns; o.length_AU = r(2 * Math.max.apply(0, Array.from({ length: last }, function (_, i) { return Math.hypot(w[9 * i], w[9 * i + 1]); })) * unit, 3); }
    return { facts: o, events: ev };
  }
  var api = { open: open, facts: facts, scene: scene, more: more, paced: paced, run: run, FILM: FILM, stepper: stepper, rows: rows, split: split, bodies: bodies, nearest: nearest, colours: [BLUE, RED, PINK] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Tre = api;
})(typeof self !== 'undefined' ? self : this);
