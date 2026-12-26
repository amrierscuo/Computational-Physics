/* The three exercises of the course, ported line by line from the author's files.
   Used by the page, by its worker and by the test (node). Units: SI, except three bodies (his own units). */
(function (root) {
  'use strict';
  var G = 6.67408e-11, M_sun = 1.989e+30, M_venus = 4.8675e+24;

  /* ---- assignment1abc.ipynb: Venus, three methods ---- */
  var initial_distance = 107.48e9, initial_velocity = 35.26e3, one_venus_year = 225 * 24 * 3600;
  function acc(x, y) { var n = Math.sqrt(x * x + y * y), k = -G * M_sun * M_venus / Math.pow(n, 3); return [k * x / M_venus, k * y / M_venus]; }
  function venus(dt, years) {
    var n_steps = Math.floor((years || 1) * one_venus_year / dt), E = [[initial_distance, 0]], C = [[initial_distance, 0]], a = acc(initial_distance, 0);
    var V = [[initial_distance, 0], [initial_distance + 0 * dt + 0.5 * a[0] * dt * dt, 0 + initial_velocity * dt + 0.5 * a[1] * dt * dt]];
    var ev = [0, initial_velocity], cv = [0, initial_velocity];
    for (var i = 1; i < n_steps; i++) {
      var r = E[E.length - 1]; a = acc(r[0], r[1]);
      E.push([r[0] + ev[0] * dt, r[1] + ev[1] * dt]); ev = [ev[0] + a[0] * dt, ev[1] + a[1] * dt];
      r = C[C.length - 1]; a = acc(r[0], r[1]);
      cv = [cv[0] + a[0] * dt, cv[1] + a[1] * dt]; C.push([r[0] + cv[0] * dt, r[1] + cv[1] * dt]);
      if (i < n_steps - 1) { r = V[V.length - 1]; var o = V[V.length - 2]; a = acc(r[0], r[1]); V.push([2 * r[0] - o[0] + a[0] * dt * dt, 2 * r[1] - o[1] + a[1] * dt * dt]); }
    }
    return { euler: E, cromer: C, verlet: V, n_steps: n_steps };
  }
  function farthest(p) { var m = 0; for (var i = 0; i < p.length; i++) m = Math.max(m, Math.sqrt(p[i][0] * p[i][0] + p[i][1] * p[i][1])); return m; }
  /* the exact ellipse with his starting point and speed (Sun at rest, as in his three methods) */
  function ellipse() { var mu = G * M_sun, a = 1 / (2 / initial_distance - initial_velocity * initial_velocity / mu), e = 1 - initial_distance / a; return { a: a, e: e, aphelion: a * (1 + e), period: 2 * Math.PI * Math.sqrt(a * a * a / mu) }; }
  var kepler = { Venus: { T: 0.61519726, a: 0.723332 }, Earth: { T: 1.0, a: 1.0 }, Mars: { T: 1.8808158, a: 1.523662 } };

  /* ---- assignment2a.py: three bodies ---- */
  var r_nd = 5.326e+12, v_nd = 30000, t_nd = 79.91 * 365 * 24 * 3600 * 0.51;
  var K1 = G * t_nd * M_sun / (r_nd * r_nd * v_nd), K2 = v_nd * t_nd / r_nd, S3 = Math.sqrt(3), points = 10000, t_end = 100;
  var v_E = Math.sqrt(5 * K1 / (4 * K2)), v_L = Math.sqrt(K1 / (K2 * S3));
  /* r1 r2 r3 v1 v2 v3, in the order of his file */
  var starts = {
    lagrange: [1, 0, 0, -0.5, S3 / 2, 0, -0.5, -S3 / 2, 0, 0, v_L, 0, -v_L * S3 / 2, -v_L / 2, 0, v_L * S3 / 2, -v_L / 2, 0],
    euler: [1, 0, 0, 0, 0, 0, -1, 0, 0, 0, v_E, 0, 0, 0, 0, 0, -v_E, 0],
    nudged: [1, 0, 0, 1e-6, 0, 0, -1, 0, 0, 0, v_E, 0, 0, 0, 0, 0, -v_E, 0],
    alpha: [-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0, 0.01, 0.01, 0, -0.05, 0, -0.1, 0, -0.01, 0],
    mirrored: [0.5, 0, 0, -0.5, 0, 0, 0, -1, 0, -0.01, 0.01, 0, 0.05, 0, 0.1, 0, 0.01, 0],
    slower: [-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0, 0.01, 0.01, 0, -0.02, 0, -0.04, 0, -0.01, 0],
    rest: [1, 0, 0, -0.5, S3 / 2, 0, -0.5, -S3 / 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    inward: [1, 0, 0, -0.5, S3 / 2, 0, -0.5, -S3 / 2, 0, -0.1, 0, 0, 0.05, -0.05 * S3, 0, 0.05, 0.05 * S3, 0],
    isosceles: [1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0.1, 0, 0, 0, 0, 0, -0.1, 0]
  };
  function threeBodies(w, d) {
    var a = w[3] - w[0], b = w[4] - w[1], c = w[5] - w[2], r = Math.sqrt(a * a + b * b + c * c), k = K1 / (r * r * r);
    var e = w[6] - w[0], f = w[7] - w[1], g = w[8] - w[2], s = Math.sqrt(e * e + f * f + g * g), l = K1 / (s * s * s);
    var h = w[6] - w[3], i = w[7] - w[4], j = w[8] - w[5], u = Math.sqrt(h * h + i * i + j * j), m = K1 / (u * u * u);
    for (var q = 0; q < 9; q++) d[q] = K2 * w[9 + q];
    d[9] = k * a + l * e; d[10] = k * b + l * f; d[11] = k * c + l * g; d[12] = m * h - k * a; d[13] = m * i - k * b; d[14] = m * j - k * c; d[15] = -l * e - m * h; d[16] = -l * f - m * i; d[17] = -l * g - m * j;
    return Math.min(r, s, u);
  }
  /* he calls odeint (LSODA) with rtol = atol = 1e-10; here a Dormand-Prince 5(4) step with the same tolerances, stopped on each of his 10000 times */
  var A = [[1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729], [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]];
  var B4 = [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40];
  function solve(name, tol, n) {
    var w = Float64Array.from(starts[name]), out = new Float32Array(9 * (n = n || points)), k = [], z = new Float64Array(18), dt = t_end / (points - 1), h = dt, i, q, s, near = 9, together = name === 'rest' || name === 'inward', done = n, closest = 9, wide = new Float64Array(9 * n); tol = tol || 1e-10;
    for (s = 0; s < 7; s++) k.push(new Float64Array(18)); threeBodies(w, k[0]);
    for (q = 0; q < 9; q++) wide[q] = w[q];
    for (i = 1; i < n; i++) {
      var left = dt, guard = 0;
      while (left > 1e-15 && guard++ < 200000) {
        var g = Math.min(h, left);
        for (s = 0; s < 6; s++) { for (q = 0; q < 18; q++) { var y = 0; for (var j = 0; j <= s; j++) y += A[s][j] * k[j][q]; z[q] = w[q] + g * y; } near = threeBodies(z, k[s + 1]); }
        var er = 0; for (q = 0; q < 18; q++) { var x = 0; for (s = 0; s < 7; s++) x += B4[s] * k[s][q]; x = g * x / (tol + tol * Math.max(Math.abs(w[q]), Math.abs(z[q]))); er += x * x; }
        er = Math.sqrt(er / 18); if (!(er >= 0)) { guard = 1e9; break; }
        if (er <= 1) { w.set(z); k[0].set(k[6]); left -= g; closest = Math.min(closest, near); }
        var t = er ? 0.9 * Math.pow(er, -0.2) : 5; h = g * Math.min(5, Math.max(0.2, t)); if (er <= 1 && g < h && g === left + g) h = Math.max(h, g);
        if (near < (together ? 1e-3 : 1e-7)) { guard = 1e9; break; }
      }
      if (guard >= 200000) { done = i; break; }
      for (q = 0; q < 9; q++) wide[9 * i + q] = w[q];
    }
    out.set(wide); return { xyz: out, wide: wide, count: done, met: done < n, closest: closest };
  }

  /* ---- 3c.ipynb: the heat equation, FTCS ---- */
  /* part = his step dt = dx^2/(2 alpha) times this number: 1 is his; frames = profiles kept for the drawing */
  function heat(alpha, lambda_wave, part, frames, stop) {
    var L = 100.0, dx = 0.1, A0 = 20, T0 = 500, N = Math.floor(L / dx) + 1, T = new Float64Array(N), T_new = new Float64Array(N), i;
    for (i = 0; i < N; i++) T[i] = T0 - A0 * Math.cos(2 * Math.PI * (i * (L / (N - 1))) / lambda_wave);
    var kappa = alpha, dt = (part || 1) * (dx * dx) / (2 * kappa), t_max = 1.5 * lambda_wave * lambda_wave / (4 * Math.PI * Math.PI * kappa), time_steps = stop || Math.floor(t_max / dt), planned = Math.floor(t_max / dt), amp = new Float64Array(time_steps), c = kappa * dt / (dx * dx);
    frames = frames || 0; var film = new Float32Array(N * (frames + 1)), at = new Float64Array(frames + 1), k = 1, broke = -1, mx, mn; if (frames) film.set(T);
    for (var s = 0; s < time_steps; s++) {
      for (i = 1; i < N - 1; i++) T_new[i] = T[i] + c * (T[i - 1] - 2 * T[i] + T[i + 1]);
      T_new[0] = T_new[1]; T_new[N - 1] = T_new[N - 2];
      var z = T; T = T_new; T_new = z; mx = -Infinity; mn = Infinity; for (i = 0; i < N; i++) { if (T[i] > mx) mx = T[i]; if (T[i] < mn) mn = T[i]; }
      amp[s] = (mx - mn) / 2;
      if (broke < 0 && amp[s] > A0 * 1.001) broke = s + 1;
      while (frames && k <= frames && s + 1 >= Math.floor(k * time_steps / frames)) { film.set(T, N * k); at[k++] = (s + 1) * dt; }
      if (mn < 0) { if (frames && k <= frames) { film.set(T, N * k); at[k++] = (s + 1) * dt; } amp = amp.slice(0, s + 1); break; }
    }
    if (frames && !stop && amp.length < time_steps) return heat(alpha, lambda_wave, part, frames, amp.length); /* past the limit: the same run again, keeping its profiles closer together */
    return { N: N, dt: dt, steps: planned, done: amp.length, amp: amp, film: film, at: at, frames: k, broke: broke, tau: tauOf(amp, dt), theory: lambda_wave * lambda_wave / (4 * Math.PI * Math.PI * alpha), below: mn < 0 };
  }
  function tauOf(amp, dt) { var target = amp[0] / Math.exp(1); for (var i = 0; i < amp.length; i++) if (amp[i] < target) return i * dt; return null; }

  var api = { venus: venus, farthest: farthest, ellipse: ellipse, kepler: kepler, solve: solve, starts: starts, heat: heat, K1: K1, K2: K2, t_nd: t_nd, r_nd: r_nd, points: points, t_end: t_end, one_venus_year: one_venus_year };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Calc = api;
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) root.onmessage = function (m) {
    var q = m.data, r; if (q.what === 'heat') { r = heat(q.alpha, q.lambda, q.part, q.frames); r.id = q.id; root.postMessage(r, [r.film.buffer, r.amp.buffer]); } else { r = solve(q.name); root.postMessage({ id: q.id, xyz: r.xyz, count: r.count, met: r.met }, [r.xyz.buffer]); }
  };
})(typeof self !== 'undefined' ? self : this);
