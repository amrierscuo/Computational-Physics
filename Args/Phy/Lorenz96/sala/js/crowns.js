// Crowns one can enter: 40 places on a circle, the height around the eyes is the value.
// Truth and imitation share circle, scale and height: when the numbers are equal, the two things are in the same point.
import * as THREE from 'three';
import { STATIONS, smooth } from './data.js';

// the way back to the start; what flew far away comes down on a logarithmic scale, so the last metres are slow
const home = (a, b, u) => 6 * Math.sinh(Math.asinh(a / 6) * (1 - u) + Math.asinh(b / 6) * u);

export class Crowns extends THREE.Group {
  // list: [{ run, x, z, y, rod, truth, copy }], the last three only to change the look of that crown
  // rod, truth, copy: { geometry, material, paint, follow }. The origin of the geometry is the number; its +z looks out of the circle.
  constructor(runs, { list, radius = 5, eye = 1.65, gain = .14, rod, truth, copy }) {
    super(); Object.assign(this, { runs, list, radius, eye, gain, heights: {}, meshes: [] });
    const looks = { rod, truth, copy }, m = new THREE.Matrix4(), color = new THREE.Color(), far = new THREE.MeshDistanceMaterial();
    for (const c of list) for (const kind in looks) {
      const look = { ...looks[kind], ...c[kind] };
      if (!look.geometry || (kind === 'copy' && c.run === 'physical')) continue;
      const mesh = new THREE.InstancedMesh(look.geometry, look.material, STATIONS), follow = kind === 'rod' ? look.follow : kind; // one drawing for each crown: the ones out of sight cost nothing
      for (let k = 0; k < STATIONS; k++) { mesh.setMatrixAt(k, m.makeRotationY(Math.PI - this.angle(k)).setPosition(...this.foot(c, k))); if (look.paint) mesh.setColorAt(k, color.set(look.paint)); }
      mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(c.x, 0, c.z), 1e3); mesh.castShadow = mesh.receiveShadow = true; mesh.customDistanceMaterial = far;
      mesh.userData.slots = Array.from({ length: STATIONS }, (_, k) => ({ c, k, follow })); this.meshes.push(mesh); this.add(mesh);
    }
  }

  // station 0 is towards -z, the others follow clockwise from above: to the right for who stands inside
  angle(k) { return k / STATIONS * 2 * Math.PI; }
  foot(c, k) { const a = this.angle(k); return [c.x + this.radius * Math.sin(a), c.y || 0, c.z - this.radius * Math.cos(a)]; }

  // metres above the floor of the crown for a value; nothing is cut off: what leaves the place leaves the place
  metres(value) { return this.eye + this.gain * (value - this.runs.mean); }

  update(clock) {
    const { mean } = this.runs, u = smooth(clock.back / .85);
    for (const run of new Set(['physical', ...this.list.map(c => c.run)])) {
      const r = this.runs[run], h = this.heights[run] ||= new Float32Array(STATIONS);
      for (let k = 0; k < STATIONS; k++) { const v = r.at(k, clock.t); h[k] = this.metres(u ? mean + home(v - mean, r.at(k, 0) - mean, u) : v); }
    }
    for (const mesh of this.meshes) {
      const m = mesh.instanceMatrix.array, ball = mesh.boundingSphere, { c, follow } = mesh.userData.slots[0], foot = c.y || 0; if (!follow) continue;
      const h = this.heights[follow === 'copy' ? c.run : 'physical']; let top = 0; for (let k = 0; k < STATIONS; k++) { m[16 * k + 13] = foot + h[k]; top = Math.max(top, h[k]); }
      mesh.instanceMatrix.needsUpdate = true; ball.center.y = foot + top / 2; ball.radius = Math.hypot(this.radius + .5, top / 2 + .5); // what stands above the floor
    }
  }

  // the crown nearest to a point (networks only, if asked) and how far its centre is
  nearest(x, z, networks = false) {
    let best = null; for (const c of this.list) { const d = Math.hypot(c.x - x, c.z - z); if (!(networks && c.run === 'physical') && (!best || d < best.d)) best = { c, d }; } return best;
  }
  posts(r = .03) { return this.list.flatMap(c => [...Array(STATIONS)].map((_, k) => { const [x, , z] = this.foot(c, k); return { x, z, r }; })); }
}
