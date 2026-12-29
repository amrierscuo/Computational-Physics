// The drawing of the Lyapunov exponent, true and in space. On the butterfly of Lorenz-63 two neighbours start side by side; both leave their path behind them; the gap at the start stays
// marked, and between the two points a double arrow grows with their distance. The wire of the butterfly has the colour of the rate at which neighbours part from there on: pale where they come closer, red where they part.
// Nothing is exaggerated: every length is that of the equations, times SCALE. A pair ends where the exponential law ends; then a new one starts.
import * as THREE from 'three';
import { heating, pair, LAMBDA, GAP } from '../js/lyapunov.js';
import { UNITS, clamp, smooth } from '../js/data.js';
import { DISC, stand } from './o_places.js';

export const SCALE = .075, MIDDLE = 21, AHEAD = .78;          // metres for a unit of the equations; which z is at the middle of the glass; how far before it the butterfly hangs
export const PACE = .3;                                       // units of Lorenz-63 for one unit of the clock
const ROUND = [4, 7, 6, 5], AWAY = .3, H = Math.SQRT1_2;      // the pairs of one round, from one wing and from the other in turn; how long, in units of the clock, a pair takes to go
const INK = [.012, .012, .016], OTHER = [.045, .02, .010], HOT = [.62, .012, .018], RIM = 9; // the two paths, the distance; sides of a wire

export const disc = stand(DISC.at, DISC.turn);
// from the equations to the room: seen along the diagonal, where the wings are widest and the whole distance is in sight
export const place = (x, y, z) => disc.at((x + y) * H * SCALE, (z - MIDDLE) * SCALE, AHEAD + (x - y) * H * SCALE);

// pale wire, brass, red: from -1 (closer) to 6 (apart) a unit of time
export function heatTone(h) { const u = clamp((h + 1) / 7), a = [.47, .43, .37], b = [.52, .23, .15], c = [.60, .012, .018], [p, q, w] = u < .45 ? [a, b, u / .45] : [b, c, (u - .45) / .55]; return p.map((v, i) => v + (q[i] - v) * w); }

// a round wire through points of the room: its thickness is given to the graphics card, that never lets it get thinner than a pixel
export function wire(...a) { const work = wiring(...a); for (;;) { const { done, value } = work.next(); if (done) return value; } }
// the same, stopping every hundred points
function* wiring(points, thick, tone, sides = 6) {
  const n = points.length, count = n * (sides + 1), at = new Float32Array(3 * count), normal = new Float32Array(3 * count), tones = new Float32Array(3 * count), wide = new Float32Array(count).fill(thick), index = new Uint32Array(6 * sides * (n - 1));
  const [ox, oy, oz] = disc.n, round = [...Array(sides + 1)].map((_, j) => [Math.cos(j / sides * 2 * Math.PI), Math.sin(j / sides * 2 * Math.PI)]); let k = 0, q = 0;
  for (let i = 0; i < n; i++) {
    if (i % 100 === 99) yield; const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], p = points[i], c = tone(i); let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; // along
    let ax = y * oz - z * oy, ay = z * ox - x * oz, az = x * oy - y * ox; l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; const bx = y * az - z * ay, by = z * ax - x * az, bz = x * ay - y * ax;        // two directions across
    for (let j = 0; j <= sides; j++, k++) {
      const [u, v] = round[j], e = 3 * k; at[e] = p[0]; at[e + 1] = p[1]; at[e + 2] = p[2]; normal[e] = ax * u + bx * v; normal[e + 1] = ay * u + by * v; normal[e + 2] = az * u + bz * v; tones[e] = c[0]; tones[e + 1] = c[1]; tones[e + 2] = c[2];
      if (i + 1 < n && j < sides) { index[q++] = k; index[q++] = k + 1; index[q++] = k + sides + 1; index[q++] = k + sides + 1; index[q++] = k + 1; index[q++] = k + sides + 2; }
    }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(index, 1)); for (const [name, list, size] of [['position', at, 3], ['normal', normal, 3], ['tone', tones, 3], ['thick', wide, 1]]) g.setAttribute(name, new THREE.BufferAttribute(list, size)); return g;
}

// in lengths, one after the other
export async function* butterfly(n, breath, long = 800) {
  const all = async work => { let step; while (!(step = work.next()).done) await breath?.(); return step.value; }, { at, heat } = await all(heating(n + 1));
  for (let from = 0; from < n; from += long) { await breath?.(); yield await all(wiring([...Array(Math.min(long, n - from) + 1)].map((_, i) => place(...at.subarray(3 * (from + i), 3 * (from + i) + 3))), .0045, i => heatTone(heat[from + i]), 4)); }
}

// what the clock says: which pair, at which step (with its fraction), and how much of it has already gone away
export class Rounds {
  constructor() {
    this.pairs = Object.fromEntries(ROUND.map(n => [n, pair(n)])); const runs = ROUND.map(n => this.pairs[n].last * this.pairs[n].step / PACE), stay = (UNITS - runs.reduce((a, b) => a + b, 0)) / ROUND.length - AWAY;
    let t = 0; this.list = ROUND.map((n, i) => { const from = t, run = runs[i]; t += run + stay + AWAY; return { n, from, run, leave: from + run + stay }; });
  }
  at(clock) {
    const { t, back } = clock, s = this.list.findLast(s => t >= s.from), p = this.pairs[s.n], last = s === this.list.at(-1); if (back > .75) return { n: ROUND[0], p: this.pairs[ROUND[0]], i: 0, gone: 0 }; // the common start again
    return { n: s.n, p, i: Math.min(p.last, (t - s.from) * PACE / p.step), gone: last ? smooth(back / .6) : smooth((t - s.leave) / AWAY) };
  }
}

const mix = (list, i) => { const k = Math.min(Math.floor(i), list.length / 3 - 2), f = i - k; return [0, 1, 2].map(j => list[3 * k + j] * (1 - f) + list[3 * k + 3 + j] * f); };
export class Deviation {
  constructor(look) {
    this.rounds = new Rounds(); this.wires = {}; this.meshes = []; this.look = look; this.now = null;
    this.steps = [...Object.entries(this.rounds.pairs).map(([n, p]) => () => this.pair(n, p)), () => this.marks()]; // a few in each picture of the hall
  }
  pair(n, p) {
    this.wires[n] = ['a', 'b'].map((k, j) => { const m = new THREE.Mesh(wire([...Array(p.last + 1)].map((_, i) => place(...p[k].slice(3 * i, 3 * i + 3))), .0150, () => j ? OTHER : INK, RIM), this.look); this.meshes.push(m); return m; });
  }
  marks() {
    const many = (g, n) => { const m = new THREE.InstancedMesh(g, this.look, n); m.used = 0; g.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(3 * n), 3)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.meshes.push(m); return m; };
    this.balls = many(new THREE.SphereGeometry(1, 20, 14), 4); this.points = many(new THREE.ConeGeometry(1, 1, 16).translate(0, -.5, 0), 12); this.rods = many(new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, .5, 0), 10); // a point: its tip is at 0; a rod goes from 0 to 1
  }
  add(m, at, way, wide, long, tone) {
    const q = this.q ||= new THREE.Quaternion(), l = Math.hypot(...way) || 1; q.setFromUnitVectors(this.up ||= new THREE.Vector3(0, 1, 0), (this.v ||= new THREE.Vector3()).set(...way.map(v => v / l)));
    m.setMatrixAt(m.used, (this.m ||= new THREE.Matrix4()).compose((this.o ||= new THREE.Vector3()).set(...at), q, (this.s ||= new THREE.Vector3()).set(wide, long, wide))); m.geometry.attributes.tone.setXYZ(m.used++, ...tone);
  }
  rod(a, b, wide, tone) { const w = b.map((v, i) => v - a[i]), l = Math.hypot(...w); if (l > 1e-4) this.add(this.rods, a, w, wide, l, tone); }

  // to: where the leaders come from, on the glass: { start, now }
  update(clock, to) {
    const { n, p, i, gone } = this.rounds.at(clock), sub = (a, b) => a.map((v, k) => v - b[k]), plus = (a, w, k) => a.map((v, j) => v + w[j] * k), unit = w => { const l = Math.hypot(...w) || 1; return w.map(v => v / l); };
    const A = mix(p.a, i), B = mix(p.b, i), a = place(...A), b = place(...B), far = Math.hypot(...sub(A, B)), first = gone * p.last, whole = gone < .02; // whole: until it goes away
    for (const [k, w] of Object.entries(this.wires)) for (const m of w) { m.visible = +k === n && gone < 1 && i > .5; if (m.visible) { const s = 6 * RIM, from = Math.floor(Math.min(first, i)), upto = Math.min(p.last, Math.ceil(i)); m.geometry.setDrawRange(s * from, s * (upto - from)); } }
    for (const m of [this.balls, this.points, this.rods]) m.used = 0;
    const size = .036, start = [p.a, p.b].map(l => place(l[0], l[1], l[2])), ways = [p.a, p.b].map(l => unit(sub(place(l[6], l[7], l[8]), place(l[0], l[1], l[2]))));
    if (whole) {
      for (const s of start) this.add(this.balls, s, [0, 1, 0], .030, .030, INK);
      // the gap at the start, as a draughtsman marks it: two short lines backwards from the points, two arrows that close on them
      const e = unit(sub(start[1], start[0])), feet = start.map((s, k) => plus(s, ways[k], -.17)), tips = start.map((s, k) => plus(s, ways[k], -.12)), tails = tips.map((s, k) => plus(s, e, k ? .3 : -.3)), out = v => Math.hypot(v[0] - disc.at(0)[0], v[2] - disc.at(0)[2]);
      start.forEach((s, k) => { this.rod(s, feet[k], .0045, INK); this.rod(tails[k], tips[k], .0055, INK); this.add(this.points, tips[k], sub(tips[k], tails[k]), .024, .085, INK); });
      if (to.start) this.rod(to.start, tails[+(out(tails[1]) > out(tails[0]))], .004, INK);
      // the way they go: side by side the two points would touch, so one comes a little later
      for (const [k, l] of [p.a, p.b].entries()) for (const u of [.2, .5, .84]) { const j = Math.round((u + k * (u < .8 ? .045 : 0)) * p.last); if (i > j + 2) { const s = place(...mix(l, j)), w = sub(place(...mix(l, j + 1)), place(...mix(l, j - 1))); this.add(this.points, plus(s, unit(w), .1), w, .038, .17, k ? OTHER : INK); } }
    }
    if (gone < 1) {
      const live = 1 - gone; for (const [k, s] of [a, b].entries()) this.add(this.balls, s, [0, 1, 0], size * live, size * live, INK);
      const e = sub(b, a), l = Math.hypot(...e), u = unit(e), room = l - 2 * size, tip = Math.min(.17, room * .42); // the double arrow, between the skins of the two points
      if (whole && room > .02) { const p0 = plus(a, u, size), p1 = plus(b, u, -size); this.rod(plus(p0, u, tip * .8), plus(p1, u, -tip * .8), .009, HOT); this.add(this.points, p0, u.map(v => -v), tip * .3, tip, HOT); this.add(this.points, p1, u, tip * .3, tip, HOT); }
      if (whole && to.now) this.rod(to.now, plus(a, e, .5), .004, HOT);
      this.now = { n, i, far, rate: i >= 8 ? Math.log(far / GAP) / (i * p.step) : 0, a, b, whole };
    }
    for (const m of [this.balls, this.points, this.rods]) { m.count = m.used; m.instanceMatrix.needsUpdate = m.geometry.attributes.tone.needsUpdate = true; }
    return this.now;
  }
}
export { LAMBDA, GAP };
