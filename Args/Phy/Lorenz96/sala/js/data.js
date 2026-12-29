// The numbers: five runs of Lorenz-96 (the truth and four networks; of ten trainings of each network, the middle one), and Lorenz-63 computed here.
export const UNITS = 15, STATIONS = 40, DAYS = 5; // one unit of time is five days of weather: Lorenz's own measure
export const COLORS = { physical: '#56ccf2', mlp_next: '#ff9f43', mlp_tendency: '#ff4d7e', cnn_next: '#4dffb1', cnn_tendency: '#b278ff' }; // the same as in the showroom
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };

// a smooth curve through b (u = 0) and c (u = 1); a and d are their neighbours
const through = (a, b, c, d, u) => b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));

export class Run {
  constructor(name, v) { this.name = name; this.v = v; this.last = v.length / STATIONS - 1; }

  // the number itself: instant i (0 to 300, one every 0.05), station k (0 to 39)
  number(i, k) { return this.v[clamp(i, 0, this.last) * STATIONS + k]; }

  // the value at any time t (0 to 15): the numbers at their own instants, a smooth curve between them
  at(k, t) {
    const f = clamp(t / UNITS) * this.last, i = Math.min(Math.floor(f), this.last - 1);
    return through(this.number(i - 1, k), this.number(i, k), this.number(i + 1, k), this.number(i + 2, k), f - i);
  }

  // the value at instant i between two stations: the ring is closed, after station 39 comes station 0
  around(i, k) {
    const j = Math.floor(k), n = m => this.number(i, (((j + m) % STATIONS) + STATIONS) % STATIONS);
    return through(n(-1), n(0), n(1), n(2), k - j);
  }
}

async function read(name) {
  const lost = () => { throw Object.assign(Error(name + ' did not arrive'), { says: 'numbers' }); }, r = await fetch(new URL('../data/' + name, import.meta.url)).catch(lost); if (!r.ok) lost();
  const b = await r.arrayBuffer(), d = new DataView(b), [n, F, K] = [4, 6, 8].map(i => d.getUint16(i, true)), runs = {};
  for (let j = 0; j < n; j++) {
    const o = 16 + j * 24, name = String.fromCharCode(...new Uint8Array(b, o, 16)).replace(/\0+$/, '');
    const lo = d.getFloat32(o + 16, true), step = d.getFloat32(o + 20, true), q = new Uint16Array(b, 16 + n * 24 + j * F * K * 2, F * K), v = new Float32Array(F * K);
    for (let i = 0; i < v.length; i++) v[i] = lo + step * q[i]; runs[name] = new Run(name, v);
  }
  return runs;
}

// runs.physical, runs.mlp_next, runs.cnn_tendency: the three wheels.  After await runs.more() also runs.mlp_tendency and runs.cnn_next, which have only a hand and a line beyond the ring
export async function loadRuns() {
  const runs = await read('runs.bin'), v = runs.physical.v, mean = v.reduce((s, x) => s + x, 0) / v.length, std = Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / v.length);
  let rest = null; return Object.assign(runs, {
    more: () => rest ||= read('runs_more.bin').then(r => Object.assign(runs, r), e => { rest = null; throw e; }),
    mean, std, unrelated: Math.SQRT2 * std, // rms difference of two states that have nothing to do with each other
    // rms difference between a network and the truth at time t
    apart(name, t) { let s = 0; for (let k = 0; k < STATIONS; k++) s += (runs[name].at(k, t) - runs.physical.at(k, t)) ** 2; return Math.sqrt(s / STATIONS); },
    // the instant at which a network leaves the truth: that difference passes half the standard deviation, on a straight line between two instants
    leaves(name) { const { last } = runs[name], far = i => runs.apart(name, i * UNITS / last); let i = 1; while (i < last && far(i) <= std / 2) i++; const a = far(i - 1), b = far(i); return clamp(i - 1 + (std / 2 - a) / (b - a), 0, last) * UNITS / last; },
  });
}

// One Runge-Kutta step of Lorenz-63 (10, 28, 8/3) for every point of p = [x, y, z, x, y, z ...]
export function step63(p, h = .01) {
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    let a = 10 * (y - x), b = x * (28 - z) - y, c = x * y - 8 / 3 * z, A = a, B = b, C = c;
    for (let j = 1; j < 4; j++) {
      const q = j < 3 ? h / 2 : h, w = j < 3 ? 2 : 1, X = x + q * a, Y = y + q * b, Z = z + q * c;
      a = 10 * (Y - X); b = X * (28 - Z) - Y; c = X * Y - 8 / 3 * Z; A += w * a; B += w * b; C += w * c;
    }
    p[i] = x + h / 6 * A; p[i + 1] = y + h / 6 * B; p[i + 2] = z + h / 6 * C;
  }
}
