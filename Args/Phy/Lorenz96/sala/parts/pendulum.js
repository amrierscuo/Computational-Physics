// A true pendulum. Half a swing is one beat, so the length gives the pace: L = g u^2 / pi^2, u = seconds for one unit of time.
import * as THREE from 'three';
import { joined, turned, screw } from './matter.js';

const G = 9.81, rad = Math.PI / 180;
export const lengthOf = u => G * u * u / Math.PI ** 2, secondsOf = L => Math.PI * Math.sqrt(L / G);
export const SWING = 4.4 * rad, LOW = lengthOf(4), TOP = lengthOf(1), ROD = 17.22; // the bob goes from 0.99 m (one second) to 15.90 m (four seconds); the rod is longer

export const LENS = [[.9, .02], [.8685, .055], [.6, .118]];    // the bob from the side: radius and half thickness, from its rim inwards
export const NUTS = [1, 1.09];                                 // how far under the middle of the bob
export const swing = new Float32Array([0, 1, LOW, 0]);         // the pendulum now, for the shaders: sine and cosine of its angle, its length; and how high the lamp hangs, in metres

const front = g => g.rotateX(Math.PI / 2); // turned on the lathe upright, then looks to +z

export class Pendulum extends THREE.Group {
  constructor(m, x, y, z) {
    super(); this.position.set(x, y, z); const r = .9, face = [...Array(15)].map((_, i) => { const u = 1 - i / 14; return [r * u * .965, .055 + .12 * (1 - u * u)]; });
    const lens = turned([[0, -.17], [r * .965, -.055], [r * .965, -.055], [r, -.02], [r, -.02], [r, .02], [r, .02], [r * .965, .055], [r * .965, .055], ...face], 128), uv = lens.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 5);
    const ring = turned([[.3, .1], [.3, .185], [.3, .185], [.285, .2], [.285, .2], [.255, .2], [.255, .2], [.25, .18]], 96), nut = h => turned([[.13, h - .035], [.15, h - .03], [.15, h + .03], [.13, h + .035], [.13, h + .035], [.03, h + .035]], 40);
    this.bob = new THREE.Group(); const add = (g, k, to = this.bob) => { const o = new THREE.Mesh(g, m[k]); to.add(o); return o; }; // no shadow map: its shadow is a formula (soft.js)
    add(joined(front(lens), front(ring)), 'bob'); add(joined(...NUTS.map(h => nut(-h))), 'steel');
    add(joined(front(turned([[.25, .188], [0, .188]], 48)), front(screw(.07, .05)).translate(0, 0, .188)), 'steel'); add(new THREE.BoxGeometry(.14, .018, .01).rotateZ(.5).translate(0, 0, .235), 'dark');
    const tip = turned([[0, 0], [.035, .16], [.035, .16], [.035, ROD]], 16).translate(0, -ROD, 0); add(tip, 'steel', this); this.add(this.bob);
    this.reach = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, ROD, 8).translate(0, -ROD / 2, 0)); this.reach.visible = false; this.add(this.reach); // what the hand can take: the rod is thin
    this.shine = m.bob; this.own = m.bob.color.clone();
  }
  get length() { return -this.bob.position.y; }
  update(clock, camera) { const a = this.rotation.z = SWING * Math.sin(Math.PI * clock.total); this.bob.position.y = -lengthOf(clock.seconds); swing.set([Math.sin(a), Math.cos(a), this.length]);
    const near = this.bob.getWorldPosition(this.at ||= new THREE.Vector3()).distanceTo(camera.position); this.shine.color.copy(this.own).multiplyScalar(.55 + .45 * Math.min(1, Math.max(0, near - 1.5) / 4)); } // from close by the eye gets used to the bright brass
}

// what holds it: a beam from wall to wall, a brass block, a thin spring
export function hanger(m, x, y, z) {
  const g = new THREE.Group(), box = (w, h, d, dx, dy) => new THREE.BoxGeometry(w, h, d).translate(x + dx, y + dy, z), beam = new THREE.BoxGeometry(50, 1.5, 1.1).translate(0, y + 1.55, z), uv = beam.attributes.uv, p = beam.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getY(i) + p.getZ(i) + 11.5, p.getX(i)); // the grain runs along the beam
  g.add(new THREE.Mesh(beam, m.wood), new THREE.Mesh(joined(box(.7, .5, .5, 0, .55), box(.34, .22, .34, 0, .28)), m.brass), new THREE.Mesh(box(.16, .22, .012, 0, .1), m.steel)); return g;
}

// the scale under its tip, leaning towards who stands at the centre: a line every half degree, where the tip will be
export function scale(m, x, y, z) {
  const g = new THREE.Group(), s = new THREE.Shape([[.2, -.03], [.2, .02], [.02, .1], [-.05, .1], [-.05, -.03]].map(p => new THREE.Vector2(...p))), bar = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 3.4, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x + 1.7, 0, z), m.brass), lean = Math.atan2(.08, .18), lines = [];
  bar.castShadow = bar.receiveShadow = true; for (let d = -5; d <= 5; d += .5) { const l = d % 1 ? .06 : d ? .1 : .17; lines.push(new THREE.PlaneGeometry(.012, l).translate(0, -l / 2, .001).rotateX(lean - Math.PI / 2).translate(x + ROD * Math.sin(d * rad), .1, z + .021)); }
  g.add(bar, new THREE.Mesh(joined(...lines), m.dark)); return g;
}
