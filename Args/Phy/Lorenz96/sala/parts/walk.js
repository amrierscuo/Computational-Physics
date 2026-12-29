// The walk by itself: a calm step through the place, one line at each stop. Where one is at any moment is computed from the seconds since the step began.
// Any key, click or touch ends it there, and the visitor goes on from that point. Key T.
import * as THREE from 'three';
import { STATIONS, DAYS, clamp, smooth } from '../js/data.js';
import { STEP } from '../js/walker.js';
import { say, span } from '../words.js';
import { EDGE } from './case.js';
import { BOARD, DISC, SHEETS } from './o_places.js';

const TURN = 2 * Math.PI, rad = Math.PI / 180, SOFT = 1.2, BLINK = .5, OUT = 6.8, QUICK = 48 * rad; // seconds to start and to stop; seconds to go dark; metres from the middle of a wheel where one is out of it; radians a second for the gaze
const mix = (a, b, w) => a + (b - a) * w, near = (a, b) => a + TURN * Math.round((b - a) / TURN); // the angle a, counted so as to be the closest to b
const towards = ([x, z], p, eye = 1.65) => [Math.atan2(p[0] - x, z - p[2]), Math.atan2(p[1] - eye, Math.hypot(p[0] - x, p[2] - z))];
// metres done after t of T seconds, L metres in all: a soft start, a steady step, a soft stop
const stride = (t, T, L) => { const v = L / (T - SOFT), ramp = x => SOFT * (x ** 3 - x ** 4 / 2); return t <= 0 ? 0 : t >= T ? L : t < SOFT ? v * ramp(t / SOFT) : t > T - SOFT ? L - v * ramp((T - t) / SOFT) : v * (t - SOFT / 2); };

export class Tour {
  on = false;
  constructor(room, ended) { Object.assign(this, { room, ended }); }

  // at: where one stands.  glance: what one looks at in passing, on the way there.  gaze: yaw and pitch on arriving, turn: how much they change there, in how many seconds.  stay: seconds, and until: something to wait for.  line: what is said
  stops() {
    const { room } = this, { plan, runs, crowns, land, clock, butterfly } = room, [truth, wild, held] = ['physical', 'mlp_next', 'cnn_tendency'].map(n => crowns.list.find(c => c.run === n) || plan.crowns.find(c => c.run === n)), leave = runs.leaves(held.run);
    // where the network that holds lets go first: the four neighbours that part most in the first days after that instant
    const parts = k => { let s = 0; for (let i = 0; i < 4; i++) for (let t = leave; t < leave + .8; t += .1) s += Math.abs(runs[held.run].at((k + i) % STATIONS, t) - runs.physical.at((k + i) % STATIONS, t)); return s; }, first = [...Array(STATIONS).keys()].reduce((a, k) => parts(k) > parts(a) ? k : a, 0);
    // a high point of the comb, near its beginning
    let top = [20, 1.2, -9]; for (let k = 15; k <= 25; k++) for (let t = 1; t < 1.9; t += .1) { const h = land.point(k, t)[1]; if (h > top[2]) top = [k, t, h]; } const [cx, , cz] = land.point(top[0], top[1]), ring = plan.portal, bob = plan.pendulum, face = (ring?.yaw ?? 135) * rad, sky = butterfly.position;
    return [
      { at: [bob[0], bob[2] + 4.6], gaze: [0, .02], turn: [0, .1, 8], stay: 9, line: ['beat'] },
      { at: [truth.x, truth.z], gaze: [-35 * rad, 0], turn: [128 * rad, .06, 11], stay: 11, line: ['forty'] },
      { at: [wild.x, wild.z], gaze: [92 * rad, .08], turn: [80 * rad, .5, 8], stay: 9.5, line: ['loses', () => span(DAYS * runs.leaves(wild.run))] },
      { at: [held.x, held.z], glance: [0, -.6, 0], gaze: [214 * rad, 0], to: (first + 1.5) / STATIONS * TURN, turn: [0, .02, 8], stay: 9, line: ['holds', () => span(DAYS * leave)],
        arrive: () => { if (clock.paused) clock.set(leave + .6); else if (clock.t > .8) clock.restart(); }, until: () => clock.paused || !clock.back && clock.t > leave + 1 && clock.t < leave + 6 },
      { at: [cx, cz], gaze: [plan.land.heading * rad, -.12], turn: [.16, 0, 8], stay: 9, line: ['ground', () => span(DAYS * STEP / land.unit)] },
      { at: [cx - 2.4, cz - 2.4], gaze: towards([cx, cz], [sky.x, sky.y, sky.z], 1.65 + top[2]), turn: [0, 0, 1], stay: 10, line: ['free'] },
      ...ring ? [{ at: [ring.x - 3 * Math.sin(face), ring.z + 3 * Math.cos(face)], gaze: [face, 0], turn: [0, 0, 1], stay: 1, until: () => room.ring.there || this.t > this.step1.T + 90, end: () => room.ring.enter() }, ...this.beyondStops(ring)] : [], // the other side may still be on its way: one waits for it, unless nothing comes any more
    ];
  }

  // the other side of the ring: along the middle, to the drawing on the butterfly, the order of the networks, the two starts. Metres of the white room
  beyondStops(ring) {
    const { room } = this, yaw = ring.yaw * rad, world = ([x, z]) => { const p = room.ring.place(x, z); return [p.x, p.z]; }, look = ([x, z], [a, y, b]) => [yaw + Math.atan2(a - x, z - b), Math.atan2(y - 1.65, Math.hypot(a - x, z - b))];
    const low = innerHeight < 480, stop = (at, way, eye, stay, line, more) => ({ at: world(at), way: way.map(world), gaze: look(at, eye), turn: [0, 0, 1], stay, line, ...more }), tall = innerHeight > innerWidth; // low: a phone on its side. Farther back and with lower eyes, so that the glass stands above the words
    return [
      stop(low ? [-1.3, -13.1] : [.6, -14.6], [[0, -5], [0, -10]], [DISC.at[0], low ? 2.1 : tall ? 2.6 : 2.7, DISC.at[2]], 16, ['neighbours']),
      stop(tall ? [-1.4, -14.6] : [-1.6, -15], [], [BOARD.at[0], tall ? 2 : 2.1, BOARD.at[2]], 10, ['first']),
      stop([tall ? 2.6 : 1.6, SHEETS.apart.at[2]], [[0, -11], [.3, -7]], [SHEETS.apart.at[0], 2.1, SHEETS.apart.at[2]], 11, ['both'], { until: () => room.clock.paused || room.clock.t > 9 }),
    ];
  }

  // ---- the way from one stop to the next: out of a wheel and into another between two teeth, around what stands in the middle
  wheel([x, z]) { return this.room.crowns.list.find(c => Math.hypot(c.x - x, c.z - z) < OUT - .1); }
  gate(c, [x, z]) { const step = TURN / STATIONS, a = (Math.round(Math.atan2(x - c.x, c.z - z) / step - .5) + .5) * step; return r => [c.x + r * Math.sin(a), c.z - r * Math.cos(a)]; }
  around(p, q, deep = 0) {
    const { plan, crowns } = this.room, d = [q[0] - p[0], q[1] - p[1]], dd = d[0] ** 2 + d[1] ** 2, side = ([x, z]) => x + z - EDGE; let worst = null; if (deep > 3 || dd < .01) return [];
    const u = side(p) / (side(p) - side(q)), off = (mix(p[0], q[0], u) - mix(p[1], q[1], u)) / 2; if (side(p) * side(q) < 0 && Math.abs(off) > 14.5) { const w = [EDGE / 2 + 14 * Math.sign(off), EDGE / 2 - 14 * Math.sign(off)]; return [...this.around(p, w, deep + 1), w, ...this.around(w, q, deep + 1)]; } // only the open corner leads to the comb
    for (const [x, z, r] of [...crowns.list.map(c => [c.x, c.z, 6.4]), [(plan.pendulum[0] + plan.lamp[0]) / 2, (plan.pendulum[2] + plan.lamp[2]) / 2, 3.4], ...plan.portal ? [[plan.portal.x, plan.portal.z, 2.2]] : []]) {
      const t = ((x - p[0]) * d[0] + (z - p[1]) * d[1]) / dd, n = [p[0] + d[0] * t - x, p[1] + d[1] * t - z], far = Math.hypot(...n), deepness = r - far; if (t > .03 && t < .97 && deepness > 0 && deepness > (worst?.deepness || 0)) worst = { x, z, r, n: far > .01 ? n.map(v => v / far) : [d[1], -d[0]].map(v => v / Math.sqrt(dd)), deepness };
    }
    if (!worst) return []; const w = [worst.x + worst.n[0] * (worst.r + .4), worst.z + worst.n[1] * (worst.r + .4)]; return [...this.around(p, w, deep + 1), w, ...this.around(w, q, deep + 1)];
  }
  path(a, b, way) {
    if (way) return Object.assign(new THREE.CatmullRomCurve3([a, ...way, b].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), { arcLengthDivisions: 1000 });
    const ca = this.wheel(a), cb = this.wheel(b), points = [a], tail = []; let p = a, q = b;
    if (ca !== cb && ca) { const g = this.gate(ca, b); if (Math.hypot(a[0] - ca.x, a[1] - ca.z) < 3) points.push(g(3.2)); points.push(g(5), p = g(OUT)); }
    if (ca !== cb && cb) { const g = this.gate(cb, p); tail.push(q = g(OUT), g(5), g(3.2)); }
    const curve = new THREE.CatmullRomCurve3([...points, ...this.around(p, q), ...tail, b].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); curve.arcLengthDivisions = 1000; return curve;
  }

  // ---- one leg: the curve, its time, and the gaze that looks a little ahead along it
  leg(i) {
    const { walker, calm } = this.room, stop = this.list[i], here = [walker.x, walker.z], curve = this.path(here, stop.at, stop.way), L = curve.getLength(), v = clamp(1.3 + .035 * L, 1.5, 2.6), pace = Math.max(2 * SOFT, L / v + SOFT), cut = calm || walker.air > .5 || !i && (L > 45 || this.beyond);
    const n = Math.max(8, Math.ceil(L * 3)), at = s => { if (s <= L) return curve.getPointAt(clamp(s / L)); const e = curve.getPointAt(1), g = curve.getTangentAt(1); return e.addScaledVector(g, s - L); }, ahead = [], down = []; let old = walker.yaw;
    if (!cut) for (let j = 0; j <= n; j++) {
      const s = j / n * L, p = at(s), q = at(s + 2.2); let yaw = near(Math.atan2(q.x - p.x, p.z - q.z), old), pitch = -.03;
      if (stop.glance) { const [a, b] = towards([p.x, p.z], stop.glance), off = near(a, yaw) - yaw, w = smooth((12 - Math.hypot(p.x - stop.glance[0], p.z - stop.glance[2])) / 5) * smooth((1.35 - Math.abs(off)) / .75); yaw += off * w; pitch = mix(pitch, b, w); } // while it is near and ahead
      ahead.push(old = yaw); down.push(pitch);
    }
    const yaw1 = near(stop.gaze[0], cut ? walker.yaw : old), turn = stop.to === undefined ? stop.turn[0] : near(stop.to, yaw1) - yaw1;
    const head = Math.max(2.4, Math.abs((ahead[0] ?? 0) - walker.yaw) / QUICK), tail = Math.max(2.8, Math.abs(yaw1 - old) / QUICK), wait = Math.max(0, head - 2.4, (head + tail) * .8 - pace); // who has to turn far turns first, then goes
    this.step1 = { i, stop, curve, L, T: cut ? BLINK : pace + wait, pace, wait, head, tail, cut, ahead, down, n, from: [walker.yaw, walker.pitch], to: [yaw1, stop.gaze[1]], turn }; this.t = 0; this.there = false; document.body.classList.toggle('dark', cut);
  }

  start() { this.beyond = !!this.room.ring?.inside; this.crossed = false; this.on = true; this.list = this.stops(); say(); this.leg(0); }
  stop() { if (!this.on) return; this.on = false; document.body.classList.remove('dark'); say(); this.ended?.(); }
  toggle() { this.on ? this.stop() : this.start(); }

  step(dt) {
    if (this.room.ring?.glide) return; if (this.crossed) { this.crossed = false; return this.leg(this.step1.i + 1); } // the ring leads through by itself
    const g = this.step1, { stop } = g, { walker, calm } = this.room, before = this.t; this.t += dt; const t = this.t, on = t - g.T;
    if (on < 0 && g.cut) return;
    if (on < 0) { // on the way
      const s = stride(t - g.wait, g.pace, g.L), p = g.curve.getPointAt(clamp(s / g.L)), f = Math.min(s / g.L * g.n, g.n - 1e-6), j = Math.floor(f), way = mix(g.ahead[j], g.ahead[j + 1], f - j), w0 = 1 - smooth(t / g.head), w1 = smooth((t - g.T + g.tail) / g.tail);
      Object.assign(walker, { x: p.x, z: p.z, yaw: mix(mix(way, g.from[0], w0), g.to[0], w1), pitch: mix(mix(mix(g.down[j], g.down[j + 1], f - j), g.from[1], w0), g.to[1], w1) });
    } else { // there. From the other side of the ring one is brought back now, in the dark
      if (this.beyond) { this.beyond = false; this.room.ring.cross(); }
      const [x, z] = stop.at, w = calm ? .6 : smooth(on / stop.turn[2]); Object.assign(walker, { x, z, yaw: g.to[0] + g.turn * w, pitch: g.to[1] + stop.turn[1] * w });
    }
    Object.assign(walker, { v: [0, 0, 0], air: 0, flying: false }); walker.place();
    if (before < g.T - 1 && t >= g.T - 1 || g.cut && !this.there) stop.line ? say(...stop.line) : say();
    if (on >= 0 && !this.there) { this.there = true; document.body.classList.remove('dark'); stop.arrive?.(); }
    if (on > stop.stay && (!stop.until || stop.until())) { say(); stop.end?.(); if (stop.end) return this.room.ring.glide ? void (this.crossed = true) : this.stop(); g.i + 1 < this.list.length ? this.leg(g.i + 1) : this.stop(); }
  }
}
