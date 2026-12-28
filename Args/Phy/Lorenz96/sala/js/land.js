// The landscape of time: 2 m from one station to the next, 10 m for each unit of time, 20 cm for each unit of the value.
// Its rows stand on the instants of the run; between two stations the ground is a smooth curve through the numbers. The ring is closed: after station 40 comes station 1.
// Around the data an apron (before, after, side) brings the ground down to the floor: there the numbers fade, it stands for nothing.
import * as THREE from 'three';
import { STATIONS, UNITS, clamp, smooth } from './data.js';

const ease = (d, over) => over ? smooth(d / over) : 1;

// the light of the present on the ground, for a standard material; what the material already does stays.  The present is a bright bar from station 1 to station 1: the light falls with the distance from it
function lit(material, unit, station, { color = 0xffffff, strength = .5, reach = 1.6 }) {
  const u = { uNow: { value: 0 }, uLit: { value: 1 }, uGlow: { value: new THREE.Color(...[color].flat()).multiplyScalar(strength) } }, own = material.onBeforeCompile, key = material.customProgramCacheKey(), half = STATIONS / 2;
  material.onBeforeCompile = (s, r) => {
    own.call(material, s, r); Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec2 when; varying vec2 vWhen;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWhen = when;');
    s.fragmentShader = 'varying vec2 vWhen; uniform float uNow, uLit; uniform vec3 uGlow;\n' + s.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      { vec2 off = vec2( vWhen.x - uNow, 0. ) * ${(unit / reach).toFixed(4)} + vec2( 0., max( 0., abs( vWhen.y - ${half.toFixed(1)} ) - ${half.toFixed(1)} ) * ${(station / reach).toFixed(4)} ); totalEmissiveRadiance += mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( .33 ) ) ), .7 ) * uGlow * uLit / ( 1. + dot( off, off ) ); }`);
  };
  material.customProgramCacheKey = () => key + ' lit'; return u;
}

export class Land extends THREE.Group {
  // x, z: middle of the line t = 0.  heading: where time goes, degrees clockwise from -z.  level: height of the mean value.
  // fine: columns between two stations.  every: one row every so many instants.  glow: { color, strength, reach }, the present lights the ground around it.
  constructor(runs, { run = 'physical', x = 0, z = 0, heading = 0, station = 2, unit = 10, gain = .2, level = 0, before = 8, after = 10, side = 8, fine = 4, every = 1, material, line = {}, glow }) {
    super(); const a = heading * Math.PI / 180, r = runs[run], instants = r.last, ds = station / fine, dq = unit * UNITS / instants * every;
    const wide = STATIONS * station, long = UNITS * unit; [before, after] = [before, after].map(m => Math.round(m / dq) * dq); side = Math.round(side / ds) * ds;
    const cols = Math.round((wide + 2 * side) / ds) + 1, rows = Math.round((before + long + after) / dq) + 1;
    Object.assign(this, { x, z, right: [Math.cos(a), Math.sin(a)], ahead: [Math.sin(a), -Math.cos(a)], station, unit, wide, long, before, after, side, ds, dq, cols, rows, fine });

    const H = this.H = new Float32Array(cols * rows), p = new Float32Array(cols * rows * 3), uv = new Float32Array(cols * rows * 2), when = new Float32Array(cols * rows * 2), ix = new Uint32Array((cols - 1) * (rows - 1) * 6), cells = [[], []];
    for (let j = 0, n = 0; j < rows; j++) for (let i = 0; i < cols; i++, n++) {
      const s = i * ds - side, q = j * dq - before, row = clamp(Math.round(q / dq) * every, 0, instants);
      const w = ease(q + before, before) * ease(long + after - q, after) * ease(s + side, side) * ease(wide + side - s, side);
      H[n] = w * (level + gain * (r.around(row, s / station) - runs.mean));
      const [X, Z] = this.world(s, q); p.set([X, H[n], Z], n * 3); uv.set([s, q], n * 2); when.set([q / unit, s / station], n * 2);
      if (i && j) cells[+(s > 0 && s <= wide && q > 0 && q <= long)].push(n);
    }
    cells.flat().forEach((n, i) => ix.set([n - cols - 1, n - cols, n, n - cols - 1, n, n - 1], 6 * i)); this.apron = 6 * cells[0].length; // the apron first: geometry.setDrawRange(0, land.apron) leaves the numbers to other shapes
    const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); // uv in metres
    g.setAttribute('when', new THREE.BufferAttribute(when, 2)); // time (units) and station of every point, for shaders
    g.computeVertexNormals();
    if (glow) this.glow = lit(material, unit, station, glow); this.mesh = new THREE.Mesh(g, material); this.mesh.receiveShadow = this.mesh.castShadow = true; this.add(this.mesh);

    // the present instant: a thin strip that lies on the ground from station 1 to station 1
    this.stripe = { width: .12, lift: .02, material: new THREE.MeshBasicMaterial({ color: 0xffffff }), ...line };
    const n = STATIONS * fine + 1, li = []; for (let i = 1; i < n; i++) li.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); lg.setIndex(li);
    lg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    this.line = new THREE.Mesh(lg, this.stripe.material); this.line.material.transparent = true; this.line.frustumCulled = false; this.strong = this.line.material.opacity; this.add(this.line);
  }

  // s metres to the right of station 1, q metres after t = 0
  world(s, q) { const c = s - this.wide / 2; return [this.x + c * this.right[0] + q * this.ahead[0], this.z + c * this.right[1] + q * this.ahead[1]]; }
  local(x, z) { const dx = x - this.x, dz = z - this.z; return [dx * this.right[0] + dz * this.right[1] + this.wide / 2, dx * this.ahead[0] + dz * this.ahead[1]]; }

  // height of the drawn ground: the same triangles as the picture
  relief(s, q) {
    const u = (s + this.side) / this.ds, v = (q + this.before) / this.dq; if (u < 0 || v < 0 || u > this.cols - 1 || v > this.rows - 1) return 0;
    const i = Math.min(Math.floor(u), this.cols - 2), j = Math.min(Math.floor(v), this.rows - 2), n = j * this.cols + i, a = this.H[n], b = this.H[n + 1], d = this.H[n + this.cols], e = this.H[n + this.cols + 1], x = u - i, y = v - j;
    return x > y ? a + x * (b - a) + y * (e - b) : a + y * (d - a) + x * (e - d);
  }
  height(x, z) { return this.relief(...this.local(x, z)); }
  point(k, t) { const s = k * this.station, q = t * this.unit, [x, z] = this.world(s, q); return [x, this.relief(s, q), z]; } // station k (0 to 40), time t
  // the nearest point of the landscape, apron included
  inside(x, z) { const [s, q] = this.local(x, z); return this.world(clamp(s, -this.side, this.wide + this.side), clamp(q, -this.before, this.long + this.after)); }

  update(clock) {
    const p = this.line.geometry.attributes.position, { width, lift } = this.stripe, q = clamp(clock.mark * this.unit, width / 2, this.long - width / 2);
    for (let i = 0; i < p.count; i++) { const s = (i >> 1) * this.ds, e = q + (i & 1 ? width / 2 : -width / 2), [x, z] = this.world(s, e); p.setXYZ(i, x, this.relief(s, e) + lift, z); }
    p.needsUpdate = true; this.line.material.opacity = this.strong * clock.light; this.line.visible = clock.light > 0;
    if (this.glow) { this.glow.uNow.value = clock.mark; this.glow.uLit.value = clock.light; }
  }

  // a flat round floor with the landscape cut out of it, uv in metres
  floor(radius, n = 160) {
    const cut = (poly, side) => poly.flatMap((p, i) => { const o = poly[(i + 1) % poly.length], a = side(p), b = side(o), mid = [p[0] + (o[0] - p[0]) * a / (a - b), p[1] + (o[1] - p[1]) * a / (a - b)]; return a >= 0 ? b >= 0 ? [p] : [p, mid] : b >= 0 ? [mid] : []; });
    let left = [...Array(n)].map((_, i) => [radius * Math.sin(i / n * 2 * Math.PI), -radius * Math.cos(i / n * 2 * Math.PI)]); const v = [], lap = .03;
    for (const side of [([s, q]) => -this.before + lap - q, ([s, q]) => q - this.long - this.after + lap, ([s]) => -this.side + lap - s, ([s]) => s - this.wide - this.side + lap]) {
      const f = p => side(this.local(...p)), out = cut(left, f); left = cut(left, p => -f(p));
      for (let i = 2; i < out.length; i++) for (const [x, z] of [out[0], out[i], out[i - 1]]) v.push(x, 0, z);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap((x, i) => i % 3 === 1 ? [] : [x]), 2)); g.setAttribute('when', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2).fill(-9), 2)); return g; // no instant here
  }
}
