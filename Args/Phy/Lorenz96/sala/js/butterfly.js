// Lorenz-63 above the centre, computed here: one wire that closes on itself, a point that runs on it for ever, and drops of points that start together and spread.
// The wire is a closed orbit of the equations: 13 turns round one wing, 13 round the other, then the same way again. The equations have infinitely many of them
// and nothing stays on one by itself: a drop that falls on the wire follows it for a while and then leaves it.
// Everything follows the count of the clock; a turn takes about 0.7 beats, the whole wire 18.62, so the point is never in time with the rest.
import * as THREE from 'three';
import { step63 } from './data.js';
import { Thread, grains } from './threads.js';

const PERIOD = 18.622957068560176, N = 3724, START = [-2.8939486207608587, 1.0383914325422416, 27]; // where it goes down through z = 27, found with Newton's method: at the first beat the point comes down here, right over the pendulum
const H = .01, DROP = .6; // step of the drops; radius of a drop, in the units of the equations

export class Butterfly extends THREE.Group {
  // x, y, z: its middle.  size: metres for each unit of x and y; z is a little shorter, as in the showroom (0.42 and 0.34).  tilt: 90 = lying flat above the head.
  // spin: turns it about its own axis; at 55 degrees both wings lie open, one beside the other, for who looks up.
  constructor({ x = 0, y = 22, z = 0, size = .28, tilt = 70, turn = 0, spin = 55, points = 2500, shapeLook, ball, drop, shapeWidth = .034 } = {}) {
    super(); this.spin = [Math.cos(spin * Math.PI / 180), Math.sin(spin * Math.PI / 180)]; this.position.set(x, y, z); this.rotation.set(tilt * Math.PI / 180, turn * Math.PI / 180, 0, 'YXZ'); this.scale.set(size, size * .34 / .42, size); this.size = size; this.period = PERIOD;
    const p = Float64Array.from(START), wire = this.shape = new Float32Array(3 * N + 3), placed = new Float32Array(3 * N + 3), order = new Float32Array(2 * N + 2);
    for (let i = 0; i <= N; i++) { wire.set(i < N ? p : START, 3 * i); placed.set(this.world(wire.subarray(3 * i, 3 * i + 3)), 3 * i); order.fill(i / N, 2 * i, 2 * i + 2); step63(p, PERIOD / N); }
    this.whole = new Thread(N + 1, shapeLook || new THREE.MeshBasicMaterial({ color: 0x888888, opacity: .5 }), shapeWidth).set(placed); this.whole.frustumCulled = true; this.whole.geometry.setAttribute('order', new THREE.BufferAttribute(order, 1)); // 0 to 1 along the wire
    this.ball = new THREE.Mesh(ball?.geometry || new THREE.SphereGeometry(.12, 24, 16), ball?.material || new THREE.MeshBasicMaterial({ color: 0xffffff }));
    this.ball.scale.set(1 / size, 1 / this.scale.y, 1 / size); // the ball keeps its own measure in metres
    this.hint = new THREE.Mesh(this.ball.geometry, this.ball.material); this.hint.scale.copy(this.ball.scale).multiplyScalar(.6); this.hint.visible = false;
    this.n = points; this.grains = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(points * 3), 3)), drop || grains({ size: .05 }));
    this.grains.frustumCulled = false; this.strong = this.grains.material.opacity; this.add(this.whole, this.ball, this.grains, this.hint); this.reset();
  }

  world([x, y, z]) { const [c, s] = this.spin; return [c * x + s * y, z - 25, c * y - s * x]; } // z of the equations upwards
  phase(total) { const f = total / PERIOD; return f - Math.floor(f); } // 0 to 1 along the wire
  at(total) { const f = this.phase(total) * N, i = 3 * Math.min(N - 1, Math.floor(f)), u = f - i / 3, w = this.shape; return [0, 1, 2].map(c => w[i + c] + u * (w[i + 3 + c] - w[i + c])); }

  reset() { this.steps = 0; this.now = this.at(0); this.round = null; this.launch(); }
  // a drop: many points inside a small ball around c, all at the same instant
  launch(c = this.at(this.steps * H)) {
    this.born = this.steps; this.fell = c; this.cloud = new Float64Array(this.n * 3);
    for (let i = 0; i < this.n; i++) { const r = DROP * Math.cbrt((i + .5) / this.n), u = 1 - 2 * ((i * .7548777) % 1), a = 2 * Math.PI * ((i * .5698403) % 1), s = Math.sqrt(1 - u * u); this.cloud.set([c[0] + r * s * Math.cos(a), c[1] + r * s * Math.sin(a), c[2] + r * u], 3 * i); }
    this.before = this.cloud.slice();
  }
  step() { this.before.set(this.cloud); step63(this.cloud, H); this.steps++; }

  age(total) { return total - this.born * H; } // how long ago the last drop fell
  // how wide the drop is now: rms distance from its middle, in the units of the equations
  spread(p = this.cloud) { const m = [0, 0, 0]; p.forEach((v, i) => m[i % 3] += v / this.n); return Math.sqrt(p.reduce((s, v, i) => s + (v - m[i % 3]) ** 2, 0) / this.n); }

  update(clock) {
    const target = clock.total / H, n = Math.floor(target + 1e-6), f = target - n; if (n + 1 < this.steps) this.reset();
    const round = clock.back < .5 ? clock.zero : clock.next; if (this.round !== null && round !== this.round) this.launch(); this.round = round; // a new drop for every round, falling from the ball
    while (this.steps < n + 1) this.step(); this.now = this.at(clock.total); this.ball.position.set(...this.world(this.now));
    const p = this.grains.geometry.attributes.position, q = p.array, [c, s] = this.spin, mix = i => this.before[i] + (this.cloud[i] - this.before[i]) * f;
    for (let i = 0; i < q.length; i += 3) { const x = mix(i), y = mix(i + 1); q[i] = c * x + s * y; q[i + 1] = mix(i + 2) - 25; q[i + 2] = c * y - s * x; }
    p.needsUpdate = true; this.grains.material.opacity = this.strong * clock.light;
  }

  // a small mark on the wire, where a drop would fall
  look(ray) { const c = ray && this.aim(ray); this.hint.visible = !!c; if (c) this.hint.position.set(...this.world(c)); }
  // the point of the wire a ray looks at (within some degrees), or null
  aim(ray, degrees = 2.5) {
    this.updateWorldMatrix(true, false); const v = new THREE.Vector3(), o = ray.origin; let best = Math.cos(degrees * Math.PI / 180), found = null;
    for (let i = 0; i < this.shape.length; i += 9) { v.set(...this.world(this.shape.subarray(i, i + 3))).applyMatrix4(this.matrixWorld).sub(o).normalize(); const c = v.dot(ray.direction); if (c > best) { best = c; found = i; } }
    return found === null ? null : this.shape.slice(found, found + 3);
  }
}
