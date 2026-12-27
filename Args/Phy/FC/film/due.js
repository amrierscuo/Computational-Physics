/* due.js: the scenes of the two-body films (venus, steps, kepler) for cinema.js and perle.js. The numbers come from duecorpi.js.
   Due(DueCorpi(Calc)).scenes.venus() -> a scene; .wide / .q hold the camera for the two shapes of the picture. Lengths in astronomical units */
(function (root) {
  'use strict';
  function lib(F) {
    var INK = { euler: '#4b9eff', cromer: '#ff962e', verlet: '#46dd62', sun: '#ffb23e', pale: '#c9d2dc', venus: '#ffd58a', earth: '#4fa4ff', mars: '#ff6038' }, S = {}, RAD = Math.PI / 180, FPS = 30;
    function lift(p) { var n = p.length / 2, o = new Float64Array(3 * n); for (var i = 0; i < n; i++) { o[3 * i] = p[2 * i]; o[3 * i + 1] = p[2 * i + 1]; } return o; }
    function ramp(n, a, k) { var t = new Float64Array(n); for (var i = 0; i < n; i++) t[i] = a + i * k; return t; }
    var sun = { id: 'sun', colour: INK.sun, size: 2.5, at: [0, 0, 0], follow: false };
    /* a line without a body: its light starts at its own times. Times already past: a line that is there from the beginning */
    function trace(xyz, times, colour, trail, straight) { return { id: '-', colour: colour, size: 1e-6, xyz: xyz, times: times, follow: false, straight: !!straight, trail: trail }; }
    function pale(p, light, width, past) { return { colour: INK.pale, light: light, width: -width, until: past ? -1e6 : undefined, xyz: lift(p), times: Array.from(ramp(p.length / 2, -9e5, 1)) }; } /* a line that has always been there, behind the others */

    /* ---- the camera: a slow rise, a slow turn, and at every moment the nearest place from which all that has been drawn is in view ---- */
    function way(t, T, r) { if (t <= 0) return 0; if (t >= T) return 1; r = Math.min(r, T / 2); var v = 1 / (T - r), up = function (x) { return v * (x - r / Math.PI * Math.sin(Math.PI * x / r)) / 2; }; return t < r ? up(t) : t > T - r ? 1 - up(T - t) : v * (t - r / 2); }
    function camera(o, aspect) { /* o: seconds, el: [from, to, over], az: [from, a second], shown(second) -> flat list of points to keep, fill */
      var fov = 40, k = Math.tan(fov / 2 * RAD), kh = k * aspect * o.fill[0], kv = k * o.fill[1], step = .25, n = Math.ceil(o.seconds / step), K = [], i, j;
      for (i = 0; i <= n; i++) {
        var s = i * step, el = o.el[0] + (o.el[1] - o.el[0]) * way(s, o.el[2], 2), az = o.az[0] + o.az[1] * o.seconds * way(s, o.seconds, 2), e = el * RAD, a = az * RAD, R = [-Math.sin(a), Math.cos(a), 0, -Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e), Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)], q = [-1e9, -1e9, -1e9, -1e9], p = o.shown(Math.min(s + (o.ahead || 0), o.seconds)), P = [];
        for (j = 0; j < p.length; j += 2) { var x = R[0] * p[j] + R[1] * p[j + 1], y = R[3] * p[j] + R[4] * p[j + 1], z = R[6] * p[j] + R[7] * p[j + 1]; P.push(x, y, z); q[0] = Math.max(q[0], x + kh * z); q[1] = Math.max(q[1], kh * z - x); q[2] = Math.max(q[2], y + kv * z); q[3] = Math.max(q[3], kv * z - y); }
        var H = (q[0] + q[1]) / 2 / kh, V = (q[2] + q[3]) / 2 / kv; K.push({ s: s, el: el, az: az, R: R, P: P, D: Math.pow(Math.pow(H, 10) + Math.pow(V, 10), .1) });
      }
      function calm(v) { var w = Math.round((o.calm || 1.25) / step), out = []; for (i = 0; i < v.length; i++) { var m = 0, t = 0; for (j = -w; j <= w; j++) { var b = Math.pow(Math.cos(j / (w + 1) * Math.PI / 2), 2); t += b; m += b * v[Math.max(0, Math.min(v.length - 1, i + j))]; } out.push(m / t); } return out; }
      var D = calm(K.map(function (q) { return q.D; }));
      function middle(q, d, c) { /* the height (c = 1) or the side (c = 0) from which the picture is as far from one edge as from the other */ var a = -3, b = 3, m, i; for (var t = 0; t < 40; t++) { m = (a + b) / 2; var hi = -1e9, lo = 1e9; for (i = 0; i < q.P.length; i += 3) { var v = (q.P[i + c] - m) / (d - q.P[i + 2]); if (v > hi) hi = v; if (v < lo) lo = v; } if (hi + lo > 0) a = m; else b = m; } return m; }
      var X = calm(K.map(function (q, i) { return middle(q, D[i], 0); })), Y = calm(K.map(function (q, i) { return middle(q, D[i], 1); }));
      return { fov: fov, keys: K.map(function (q, i) { var r = q.R; return [q.s, q.el, q.az, r[0] * X[i] + r[3] * Y[i], r[1] * X[i] + r[4] * Y[i], r[5] * Y[i], D[i]]; }) };
    }
    function shapes(sc, o) { sc.wide = { camera: camera(Object.assign({ fill: [.88, .74] }, o), 16 / 9) }; sc.s = sc.wide; sc.q = { camera: camera(Object.assign({ fill: [.88, .8] }, o, o.q), 1) }; sc.camera = sc.wide.camera; return sc; }

    /* ---- venus: 1124 of his steps of one day, two for every frame ---- */
    S.venus = function () {
      var days = 1124, v = F.venus(days), t = ramp(days + 1, 0, 1 / F.YEAR), ring = F.ellipse(360), T = ['euler', 'cromer', 'verlet'];
      return shapes({ name: 'venus', seconds: days / 2 / FPS, times: t, from: 0, to: t[days], still: [sun], threads: [pale(ring, .4, .7)], beadsFade: [1, 1, 1], bodies: T.map(function (m) { return { id: m, colour: INK[m], size: .85, xyz: lift(v[m]) }; }), trail: { recent: .16, dim: .32 }, poster: 13.4 },
        { seconds: days / 2 / FPS, el: [17, 44, 5.6], az: [-60, 1.7], ahead: .8, shown: function (s) { var n = Math.min(days, Math.round(s * 60)); return Array.from(ring).concat(Array.from(v.euler.subarray(0, 2 * n + 2))); } });
    };

    /* ---- steps: one true period, seven times, by Verlet with a larger and larger step. Time here is the frame of the film: 58 frames a period, a run every 80 ---- */
    var RUN = { first: 10, every: 80, move: 58 };
    S.steps = function () {
      var L = F.steps, G = INK.verlet, Y = L.map(F.year), end = RUN.first + RUN.every * (L.length - 1) + RUN.move, last = end + 24, ring = F.ellipse(360), T = [0], X = [Y[0].p[0], Y[0].p[1]], lines = [], beads = [], at = [];
      Y.forEach(function (y, r) {
        var f0 = RUN.first + RUN.every * r, n = y.n, t = ramp(n + 1, f0, RUN.move / n), p = y.p, i, e = [p[2 * n], p[2 * n + 1]], m; at.push(f0);
        if (r) { T.push(f0 - .002); X.push(X[X.length - 2], X[X.length - 1]); } for (i = 0; i <= n; i++) { T.push(t[i]); X.push(p[2 * i], p[2 * i + 1]); }
        lines.push({ colour: G, light: .95, xyz: lift(p), times: Array.from(t), until: f0 + RUN.every }); beads.push({ colour: G, xyz: lift(p), times: Array.from(t), until: f0 + RUN.every, size: n > 40 ? .8 : n > 20 ? 1 : 1.3 });
        /* what is missing to the starting point when the year is over */
        m = Math.floor(y.gap / .034); if (m > 1) { var q = [], w = []; for (i = 1; i < m; i++) { q.push(e[0] + (p[0] - e[0]) * i / m, e[1] + (p[1] - e[1]) * i / m); w.push(t[n] + 1 + 9 * i / m); } beads.push({ colour: '#f2f4f6', light: .85, xyz: lift(q), times: w, until: f0 + RUN.every, size: .6 }); }
      }); T.push(last); X.push(X[X.length - 2], X[X.length - 1]);
      return shapes({ name: 'steps', seconds: last / FPS, times: Float64Array.from(T), from: 0, to: last, still: [sun], threads: [pale(ring, 1.15, 1.1, true)].concat(lines), bodies: [{ id: 'verlet', colour: G, size: .85, xyz: lift(X), times: Float64Array.from(T), straight: true, trail: { none: true } }], beads: beads, beadsFade: [7, 10, .34], ghosts: [{ id: '-', colour: INK.pale, size: .95, at: [Y[0].p[0], Y[0].p[1], 0], follow: false }], trail: { recent: 30, dim: .16 }, poster: (end + 14) / FPS, runs: at },
        { seconds: last / FPS, el: [20, 52, 6.6], az: [-60, 1.5], ahead: .5, shown: function (s) { var f = s * FPS, o = Array.from(ring); Y.forEach(function (y, r) { var n = Math.min(y.n, Math.floor((f - at[r]) / RUN.move * y.n)); if (n >= 0) o = o.concat(Array.from(y.p.subarray(0, 2 * n + 2))); }); return o; } });
    };

    /* ---- kepler: T and a of his file, as circles, 180 frames a year; the whole ring lights up when a year is over ---- */
    S.kepler = function () {
      var RING = { venus: '#c39a58', earth: '#3478c0', mars: '#c64a2a' }, end = 2, per = 180, n = 1440, P = F.planets, K = ['venus', 'earth', 'mars'], more = [], lines = [], t = ramp(n + 1, 0, end / n);
      function ring(a, T, m, last) { var o = new Float64Array(2 * (m + 1)); for (var i = 0; i <= m; i++) { var g = 2 * Math.PI * i * last / m / T; o[2 * i] = a * Math.cos(g); o[2 * i + 1] = a * Math.sin(g); } return o; }
      K.forEach(function (k) { lines.push(pale(ring(P[k].a, 1, 360, 1), .4, .7), pale(new Float64Array([P[k].a - .045, 0, P[k].a + .045, 0]), .8, .9)); for (var j = 1; j * P[k].T <= end + 1e-9; j++) more.push(trace(lift(ring(P[k].a, 1, 360, 1)), ramp(361, j * P[k].T - 1e-5, 1e-8), RING[k], { recent: .1, dim: .42, width: .8 })); });
      return shapes({ name: 'kepler', seconds: end * per / FPS, times: t, from: 0, to: end, still: [sun], threads: lines, beadsFade: [1, 1, 1], bodies: more.concat(K.map(function (k) { return { id: k, colour: INK[k], size: .85, xyz: lift(ring(P[k].a, P[k].T, n, end)) }; })), trail: { recent: .16, dim: .3 }, poster: 11.3 },
        { seconds: end * per / FPS, el: [17, 42, 5.2], az: [-60, 1.9], shown: (function (o) { return function () { return o; }; })(Array.from(ring(P.mars.a, 1, 90, 1))) });
    };
    return { scenes: S, INK: INK, RUN: RUN };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = lib; else root.Due = lib;
})(typeof self !== 'undefined' ? self : this);
