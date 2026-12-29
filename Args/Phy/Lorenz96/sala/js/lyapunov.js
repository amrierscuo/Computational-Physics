// How neighbours part on the butterfly of Lorenz-63 (10, 28, 8/3): two paths that start side by side, and the map of the places where that happens fastest.
// Everything is computed here, with the step of data.js; nothing is exaggerated. Lengths are those of the equations (the butterfly is about 40 wide).
import { step63 } from './data.js';

export const LAMBDA = .906;  // the leading exponent: the average rate at which neighbours part, in the long run
export const HORIZON = .5;   // the map looks this far ahead
export const GAP = 1;        // |d(0)|: with 1, the distance |d(t)| is by itself how many times it has grown
export const APART = 12;     // here a pair ends: two states that have nothing to do with each other are 18 apart (median), and the exponential law is over
const H = .01;

// One path of the equations with a small error carried along by the tangent equations, always along the direction that errors take by themselves.
// at: n points (x, y, z, one every .01).  heat: for each point, the rate at which that error grows in the HORIZON after it, ln(d(t + T) / d(t)) / T (a finite-time Lyapunov exponent).
// The mean of heat is LAMBDA; below zero neighbours come closer.  before: steps left out first, so that the path is on the butterfly and the error along its own direction.
export const heated = (...how) => { const work = heating(...how); let step; while (!(step = work.next()).done); return step.value; };
export function* heating(n = 6000, start = [1, 1, 1], before = 2000) { // a few steps at a time, for who has a picture to draw meanwhile
  const ahead = Math.round(HORIZON / H), at = new Float32Array(3 * n), sum = new Float64Array(n + ahead + 1), heat = new Float32Array(n), v = [1, 0, 0]; let [x, y, z] = start;
  for (let i = -before; i < n + ahead; i++) {
    if (i % 300 === 0) yield;
    if (i >= 0 && i < n) { at[3 * i] = x; at[3 * i + 1] = y; at[3 * i + 2] = z; }
    let A = 0, B = 0, C = 0, P = 0, Q = 0, R = 0, a = 0, b = 0, c = 0, p = 0, q = 0, r = 0;
    for (let j = 0; j < 4; j++) {
      const h = j === 3 ? H : j ? H / 2 : 0, w = j === 1 || j === 2 ? 2 : 1, X = x + h * a, Y = y + h * b, Z = z + h * c, U = v[0] + h * p, V = v[1] + h * q, W = v[2] + h * r;
      a = 10 * (Y - X); b = X * (28 - Z) - Y; c = X * Y - 8 / 3 * Z; p = 10 * (V - U); q = (28 - Z) * U - V - X * W; r = Y * U + X * V - 8 / 3 * W;
      A += w * a; B += w * b; C += w * c; P += w * p; Q += w * q; R += w * r;
    }
    x += H / 6 * A; y += H / 6 * B; z += H / 6 * C; v[0] += H / 6 * P; v[1] += H / 6 * Q; v[2] += H / 6 * R;
    const l = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2); v[0] /= l; v[1] /= l; v[2] /= l; if (i >= 0) sum[i + 1] = sum[i] + Math.log(l);
  }
  for (let i = 0; i < n; i++) heat[i] = (sum[i + ahead] - sum[i]) / HORIZON;
  return { at, heat };
}

// Starts chosen because their two paths run together for a while and then open like a fan, one to each wing, through the hot place of the map. Chosen, not typical: do not call them so.
// The first two go once round each wing, their distance going up and down about the average law (at 1.5 it is 4 times the first one: e^(.906 x 1.5) = 3.9), before they open; the other two start on the side of a wing and open like a fan in the last third of their time, much faster than the average.
// Each is a point of the butterfly and the direction of the neighbour, across the motion.
const OPENING = [
  [-2.187, -3.788, 12.858, .335, .516, -.788], [1.898, 3.276, 13.178, .38, .604, .7], [-11.636, -17.449, 23.042, -.649, -.649, -.397], [-12.552, -18.705, 24.228, .674, .674, .301],
];
export const PAIRS = 2 * OPENING.length; // each also seen from the other wing: the equations do not change if x and y change sign

// The pair number n: a and b (x, y, z, one every .01), far (their distance at each instant), last (the instant index at which they are APART), rate(i): ln(d(t) / d(0)) / t so far.
export function pair(n) {
  n = (n % PAIRS + PAIRS) % PAIRS; const [x, y, z, ...u] = OPENING[n >> 1], s = n & 1 ? -1 : 1, l = GAP / Math.hypot(...u), p = Float64Array.of(s * x, s * y, z, s * (x + l * u[0]), s * (y + l * u[1]), z + l * u[2]);
  const a = [], b = [], far = []; let d;
  do { a.push(p[0], p[1], p[2]); b.push(p[3], p[4], p[5]); far.push(d = Math.hypot(p[0] - p[3], p[1] - p[4], p[2] - p[5])); step63(p, H); } while (d < APART && far.length < 400);
  return { a, b, far, last: far.length - 1, step: H, rate: i => i ? Math.log(far[i] / far[0]) / (i * H) : 0 };
}
