// The middle of the floor: 15 marks and one thin hand; under the glass the escape wheel and its anchor.
import * as THREE from 'three';
import { joined, screw, turned } from './matter.js';
import { escapeWheel, anchor, TEETH } from './wheels.js';
import { UNITS, smooth } from '../js/data.js';

export const GLASS = 1.25, DIAL = 5.2; // metres
const WHEEL = .86, DEEP = .5, line = (w, l, r, a) => new THREE.PlaneGeometry(w, l).translate(0, r, 0).rotateZ(-a).rotateX(-Math.PI / 2).translate(0, .009, 0);

// a thing that goes by whole steps: it leaves just before the beat and arrives on it
const stepped = (x, seconds, take = .16) => { const n = Math.floor(x + 1e-9), d = Math.min(.5, take / seconds); return n + smooth((x - n - 1 + d) / d); };

export class Dial extends THREE.Group {
  async build(m, breath) {
    const put = (g, k, to = this) => { const o = new THREE.Mesh(g, m[k]); o.receiveShadow = true; to.add(o); return o; }, around = (n, r, f) => [...Array(n)].map((_, i) => { const a = i / n * 2 * Math.PI; return f(r * Math.sin(a), -r * Math.cos(a), a, i); });
    const marks = around(UNITS, 0, (x, z, a, i) => [i ? line(.045, .5, DIAL - .31, a) : line(.09, .95, DIAL - .535, a)]).flat();
    put(joined(new THREE.RingGeometry(DIAL, DIAL + .045, 160).rotateX(-Math.PI / 2).translate(0, .009, 0), ...marks, turned([[GLASS + .2, 0], [GLASS + .2, .022], [GLASS + .19, .032], [GLASS + .19, .032], [GLASS + .01, .032], [GLASS + .01, .032], [GLASS, .02], [GLASS, -.06]], 240)), 'brass');
    put(joined(...around(6, GLASS + .1, (x, z) => screw(.055, .02).translate(x, .032, z))), 'steel'); put(joined(...around(6, GLASS + .1, (x, z, a) => new THREE.BoxGeometry(.1, .002, .014).rotateY(a * 2.7).translate(x, .053, z))), 'dark');
    await breath?.(); // the hand, in the blue of the truth; its point is the origin, like the edge of a tooth
    const tip = DIAL - .5, s = new THREE.Shape([[-.05, 0], [-.022, DIAL * .5], [-.009, DIAL - .62], [0, tip], [.009, DIAL - .62], [.022, DIAL * .5], [.05, 0], [.034, -.7], [.075, -1.02], [0, -1.1], [-.075, -1.02], [-.034, -.7]].reverse().map(([x, y]) => new THREE.Vector2(x, y - tip)));
    this.hand = new THREE.Group(); this.add(this.hand);
    const blade = put(new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelOffset: -.004, bevelSegments: 1 }), 'hand', this.hand); blade.rotation.x = -Math.PI / 2; blade.position.set(0, .04, -tip); blade.castShadow = true;
    put(turned([[.17, .035], [.17, .085], [.17, .085], [.155, .1], [.155, .1], [.09, .1]], 96), 'brass', this.hand); put(screw(.095, .125, 40), 'steel', this.hand); put(new THREE.BoxGeometry(.17, .004, .02).rotateY(.6).translate(0, .1245, 0), 'dark', this.hand);
    await breath?.(); // under the glass
    const well = new THREE.Group(); this.add(well); well.position.y = -DEEP; put(new THREE.CircleGeometry(GLASS, 64).rotateX(-Math.PI / 2), 'plate', well); put(new THREE.CylinderGeometry(GLASS, GLASS, DEEP, 64, 1, true).translate(0, DEEP / 2, 0), 'well', well);
    this.wheel = put(joined(escapeWheel(WHEEL), screw(.08, .16, 28)).translate(0, .2, 0), 'below', well); await breath?.(); const a = anchor(WHEEL); this.anchor = put(a.shape, 'belowSteel', well); this.anchor.position.set(a.pivot[0], .2, a.pivot[1]);
    this.glass = put(new THREE.CircleGeometry(GLASS, 64).rotateX(-Math.PI / 2).translate(0, .004, 0), 'glass'); return this;
  }
  update(clock) {
    this.hand.rotation.y = -stepped(clock.mark, clock.seconds) / UNITS * 2 * Math.PI;
    this.wheel.rotation.y = -(stepped(clock.total, clock.seconds) / TEETH / 2 - 1 / 12) * 2 * Math.PI; // at an even beat a tooth lies on the left side of the anchor, at an odd one on the right side
    this.anchor.rotation.y = .06 * Math.sin(Math.PI * clock.total);
  }
}
