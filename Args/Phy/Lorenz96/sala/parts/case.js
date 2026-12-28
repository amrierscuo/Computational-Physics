// The case of the clock: four walls of oak that go up into the dark, a floor of ruled slate, one corner open where time begins.
import * as THREE from 'three';
import { Quads, joined, relief } from './matter.js';

export const EDGE = 27 - 8 * Math.SQRT2 + .04;                                                     // the floor ends where x + z = EDGE: there the landscape begins
export const WALLS = { L: -25, R: 25, B: -28.5, F: 25 }; const { L, R, B, F } = WALLS, HIGH = 60;  // metres: left, right, before, behind
export const BOX = { low: [L, 0, B], high: [R, HIGH, F], edge: EDGE };
const PIECES = [[0, 256, 5.4], [256, 256, 5.4], [512, 200, 4.7], [712, 136, 3.6], [848, 88, 2.8], [936, 88, 2.8]]; // the six boards in tex/oak.webp: where they begin, how wide they are there, metres
const chance = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// boards from a to b (left to right for who looks at the wall from inside), of all widths, never the same piece twice in a row, stretched a little to fill the wall
function boards(q, a, b, seed) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), r = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], at = (s, y, out) => [a[0] + r[0] * s - r[1] * out, y, a[1] + r[1] * s + r[0] * out], row = []; // s along the wall, out into the room
  for (let i = 0, sum = 0; sum < len - 2; i++) { let k = Math.floor(6 * chance(seed + 7.3 * i)); if (k === row.at(-1)) k = (k + 2) % 6; row.push(k); sum += PIECES[k][2]; }
  const fit = len / row.reduce((s, k) => s + PIECES[k][2], 0); let s = 0;
  row.forEach((k, i) => { const [x, w, m] = PIECES[k], W = m * fit; q.add([at(s, 0, 0), at(s + W, 0, 0), at(s + W, HIGH, 0), at(s, HIGH, 0)], [[0, 0], [W, 0], [W, HIGH], [0, HIGH]], [x / 1024, w / 1024, chance(seed + 3.1 * i + .5), W]); s += W; });
  // the board at the foot, grain lying down
  const foot = [[.32, 0], [.32, .95], [.2, 1.12], [0, 1.16]];
  for (let k = 0; k < 3; k++) { const [o0, y0] = foot[k], [o1, y1] = foot[k + 1], u = 1 + y0, v = 1 + y1 + .1 * k; q.add([at(0, y0, o0), at(len, y0, o0), at(len, y1, o1), at(0, y1, o1)], [[u, 0], [u, len], [v, len], [v, 0]], [.25, .25, chance(seed), 5.5]); }
}

export function theCase({ wood, slate }, hole, phone) {
  const all = new THREE.Group(), q = new Quads(), out = new Quads();
  boards(q, [L, F], [L, B], 1); boards(q, [L, B], [R, B], 20); boards(q, [R, B], [R, EDGE - R - .7], 40); boards(q, [EDGE - F - .7, F], [L, F], 60);
  // the two short walls are also seen from the landscape, from behind
  out.add([[R + 1, 0, EDGE - R - .7], [R + 1, 0, B], [R + 1, HIGH, B], [R + 1, HIGH, EDGE - R - .7]], [[0, 0], [18.5, 0], [18.5, HIGH], [0, HIGH]]);
  out.add([[L, 0, F + 1], [EDGE - F - .7, 0, F + 1], [EDGE - F - .7, HIGH, F + 1], [L, HIGH, F + 1]], [[0, 0], [15, 0], [15, HIGH], [0, HIGH]]);
  // the two walls nearest to the view from outside are drawn only from inside; from outside one sees their foot, cut
  const T = 1.1, C = 1.16; out.add([[R + T, C, B - T], [L - T, C, B - T], [L, C, B], [R, C, B]], [[1, 0], [1, 52], [2.1, 52], [2.1, 0]]); out.add([[L - T, C, B - T], [L - T, C, F + T], [L, C, F], [L, C, B]], [[1, 0], [1, 52], [2.1, 52], [2.1, 0]]);
  out.add([[R + T, 0, B - T], [L - T, 0, B - T], [L - T, C, B - T], [R + T, C, B - T]], [[2.2, 0], [2.2, 52], [3.3, 52], [3.3, 0]]); out.add([[L - T, 0, B - T], [L - T, 0, F + T], [L - T, C, F + T], [L - T, C, B - T]], [[2.2, 0], [2.2, 52], [3.3, 52], [3.3, 0]]);
  const walls = new THREE.Mesh(q.geometry(), wood), back = new THREE.Mesh(out.geometry(), wood); walls.receiveShadow = true;
  // round posts where the case opens
  const post = new THREE.CylinderGeometry(.75, .75, HIGH, 28, 1, true).translate(0, HIGH / 2, 0), uv = post.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4.7 + .4, uv.getY(i) * HIGH);
  const posts = new THREE.Mesh(joined(...[[R + .3, EDGE - R - .3], [EDGE - F - .3, F + .3]].map(([x, z]) => post.clone().translate(x, 0, z))), wood); posts.receiveShadow = true;
  // the floor, with a round hole for the glass; uv in metres
  const s = new THREE.Shape([[L, -F], [EDGE - F, -F], [R, R - EDGE], [R, -B], [L, -B]].map(p => new THREE.Vector2(...p))); s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, 2 * Math.PI, true));
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(s, 64).rotateX(-Math.PI / 2), slabs(slate, phone)); floor.receiveShadow = true;
  all.add(walls, back, posts, floor); return all;
}

// ruled slate in big slabs: every slab is another piece of the photograph; closer, the same stone comes back six times smaller
function slabs(map, phone) {
  const m = new THREE.MeshStandardMaterial({ map, color: 0xd2e2f0, roughness: .52, envMapIntensity: .2, dithering: true });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n float tall; vec4 chance( vec2 p ) { return fract( sin( vec4( dot( p, vec2( 127.1, 311.7 ) ), dot( p, vec2( 269.5, 183.3 ) ), dot( p, vec2( 419.2, 371.9 ) ), dot( p, vec2( 17.7, 91.3 ) ) ) ) * 43758.5453 ); }\n' + relief)
      .replace('#include <map_fragment>', `
      vec2 size = vec2( 4., 6. ), g = vMapUv / size + vec2( .5, 0. ); float row = floor( g.x ); g.y += .37 * row; vec2 id = vec2( row, floor( g.y ) ), f = fract( g ), e = min( f, 1. - f ) * size; vec4 c = chance( id );
      vec2 at = ( f * size * ( step( .5, c.xy ) * 2. - 1. ) ) / 7. + c.zw; vec2 h = dFdx( vMapUv ) / 7., k = dFdy( vMapUv ) / 7.; vec3 stone = textureGrad( map, at, h, k ).rgb, smoother = textureGrad( map, at, h * 3., k * 3. ).rgb;
      vec2 one = max( fwidth( vMapUv ), 1e-4 ); float edge = min( e.x, e.y ), w = one.x + one.y, over = e.x < e.y ? one.x : one.y, gap = ( 1. - smoothstep( .008, .008 + over, edge ) ) * min( 1., .018 / over ), near = clamp( .012 / w, 0., 1. ), fine = 0.; // over: a pixel, measured across the joint
      ${phone ? '' : 'fine = textureGrad( map, at * 6.3 + c.yz, h * 12., k * 12. ).g / textureLod( map, at, 9. ).g - 1.;'}
      tall = ( dot( smoother, vec3( .33 ) ) * ${phone ? '.004' : '.012'} + fine * .0011 ) * near - .007 * exp( - edge * edge * 3000. ) * smoothstep( .009, .003, over ); diffuseColor.rgb *= stone * ( 1. + .45 * fine * near ) * ( .82 + .36 * c.w ) * ( 1. - .85 * gap );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp( roughness + ( diffuseColor.g - .12 ) * 1.4, .3, .9 );')
      .replace('#include <normal_fragment_maps>', 'normal = bumped( normal, tall, - vViewPosition );')
      .replace('#include <aomap_fragment>', 'reflectedLight.directSpecular *= .3;'); // honed, not polished: the pool of the lamp keeps the colour of the lamp
  };
  return m;
}

// where one may walk: inside the case, or on the landscape
export function keep(land) {
  const M = .7, into = (x, z) => { x = Math.min(R - M, Math.max(L + M, x)); z = Math.min(F - M, Math.max(B + M, z)); const o = Math.max(0, x + z - EDGE) / 2; return [x - o, z - o]; };
  return (x, z) => { const a = into(x, z), b = land().inside(x, z), d = p => Math.hypot(p[0] - x, p[1] - z); return d(a) <= d(b) ? a : b; };
}
