// Lorenz-63: the equations (RK4, double precision) and the two networks of the page, without libraries.
// The same file is read by the page and by the test script (node).
(function (g) {
  'use strict';
  const H = .01, NET_DT = .05, EVERY = 5; // the networks make one step of 0.05 where the equations make five of 0.01
  // dx/dt = 10 (y - x),  dy/dt = x (28 - z) - y,  dz/dt = x y - 8/3 z
  const rhs = (x, o) => { o[0] = 10 * (x[1] - x[0]); o[1] = x[0] * (28 - x[2]) - x[1]; o[2] = x[0] * x[1] - 8 / 3 * x[2] };
  const a = new Float64Array(3), b = new Float64Array(3), c = new Float64Array(3), d = new Float64Array(3), y = new Float64Array(3);
  function rk4(x, o = new Float64Array(3), h = H) {
    let k;
    rhs(x, a); for (k = 0; k < 3; k++) y[k] = x[k] + h / 2 * a[k];
    rhs(y, b); for (k = 0; k < 3; k++) y[k] = x[k] + h / 2 * b[k];
    rhs(y, c); for (k = 0; k < 3; k++) y[k] = x[k] + h * c[k];
    rhs(y, d); for (k = 0; k < 3; k++) o[k] = x[k] + h / 6 * (a[k] + 2 * b[k] + 2 * c[k] + d[k]);
    return o;
  }
  // n steps of 0.01 from a start: Float64Array, three numbers for each time, the start first
  function path(start, n) { const p = new Float64Array(3 * (n + 1)); p.set(start); for (let i = 0; i < n; i++) rk4(p.subarray(3 * i, 3 * i + 3), p.subarray(3 * i + 3, 3 * i + 6)); return p }
  // A network of the project: 3 -> 256 -> 256 -> 256 -> 3 with ReLU, no normalisation; it gives the rate of change, and one step adds 0.05 times that.
  // The file holds W0 b0 W1 b1 W2 b2 W3 b3 as float32.
  function net(buf) {
    const w = new Float32Array(buf), U = 256; if (w.length !== 133379) throw Error('unexpected model');
    const at = [0, 768, 1024, 66560, 66816, 132352, 132608, 133376], h1 = new Float64Array(U), h2 = new Float64Array(U);
    function layer(x, n, W, B, o) { for (let i = 0; i < U; i++) { let s = w[B + i]; for (let j = 0, p = W + i * n; j < n; j++) s += w[p + j] * x[j]; o[i] = s > 0 ? s : 0 } }
    return function step(x, o = new Float64Array(3)) {
      layer(x, 3, at[0], at[1], h1); layer(h1, U, at[2], at[3], h2); layer(h2, U, at[4], at[5], h1);
      for (let i = 0; i < 3; i++) { let s = w[at[7] + i]; for (let j = 0, p = at[6] + i * U; j < U; j++) s += w[p + j] * h1[j]; o[i] = x[i] + NET_DT * s }
      return o;
    };
  }
  // distance between two states as in the project: root of the mean of the three squared differences
  const apart = (p, i, q, j) => Math.sqrt(((p[i] - q[j]) ** 2 + (p[i + 1] - q[j + 1]) ** 2 + (p[i + 2] - q[j + 2]) ** 2) / 3);
  // free run of a network beside a true path (made with path): its states every 0.05 and the first step at which the distance is no longer below half
  function forecast(step, truth, half, most) {
    const run = new Float64Array(3 * (most + 1)); run.set(truth.subarray(0, 3)); let lost = -1;
    for (let k = 1; k <= most; k++) { step(run.subarray(3 * k - 3, 3 * k), run.subarray(3 * k, 3 * k + 3)); if (!(apart(run, 3 * k, truth, 3 * EVERY * k) < half)) { lost = k; break } }
    return { run, lost };
  }
  g.L63 = { H, NET_DT, EVERY, rhs, rk4, path, net, apart, forecast };
})(typeof self === 'undefined' ? globalThis : self);
