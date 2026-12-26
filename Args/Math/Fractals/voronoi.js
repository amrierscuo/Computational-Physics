// Voronoi cells on a sphere, and the rule that evens them out (Lloyd): every point moves to the middle of its cell.
const Voronoi = (() => {
  const unit = (p) => { const l = Math.hypot(...p) || 1; return [p[0] / l, p[1] / l, p[2] / l] }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const scatter = (n) => Array.from({ length: n }, () => { const z = 2 * Math.random() - 1, a = 2 * Math.PI * Math.random(), r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z] });
  // the cell of point i, cut out of the plane that touches the sphere there: one straight cut for every other point
  const cell = (S, i) => {
    const s = S[i], e = unit(cross(s, Math.abs(s[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), f = cross(s, e); let P = [[-9, -9], [9, -9], [9, 9], [-9, 9]];
    for (let j = 0; j < S.length && P.length; j++) { if (j === i) continue; const d = [s[0] - S[j][0], s[1] - S[j][1], s[2] - S[j][2]], a = dot(d, e), b = dot(d, f), c = dot(d, s), h = P.map((p) => a * p[0] + b * p[1] + c); if (h.every((x) => x >= 0)) continue;
      const Q = []; P.forEach((p, k) => { const l = (k + 1) % P.length, q = P[l]; if (h[k] >= 0) Q.push(p); if (h[k] >= 0 !== h[l] >= 0) { const t = h[k] / (h[k] - h[l]); Q.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]) } }); P = Q }
    return P.map(([u, v]) => unit([s[0] + u * e[0] + v * f[0], s[1] + u * e[1] + v * f[1], s[2] + u * e[2] + v * f[2]]));
  };
  // middle of the cell: for a polygon on the sphere, the sum over its sides of (angle / 2) x (normal of the side)
  const middle = (P) => { const m = [0, 0, 0]; P.forEach((p, k) => { const q = P[(k + 1) % P.length], n = cross(p, q), l = Math.hypot(...n); if (l < 1e-12) return; const w = Math.atan2(l, dot(p, q)) / l; m[0] += n[0] * w; m[1] += n[1] * w; m[2] += n[2] * w }); return unit(m) };
  const step = (S) => { const cells = S.map((_, i) => cell(S, i)); return { next: cells.map((c, i) => c.length > 2 ? middle(c) : S[i]), sides: cells.map((c) => c.length) } };
  return { unit, dot, scatter, cell, middle, step };
})();
if (typeof module === "object") module.exports = Voronoi;
