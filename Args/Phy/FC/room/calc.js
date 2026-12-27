/* Venus with the three methods, ported line by line from assignment1abc.ipynb. SI units. Used by the page and by the tests. */
(function (root) {
  'use strict';
  var G = 6.67408e-11, M_sun = 1.989e+30, M_venus = 4.8675e+24, initial_distance = 107.48e9, initial_velocity = 35.26e3, one_venus_year = 225 * 24 * 3600, MU = G * M_sun;
  function acc(x, y) { var n = Math.sqrt(x * x + y * y), k = -G * M_sun * M_venus / Math.pow(n, 3); return [k * x / M_venus, k * y / M_venus]; }
  /* the positions after each step; one more point than asked, for the speeds */
  function venus(dt, n) {
    var E = [[initial_distance, 0]], C = [[initial_distance, 0]], a = acc(initial_distance, 0), V = [[initial_distance, 0], [initial_distance + 0.5 * a[0] * dt * dt, initial_velocity * dt + 0.5 * a[1] * dt * dt]], ev = [0, initial_velocity], cv = [0, initial_velocity];
    for (var i = 1; i <= n + 1; i++) {
      var r = E[E.length - 1]; a = acc(r[0], r[1]);
      E.push([r[0] + ev[0] * dt, r[1] + ev[1] * dt]); ev = [ev[0] + a[0] * dt, ev[1] + a[1] * dt];
      r = C[C.length - 1]; a = acc(r[0], r[1]);
      cv = [cv[0] + a[0] * dt, cv[1] + a[1] * dt]; C.push([r[0] + cv[0] * dt, r[1] + cv[1] * dt]);
      if (i > 1) { r = V[V.length - 1]; var o = V[V.length - 2]; a = acc(r[0], r[1]); V.push([2 * r[0] - o[0] + a[0] * dt * dt, 2 * r[1] - o[1] + a[1] * dt * dt]); }
    }
    return { euler: E, cromer: C, verlet: V, n: n, dt: dt };
  }
  /* the steps of one Venus year, counted as in the notebook: int(year / dt) points, one step less */
  function steps(dt) { return Math.floor(one_venus_year / dt) - 1; }
  function farthest(p, n) { for (var m = 0, i = 0; i <= n; i++) m = Math.max(m, Math.sqrt(p[i][0] * p[i][0] + p[i][1] * p[i][1])); return m; }
  /* how far the energy is from the one at the start, as a share of it. The speed of a point: the one the method itself used; for Verlet, from the point before to the one after */
  function energy(v, name) {
    var p = v[name], E0 = initial_velocity * initial_velocity / 2 - MU / initial_distance, e = [0];
    for (var i = 1; i <= v.n; i++) { var a = p[name === 'euler' ? i : i - 1], b = p[name === 'cromer' ? i : i + 1], s = name === 'verlet' ? 2 * v.dt : v.dt, x = (b[0] - a[0]) / s, y = (b[1] - a[1]) / s; e.push(Math.abs(((x * x + y * y) / 2 - MU / Math.sqrt(p[i][0] * p[i][0] + p[i][1] * p[i][1])) / E0 - 1)); }
    return e;
  }
  /* the exact ellipse of the same start */
  function ellipse() { var a = 1 / (2 / initial_distance - initial_velocity * initial_velocity / MU), e = 1 - initial_distance / a; return { a: a, e: e, b: a * Math.sqrt(1 - e * e), aphelion: a * (1 + e), period: 2 * Math.PI * Math.sqrt(a * a * a / MU) }; }
  var api = { venus: venus, steps: steps, farthest: farthest, energy: energy, ellipse: ellipse, one_venus_year: one_venus_year };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TwoBodies = api;
})(typeof self !== 'undefined' ? self : this);
