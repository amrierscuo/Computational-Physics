/* duecorpi.js: the numbers of the two-body films. Every position comes from ../../fc/calcoli.js (the tested port of assignment1abc.ipynb), untouched.
   Units: astronomical units and years of 365 days. Same code in the page, in the film maker and in the tests (node). */
(function (root) {
  'use strict';
  function lib(C) {
    var DAY = 86400, YEAR = 365, AU = 149597870700, MU = 6.67408e-11 * 1.989e30, EL = C.ellipse(), T = EL.period / DAY, TAU = 2 * Math.PI;
    function flat(p) { var o = new Float64Array(2 * p.length); p.forEach(function (q, i) { o[2 * i] = q[0] / AU; o[2 * i + 1] = q[1] / AU; }); return o; }
    /* angle gone round since the start, at each point */
    function gone(p) { var n = p.length / 2, a = new Float64Array(n), i; for (i = 1; i < n; i++) { var x = p[2 * i - 2], y = p[2 * i - 1], u = p[2 * i], v = p[2 * i + 1]; a[i] = a[i - 1] + Math.atan2(x * v - y * u, x * u + y * v); } return a; }
    /* the moment (in steps) at which the angle reaches k turns, read between the two points around it */
    function turns(p) { var a = gone(p), o = [], k = 1, i; for (i = 1; i < a.length; i++) while (a[i] >= k * TAU) { o.push(i - 1 + (k * TAU - a[i - 1]) / (a[i] - a[i - 1])); k++; } return o; }
    /* the exact ellipse of his start: perihelion at his first point, the Sun in the focus */
    var ell = { a: EL.a / AU, b: EL.a / AU * Math.sqrt(1 - EL.e * EL.e), c: EL.a / AU * EL.e };
    function ellipse(n) { var o = new Float64Array(2 * (n + 1)), i; for (i = 0; i <= n; i++) { o[2 * i] = ell.a * Math.cos(TAU * i / n) - ell.c; o[2 * i + 1] = ell.b * Math.sin(TAU * i / n); } return o; }

    /* ---- venus: his step of one day, his three methods ---- */
    function venus(days) { var v = C.venus(DAY, days / 225 + .1), o = {}; ['euler', 'cromer', 'verlet'].forEach(function (m) { o[m] = flat(v[m]).slice(0, 2 * (days + 1)); }); o.raw = v; o.days = days; return o; }
    /* relative error in the energy: the speeds are read back from his own positions, as each method defines them */
    function energy(days) {
      var v = C.venus(DAY, days / 225 + .1), E0 = 35.26e3 * 35.26e3 / 2 - MU / 107.48e9, o = {};
      ['euler', 'cromer', 'verlet'].forEach(function (m) { var p = v[m], e = new Float64Array(days + 1), i, a, b, s; for (i = 1; i <= days; i++) { a = m === 'euler' ? p[i] : p[i - 1]; b = m === 'cromer' ? p[i] : p[i + 1]; s = m === 'verlet' ? 2 * DAY : DAY; var u = (b[0] - a[0]) / s, w = (b[1] - a[1]) / s; e[i] = ((u * u + w * w) / 2 - MU / Math.hypot(p[i][0], p[i][1])) / E0 - 1; } o[m] = e; });
      return o;
    }
    /* ---- steps: Verlet, one true period, the step a part of it ---- */
    function year(n) {
      var p = flat(C.venus(T * DAY / n, 4).verlet), t = turns(p)[0], a = gone(p)[n], last = [p[2 * n], p[2 * n + 1]], r = [p[0], p[1]];
      return { n: n, step: T / n, p: p.slice(0, 2 * (n + 1)), period: t / n - 1, gap: Math.hypot(last[0] - r[0], last[1] - r[1]), left: 360 - a / TAU * 360 };
    }
    var K = C.kepler, planets = { venus: K.Venus, earth: K.Earth, mars: K.Mars };
    return { DAY: DAY, YEAR: YEAR, AU: AU, T: T, EL: EL, venus: venus, energy: energy, year: year, ellipse: ellipse, turns: turns, gone: gone, planets: planets, steps: [100, 50, 37, 24, 12, 8, 6] };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = lib; else root.DueCorpi = lib;
})(typeof self !== 'undefined' ? self : this);
