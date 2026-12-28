// What the things of the other side look like. One light for all of them (o_light.js); no lamps, no shadow maps, nothing of the hall.
import * as THREE from 'three';
import { DIAL, RING, WHEEL, f, glsl, light, v3 } from './o_light.js';

export const ROOM = { wide: 11, back: 9, slab: 2.75 }; // half its width (the vault is round about the middle of the dial), where the wall behind the ring stands, a slab of the floor
const BRASS = 'vec3(.92, .64, .27)', STEEL = 'vec3(.52, .53, .55)', { r, spring } = WHEEL;

const common = `${glsl}
uniform sampler2D uStone; uniform vec2 uCoil, uFog; varying vec3 vAt, vN; varying float vWho;
const vec3 HUB = ${v3([WHEEL.x, WHEEL.y, WHEEL.z])}, DAY = vec3(2.45, 2.33, 2.15); // the left wheel is at -x; the sun, a little warm
const vec2 RING = vec2(0., ${f(RING.high)});

vec2 rot(vec2 u, vec2 p) { return vec2(p.x * u.x - p.y * u.y, p.x * u.y + p.y * u.x); }

// what stands in the way of the sun: the two wheels as they turn, and the ring. The light that enters the ring does not come out behind it: it falls on the slate of the hall
float clear(vec3 p) {
  float c = 1., far = (HUB.z - p.z) / SUN.z, s = .004 + far * SPREAD;
  if (far > 0.) for (int j = 0; j < 2; j++) {
    vec2 w = p.xy + SUN.xy * far - vec2(j == 0 ? -HUB.x : HUB.x, HUB.y), u = uWheel[j]; float r = length(w);
    if (abs(w.x) > 1.7 || w.y > 1.7) continue;
    c *= 1. - band(r - ${f(r - .07)}, .07, s);                                             // rim
    c *= 1. - band(dot(w, vec2(-u.y, u.x)), .055, s) * smoothstep(s, -s, r - 1.4);         // bar
    c *= (1. - .22 * smoothstep(s, -s, abs(r - .52) - .35)) * smoothstep(-s, s, r - .16);  // spring, hub
    c *= 1. - band(w.x, .045, s) * smoothstep(s, -s, w.y);                                 // post
  }
  far = -p.z / SUN.z; s = .004 + far * SPREAD;
  return far > .12 ? c * smoothstep(-s, s, length(p.xy + SUN.xy * far - RING) - ${f(RING.out)}) : c;
}

// light without a direction: from the whole window, from white wall to white wall, and up from the bright floor
vec3 fill(vec3 p, vec3 n) {
  vec3 l = vec3(MIDDLE, GLASS) - p; float d = dot(l, l), sky = WIDE * WIDE / (WIDE * WIDE + d), wrap = .5 * sqrt(sky); l /= sqrt(d);
  return vec3(.29, .305, .325) * (1. - .28 * n.y)
    + vec3(.17, .162, .15) * exp(-p.y / 3.4) * (1. - max(n.y, 0.))
    + vec3(3., 2.955, 2.88) * sky * max(0., -l.z) * max(0., (dot(n, l) + wrap) / (1. + wrap));
}

// the opal glass: cast panes, no two alike, the fog passing behind them, brighter where the sun stands for who looks
vec3 opal(vec2 q, vec3 ray) {
  bool outer = length(q) > 4.16; float many = outer ? 15. : 5., pane = floor(atan(-q.x, q.y) / 6.283185 * many + (outer ? .5 : 0.)) + many * 7.;
  float tone = fract(sin(pane * 12.9898) * 43758.5453) - .5, c = max(dot(ray, SUN), 0.);
  float fog = textureLod(uStone, q * .021 + uFog, 5.).r - .5, milk = texture2D(uStone, q * vec2(.16, .07) + tone * 9.).r - .5;
  return vec3(.67, .705, .745) * (1. + vec3(.16, .13, .06) * tone + 1.6 * fog + .2 * milk) * (.96 + .034 * q.y)
    + vec3(1., .92, .80) * (.34 * pow(c, 7.) + .36 * pow(c, 60.));
}

// what a metal at p sees towards r: the walls, the floor with its pool of light, the window, and the dark hole of the hall
vec3 around(vec3 p, vec3 r) {
  vec3 c = mix(vec3(.24, .25, .265), vec3(.40, .41, .425), smoothstep(0., .8, r.y));
  if (r.y < 0.) {
    vec3 g = p - r * p.y / r.y; float edge = length(g.xy + SUN.xy * (GLASS - g.z) / SUN.z - MIDDLE) - WIDE;
    c = mix(c, mix(vec3(.24), vec3(.92, .90, .87), smoothstep(1., -1., edge)), smoothstep(0., -.1, r.y));
  }
  bool ahead = r.z < 0.; float t = ((ahead ? GLASS : 0.) - p.z) / r.z; vec2 q = p.xy + r.xy * t;
  if (ahead) return mix(c, opal(q - MIDDLE, r), smoothstep(.5, -.5, length(q - MIDDLE) - WIDE));
  return t > .3 ? c * mix(.15, 1., smoothstep(-.3, .3, length(q - RING) - ${f(RING.hole)})) : c;
}

// metal worked on a lathe: the scratches run round, and what it mirrors spreads across them
vec3 metal(vec3 f0, vec3 n, vec3 ray, vec2 across) {
  vec3 c = vec3(0.);
  for (int i = -2; i < 3; i++) {
    vec3 m = normalize(n + vec3(across, 0.) * .17 * float(i));
    c += (f0 + (1. - f0) * pow(1. - max(dot(-ray, m), 0.), 5.)) * around(vAt, reflect(ray, m)) / 5.;
  }
  return c + f0 * window(vAt) * (.9 * max(dot(n, SUN), 0.) + 2. * pow(max(dot(reflect(ray, n), SUN), 0.), 30.));
}
`;

const plaster = `
  bool side = abs(n.z) < .5; float s, edge = length(vAt.xy - MIDDLE) - WIDE, sun = dot(n, SUN);
  vec2 g = (side ? vec2(vAt.z, vAt.y > MIDDLE.y ? MIDDLE.y + ${f(ROOM.wide)} * atan(vAt.y - MIDDLE.y, abs(vAt.x)) : vAt.y) : vAt.xy) / 4.6; // the wall unrolled
  #define SOFT(e) textureLod(uStone, g * .6 + e, 3.5).r
  vec2 b = vec2(SOFT(vec2(.02, 0.)) - SOFT(-vec2(.02, 0.)), SOFT(vec2(0., .02)) - SOFT(-vec2(0., .02))); // laid by hand: never quite flat
  vec3 m = normalize(n + 1.1 * (side ? vec3(-n.y * b.y, n.x * b.y, b.x) : vec3(b, 0.)));
  vec3 lime = vec3(.87, .865, .855) * (.955 + .09 * texture2D(uStone, g).r) * (1. - .25 * exp(-vAt.y / .35));
  c = lime * fill(vAt, m);
  if (vAt.z < ${f(DIAL.wall)} - .001) c = lime * (.3 + .62 * smoothstep(${f(DIAL.wall)}, GLASS, vAt.z)); // the depth of the opening, bright near the glass
  else if (n.z > .5) c += .13 * exp(-max(edge, 0.) / .9);
  else if (n.z < -.5) c += lime * vec3(.40, .385, .355) * exp(-vAt.y / 3.4 - vAt.x * vAt.x / 60.);         // behind the ring: the sunny floor ends just before the wall
  if (sun > 0.) c += lime * DAY * sun * window(vAt);`;

const floor = `
  vec2 g = vAt.xz / ${f(ROOM.slab)}, id = floor(g), at = g - id, e = min(at, 1. - at) * ${f(ROOM.slab)}, dx = dFdx(vAt.xz), dy = dFdy(vAt.xz);
  vec4 h = fract(sin(vec4(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9)), dot(id, vec2(17.7, 91.3)))) * 43758.5453); // no slab like its neighbour
  float s = textureGrad(uStone, at * (step(.5, h.xy) * 2. - 1.) + h.zw, dx / 3., dy / 3.).r - .5;
  float w = max(length(dx) + length(dy), 3e-4), gap = (1. - smoothstep(.005, .005 + w, min(e.x, e.y))) * min(1., .014 / w);
  float corner = 1. - .3 * exp(-(${f(ROOM.wide)} - abs(vAt.x)) / .6) - .3 * exp(-(vAt.z - ${f(DIAL.wall)}) / .6);
  vec3 stone = vec3(.70, .69, .67) * (1. + .55 * s) * (.96 + .08 * h.w) * (1. - .5 * gap) * corner;
  vec2 foot = vec2(abs(vAt.x) - HUB.x, vAt.z - HUB.z + .3);                                                  // less light at the foot of the posts and of the ring
  float hid = 1. - .5 * exp(-dot(foot, foot) * 7.) - .4 * exp(-abs(vAt.z) / .12) * smoothstep(1.1, .7, abs(vAt.x));
  c = stone * (fill(vAt, n) * hid + vec3(.34, .335, .32) * smoothstep(-4., 9., vAt.z) + DAY * SUN.y * window(vAt) * clear(vAt)); // behind the ring the bright wall lights the floor
  // waxed, not wet: the window comes back as a long pale glow
  vec3 r = reflect(ray, n), back = vec3(.3); float t = (GLASS - vAt.z) / r.z;
  if (t > 0.) {
    vec2 q = vAt.xy + r.xy * t - MIDDLE; float b = .3 + .03 * t; vec3 seen = opal(q, r) * (1. - iron(q, b));
    for (int k = 0; k < 5; k++) seen *= hand(k, q, b);
    back = mix(back, seen, smoothstep(b, -b, length(q) - WIDE));
  }
  c = mix(c, back, (.03 + .42 * pow(1. - r.y, 6.)) * (1. - .8 * s) * (1. - gap));`;

// milk scatters light sideways: less of it near the iron, and a little of the colour of each hand around it
const milk = `
  vec2 q = vAt.xy - MIDDLE; c = opal(q, ray) * (1. - .5 * iron(q, .2)) * (1. - .22 * iron(q, .05));
  for (int k = 0; k < 5; k++) c *= mix(vec3(1.), hand(k, q, .5), .5);`;

// painted black; the sides of the ironwork catch the light of the glass they stand on
const black = `
  float lit = .6 + 2.4 * step(abs(n.z), .5) * step(vAt.z, GLASS + .6);
  c = vec3(.028, .029, .031) * (lit + 2. * fill(vAt, n)) + around(vAt, reflect(ray, n)) * (.03 + .35 * pow(1. - max(dot(-ray, n), 0.), 4.));`;

// one looks through a hand, bent by its bevel, at the opal behind. The thicker, the deeper its colour; towards the light the bevel is bright, away from it dark
const glass = `
  int k = int(vWho + .5); vec4 h = HAND[k]; vec3 tint = uGlass[k], into = refract(ray, n, 1. / 1.5), ahead = refract(into, vec3(0., 0., 1.), 1.5);
  if (ahead.z > -.1) ahead = into;
  const vec2 LIT = vec2(-.35, .94); vec2 w = vAt.xy - MIDDLE, q = w + ahead.xy / ahead.z * (GLASS - vAt.z), u = uHand[k], along = vec2(-u.y, u.x);
  float d = -almond(vec2(dot(w, u), dot(w, along) - h.x), h.y, h.z), wave = texture2D(uStone, w * .35 + float(k)).r - .5;
  float thick = (.62 + .62 * smoothstep(.06, .16, d) + .9 * wave) / max(.5, -into.z);
  c = opal(q, ray) * (1. - iron(q, .012)) * 1.25 * pow(tint, vec3(thick)) * (1. + 1.5 * dot(n.xy, LIT)) * (.9 + .24 * dot(w - along * h.x, LIT) / h.y);
  c += sqrt(tint) * (.55 * smoothstep(.022, 0., d) + .22 * smoothstep(.012, 0., abs(d - .085)));             // what it gathers comes out at its edges
  c = mix(c, around(vAt, reflect(ray, n)), .04 + .96 * pow(1. - max(dot(-ray, n), 0.), 5.));`;

// a balance wheel: brass outside and steel inside, as a real one, so that heat bends it and the clock keeps its time
const wheel = `
  vec2 w = vAt.xy - vec2(vWho < .5 ? -HUB.x : HUB.x, HUB.y), u = uWheel[int(vWho + .5)]; float r = length(w); bool round_ = r > ${f(r - .12)} || r < .2;
  c = metal(r > ${f(r - .062)} || r < .17 ? ${BRASS} : ${STEEL}, n, ray, round_ ? w / r : vec2(-u.y, u.x));`;
const ring = `c = metal(${BRASS}, n, ray, normalize(vAt.xy - RING));`;
const blued = `
  vec3 r = reflect(ray, n); c = around(vAt, r) * mix(vec3(.022, .05, .26), vec3(.55, .62, .8), pow(1. - max(dot(-ray, n), 0.), 5.));
  c += vec3(.35, .45, .9) * window(vAt) * pow(max(dot(r, SUN), 0.), 12.);`;

const turning = 'p.xy = rot(uHand[j], p.xy); n.xy = rot(uHand[j], n.xy); p += vec3(MIDDLE, GLASS);';
const swinging = 'p.xy = rot(uWheel[j], p.xy); n.xy = rot(uWheel[j], n.xy); p += vec3(j == 0 ? -HUB.x : HUB.x, HUB.yz);';
// the spring, from the staff (p.x = 0) to the stud on the post (1): when the wheel turns, its turns share the angle among them
const winding = coils => `
  float a = -1.570796 - (1. - p.x) * (${f(coils * 2 * Math.PI)} - (j == 0 ? uCoil.x : uCoil.y)), r = mix(.17, ${f(spring)}, p.x) + p.y * .012;
  vec2 u = vec2(cos(a), sin(a)); n = vec3(side.x * u, side.y); p = vec3((j == 0 ? -HUB.x : HUB.x) + r * u.x, HUB.y + r * u.y, HUB.z - .19 + p.z * .035);`;

export function looks(coils) {
  const uniforms = { ...light, uStone: { value: null }, uCoil: { value: new THREE.Vector2() }, uFog: { value: new THREE.Vector2() } };
  const look = (fragment, vertex = '') => new THREE.ShaderMaterial({
    uniforms, toneMapped: false,
    vertexShader: `${common} attribute float who; attribute vec2 side;
void main() {
  vec3 p = position, n = normal; int j = int(who + .5); vWho = who; ${vertex}
  vAt = p; vN = n; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`,
    fragmentShader: `${common}
void main() {
  vec3 n = normalize(vN), ray = vAt - uEye, c; float far = length(ray); ray /= far; ${fragment}
  c = mix(c, vec3(.62, .65, .68), 1. - exp(-far * .0022));                  // a little fog came in
  c = mix(c, 1. - .3 * exp((.7 - c) / .3), step(.7, c));                    // as on film, the brightest things keep their colour
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
}` });
  return { uniforms, plaster: look(plaster), floor: look(floor), milk: look(milk), black: look(black), arms: look(black, turning), glass: look(glass, turning), wheels: look(wheel, swinging), ring: look(ring), springs: look(blued, winding(coils)) };
}
