// The plan of the place, like an engraving: thin light lines over the dark, each where the thing really is, all at one scale. Key O.
// Upright things are laid down on the floor, as old plans do: the line of a tooth is as long as the tooth is high. The plates of the comb are lines too, broad where the truth is high.
import { STATIONS, UNITS, DAYS, COLORS, clamp } from '../js/data.js';
import { word } from '../words.js';
import { EDGE, WALLS } from './case.js';
import { DIAL, GLASS } from './dial.js';
import { SWING, lengthOf } from './pendulum.js';

const INK = '#ecd8b2', THICK = 1.1, TURN = 2 * Math.PI, { L, R, B, F } = WALLS, { min, max, abs, sin, cos, round, floor, ceil } = Math;
const wheel = (n, r, from = 0) => [...Array(n)].map((_, i) => { const a = (i + from) / n * TURN; return [r * sin(a), -r * cos(a)]; }); // n points of a circle, clockwise from -z

export class Plan {
  on = false;
  constructor(room) {
    this.room = room; const box = document.getElementById('plan'); [this.still, this.live] = [0, 1].map(() => box.appendChild(document.createElement('canvas')).getContext('2d'));
    const v = room.runs.physical.v; this.low = v.reduce((a, b) => min(a, b)); this.high = v.reduce((a, b) => max(a, b)); document.fonts.load('16px Routed').then(() => this.fit(), () => { });
  }
  toggle(on = !this.on) { this.on = on; this.fit(); }

  // time runs along the longer side of the window, to the right or downwards; the plates fall on whole pixels, or they would shimmer
  fit() {
    if (!this.on) return; if (this.beyond = this.room.ring?.inside && this.room.ring.there?.map) return this.beyond.fitRoom(this); const { land } = this.room, [ax, az] = land.ahead, [rx, rz] = land.right, w = innerWidth, h = innerHeight, tall = h > w, ratio = min(devicePixelRatio, 4); // the still sheet has every pixel of the screen, the moving one no more than two for each point
    this.ratio = min(ratio, 2); for (const [c, r] of [[this.still, ratio], [this.live, this.ratio]]) { c.canvas.width = round(w * r); c.canvas.height = round(h * r); c.setTransform(r, 0, 0, r, 0, 0); }
    const far = [[L - THICK, B - THICK], [R + THICK, B - THICK], [L - THICK, F + THICK], land.world(0, land.long), land.world(land.wide, land.long)].map(([x, z]) => [x * ax + z * az, x * rx + z * rz]), u = far.map(p => p[0]), s = far.map(p => p[1]);
    const side = tall ? 16 : 56, head = tall ? 60 : h < 500 ? 40 : 84, foot = (tall || h < 500 ? 78 : 110) + (this.room.walker ? 0 : 40), long = max(...u) - min(...u), across = max(...s) - min(...s); let k = min(((tall ? h : w) - (tall ? head + foot : 2 * side)) / long, ((tall ? w : h) - (tall ? 2 * side : head + foot)) / across), every = 1;
    while (k * land.dq * every * ratio < 2.6) every++; k = this.k = floor(k * land.dq * every * ratio) / (land.dq * every * ratio); this.every = every; this.tall = tall;
    const middle = (max(...s) + min(...s)) / 2, U = round((tall ? head + (h - head - foot - long * k) / 2 : (w - long * k) / 2) - min(...u) * k), S = tall ? w / 2 - 10 + middle * k : head + (h - head - foot) / 2 - middle * k;
    this.at = ([x, z]) => { const a = U + (x * ax + z * az) * k, b = (x * rx + z * rz) * k; return tall ? [S - b, a] : [a, S + b]; }; this.engrave();
  }

  trace(c, points, closed) { c.beginPath(); points.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...this.at(p))); if (closed) c.closePath(); }
  line(c, width, alpha, points, closed, color = INK) { this.trace(c, points, closed); Object.assign(c, { lineWidth: width, globalAlpha: alpha, strokeStyle: color }); c.stroke(); }
  round(c, width, alpha, [x, z], r) { c.beginPath(); c.arc(...this.at([x, z]), r * this.k, 0, TURN); Object.assign(c, { lineWidth: width, globalAlpha: alpha, strokeStyle: INK }); c.stroke(); }
  write(c, text, [x, y], align, color = INK, alpha = .95) { Object.assign(c, { font: "17px Routed, 'DIN Alternate', Bahnschrift, sans-serif", textAlign: align, textBaseline: 'middle', fillStyle: color, strokeStyle: '#040302', lineWidth: 5, globalAlpha: alpha }); c.strokeText(text, x, y); c.fillText(text, x, y); }
  // one plate of the comb at q metres after t = 0, as broad as the truth is high there
  plate(c, q, grow = 0) {
    const { land, runs } = this.room, wide = land.dq * this.every * this.k, row = q / land.unit / UNITS * runs.physical.last, n = STATIONS * (this.k > 3.5 ? 4 : 2), i = floor(row), f = row - i, edge = [[], []];
    for (let j = 0; j <= n; j++) {
      const s = j / n * STATIONS, value = runs.physical.around(i, s) * (1 - f) + (f && runs.physical.around(i + 1, s) * f), half = (wide * (.1 + .68 * clamp((value - this.low) / (this.high - this.low))) + grow) / 2 / this.k;
      for (const e of [0, 1]) edge[e].push(land.world(s * land.station, q + (e ? half : -half)));
    }
    this.trace(c, [...edge[0], ...edge[1].reverse()], true); c.fill();
  }

  engrave() {
    const c = this.still, { room: { crowns, land, butterfly, plan }, at, k } = this; c.clearRect(0, 0, innerWidth, innerHeight); c.lineJoin = 'round';
    // the lamp and its light
    if (plan.lamp) { const [x, y] = at([plan.lamp[0], plan.lamp[2]]), glow = c.createRadialGradient(x, y, 0, x, y, 15 * k); glow.addColorStop(0, 'rgba(255,205,150,.30)'); glow.addColorStop(.35, 'rgba(255,205,150,.09)'); glow.addColorStop(1, 'rgba(255,205,150,0)'); c.globalAlpha = 1; c.fillStyle = glow; c.fillRect(x - 15 * k, y - 15 * k, 30 * k, 30 * k); this.round(c, 1.2, 1, [plan.lamp[0], plan.lamp[2]], .42); }
    // the walls, hatched; the slate, with its joints
    const inner = [[R, EDGE - R], [R, B], [L, B], [L, F], [EDGE - F, F]], outer = [[R + THICK, EDGE - R], [R + THICK, B - THICK], [L - THICK, B - THICK], [L - THICK, F + THICK], [EDGE - F, F + THICK]], wall = [...inner, ...[...outer].reverse()];
    c.save(); this.trace(c, wall, true); c.clip(); c.globalAlpha = .6; c.strokeStyle = INK; c.lineWidth = .8; c.beginPath(); for (let i = 0, n = max(innerWidth, innerHeight), step = k > 3.5 ? 3 : 2; i < n; i += step) this.tall ? (c.moveTo(0, i + .5), c.lineTo(innerWidth, i + .5)) : (c.moveTo(i + .5, 0), c.lineTo(i + .5, innerHeight)); c.stroke(); c.restore();
    this.line(c, 1.1, .95, wall, true); c.save(); this.trace(c, inner, true); c.clip(); this.line(c, .7, .2, [[EDGE - F, F], [R, EDGE - R]]);
    for (let i = ceil(L / 4 - .5); i <= R / 4 + .5; i++) { const x = 4 * (i - .5), row = i; this.line(c, .7, .16, [[x, B], [x, F]]); for (let j = -6; j < 7; j++) { const y = 6 * (j - .37 * row + round(.37 * row)); this.line(c, .7, .16, [[x, -y], [x + 4, -y]]); } } c.restore();
    for (const p of [[R + .3, EDGE - R - .3], [EDGE - F - .3, F + .3]]) this.round(c, 1.1, .95, p, .75);
    // what hangs above: the beam and the butterfly, dotted
    c.setLineDash([4, 4]); if (plan.pendulum) for (const d of [-.55, .55]) this.line(c, .8, .32, [[L, plan.pendulum[2] + d], [R, plan.pendulum[2] + d]]); c.setLineDash([]);
    if (butterfly?.shape) { butterfly.updateWorldMatrix(true, false); const e = butterfly.matrixWorld.elements, p = []; for (let i = 0; 3 * i < butterfly.shape.length; i += 4) { const [x, y, z] = butterfly.world(butterfly.shape.subarray(3 * i, 3 * i + 3)); p.push([e[0] * x + e[4] * y + e[8] * z + e[12], e[2] * x + e[6] * y + e[10] * z + e[14]]); } this.line(c, .6, .24, p); }
    // the dial, the three wheels, the ring
    this.round(c, 1, .8, [0, 0], DIAL); this.round(c, 1, .8, [0, 0], GLASS); wheel(UNITS, 1).forEach(([x, z], i) => { const r = DIAL - (i ? .9 : 1.5); this.line(c, i ? 1 : 1.6, .8, [[x * r, z * r], [x * DIAL, z * DIAL]]); });
    for (const { x, z } of crowns.list) { for (const r of [crowns.radius + .34, crowns.radius - .34]) this.round(c, .9, .75, [x, z], r); this.round(c, .9, .75, [x, z], .62); for (const [a, b] of wheel(4, 1)) for (const d of [-.13, .13]) this.line(c, .7, .5, [[x + .62 * a + d * b, z + .62 * b - d * a], [x + 4.66 * a + d * b, z + 4.66 * b - d * a]]); }
    if (plan.portal) { const { x, z, yaw } = plan.portal, a = yaw * Math.PI / 180, r = 1.35; this.line(c, 2.4, 1, [[x - r * cos(a), z - r * sin(a)], [x + r * cos(a), z + r * sin(a)]], false, '#ffffff'); }
    // the comb: every plate, and a mark for each unit of time
    c.fillStyle = INK; c.globalAlpha = .82; for (let q = 0; q < land.long + .01; q += land.dq * this.every) this.plate(c, q);
    for (let t = 0; t <= UNITS; t++) { const long = t % 5 ? 1.8 : 2.9, q = t * land.unit; this.line(c, 1, .8, [land.world(land.wide + .8, q), land.world(land.wide + long, q)]); if (long > 2 && !this.tall) { const [x, y] = at(land.world(land.wide + long, q)); this.write(c, t < UNITS ? t * DAYS : word('days', UNITS * DAYS), [x, y + 13], 'center', INK, .8); } }
    // the names, outside the walls
    const [hx] = at([0, 0]); this.names = []; for (const [{ x, z, run }, to] of crowns.list.map(c => [c, abs(c.x - L) < abs(c.z - B) ? [L - 5, c.z + 2] : [c.x * 1.25, B - 5]])) { const p = at(to), left = p[0] < hx, d = Math.hypot(to[0] - x, to[1] - z), rim = [x + (to[0] - x) / d * 5.34, z + (to[1] - z) / d * 5.34]; this.line(c, .8, .6, [rim, to]); this.names.push([run === 'physical' ? word('truth') : word('network')[run], [p[0] + (left ? -6 : 6), p[1]], left ? 'right' : 'left', COLORS[run]]); }
  }

  draw() {
    if (this.beyond) return this.beyond.drawRoom(this); const c = this.live, { at, k, room: { clock, crowns, land, dial, pend, plan, butterfly, walker } } = this, blue = COLORS.physical; if (!at) return; c.clearRect(0, 0, innerWidth, innerHeight); c.lineCap = 'butt';
    // the present: its plate, and the day
    if (clock.light > 0) { const q = clock.mark * land.unit, [x, y] = at(land.world(0, q)); c.fillStyle = blue; c.globalAlpha = .22 * clock.light; this.plate(c, q, 7); c.globalAlpha = clock.light; this.plate(c, q, 1.6); this.write(c, word('day', floor(clock.mark * DAYS + 1e-9)), this.tall ? [x, y - 13] : [x, y - 16], this.tall ? 'right' : 'center', blue, clock.light); }
    // the teeth: the network's line is the broad one, the truth lies on it; under the floor there is nothing to see
    for (const s of crowns.list) for (const run of new Set([s.run, 'physical'])) wheel(STATIONS, 1).forEach(([x, z], i) => { const r = crowns.radius, h = crowns.heights[run][i]; if (h > 0) this.line(c, (run === 'physical' ? .2 : .44) * k, run === 'physical' ? 1 : .9, [[s.x + x * r, s.z + z * r], [s.x + x * (r + h), s.z + z * (r + h)]], false, COLORS[run]); });
    for (const n of this.names) this.write(c, ...n);
    const a = -(dial?.hand.rotation.y ?? -floor(clock.mark) / UNITS * TURN); this.line(c, 1.6, 1, [[-1.1 * sin(a), 1.1 * cos(a)], [(DIAL - .5) * sin(a), -(DIAL - .5) * cos(a)]], false, blue);
    c.lineCap = 'round'; if (plan.pendulum) { const [px, , pz] = plan.pendulum, x = px + lengthOf(clock.seconds) * sin(pend?.rotation.z ?? SWING * sin(Math.PI * clock.total)); this.line(c, max(2, .35 * k), 1, [[x - .72, pz], [x + .72, pz]], false, '#ffe3ae'); }
    if (butterfly?.ball) { const e = butterfly.ball.matrixWorld.elements, [x, y] = at([e[12], e[14]]); c.globalAlpha = 1; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 1.6, 0, TURN); c.fill(); }
    if (!walker) return; const p = [walker.x, walker.z], [x, y] = at(p), reach = max(9, 46 / k); c.globalAlpha = 1; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 4, 0, TURN); c.fill();
    for (const d of [-.61, .61]) { const b = walker.yaw + d, [ex, ey] = at([p[0] + reach * sin(b), p[1] - reach * cos(b)]), fade = c.createLinearGradient(x, y, ex, ey); fade.addColorStop(0, '#fff'); fade.addColorStop(1, '#fff0'); Object.assign(c, { lineWidth: 1.4, strokeStyle: fade }); c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); }
  }
}

