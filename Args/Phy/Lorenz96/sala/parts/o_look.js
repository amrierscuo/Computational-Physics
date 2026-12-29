// What the things of the other side look like. The window is the only light: what it does not reach falls into shade. No lamps, no shadow maps, nothing of the hall.
import * as THREE from 'three';
import { pixel } from '../js/threads.js';
import { BOARD, DISC, stand } from './o_places.js';
import { BEVEL, DIAL, RING, SUN, WHEEL, f, glsl, light, v3 } from './o_light.js';

export const ROOM = { wide: 8.6, back: 5.5, slab: 2.15 }; // half its width (the vault is round about the middle of the dial), where the wall behind the ring stands, a slab of the floor
const BRASS = 'vec3(.86, .56, .21)', STEEL = 'vec3(.50, .51, .53)', { r, spring } = WHEEL;
const plateN = ({ turn }) => v3(stand([0, 0, 0], turn).n);
const down = y => DIAL.glass - y * SUN[2] / SUN[1]; // where on the floor the sun falls that enters at height y

const common = `${glsl}
uniform sampler2D uStone, uNames;
#define STONE(at, l) textureLod(uStone, at, l + log2(float(textureSize(uStone, 0).x) / 768.)) // its small copies are counted from the whole picture, also when it has half its size
uniform vec2 uCoil, uFog; varying vec3 vAt, vN; varying float vWho;
const vec3 HUB = ${v3([WHEEL.x, WHEEL.y, WHEEL.z])}, DAY = vec3(2.45, 2.33, 2.15); // the left wheel is at -x; the sun, a little warm
const vec2 RING = vec2(0., ${f(RING.high)}), POOL = vec2(${f(down(DIAL.high - DIAL.r))}, ${f(Math.min(ROOM.back, down(DIAL.high + DIAL.r)))}); // the sun on the floor: from where to where it goes, along z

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
  // the round glass and the plates of the leaderboard: they let a little through
  far = dot(${v3(DISC.at)} - p, ${plateN(DISC)}) / dot(SUN, ${plateN(DISC)}); if (far > .05) c *= 1. - .72 * smoothstep(.03, -.03, length(p + SUN * far - ${v3(DISC.at)}) - ${f(DISC.r + .05)});
  far = dot(${v3(BOARD.at)} - p, ${plateN(BOARD)}) / dot(SUN, ${plateN(BOARD)}); if (far > .05) { vec3 h = p + SUN * far - ${v3(BOARD.at)}; c *= 1. - .72 * band(dot(h.xz, ${plateN(BOARD)}.zx * vec2(1., -1.)), ${f(BOARD.wide / 2)}, .03) * band(h.y - 2.5, 1.75, .03); }
  far = -p.z / SUN.z; s = .004 + far * SPREAD;
  return far > .12 ? c * smoothstep(-s, s, length(p.xy + SUN.xy * far - RING) - ${f(RING.out)}) : c;
}

// Light without a direction, on a face that looks to n: straight from the window; up from the long pool of sun on the floor (how much of the view it fills, as from a strip without end); and the little that white walls hand on
vec3 fill(vec3 p, vec3 n) {
  vec3 l = vec3(MIDDLE, GLASS) - p; float d = dot(l, l), sky = WIDE * WIDE / (WIDE * WIDE + d), wrap = .5 * sqrt(sky), h = max(p.y, .02); l /= sqrt(d);
  vec2 a = normalize(vec2(-WIDE - p.x, -h)), b = normalize(vec2(WIDE - p.x, -h)), c = POOL - p.z, e = max(vec2(0.), n.z > 0. ? c : -c.yx); c /= sqrt(c * c + h * h + 16.); e = h / sqrt(h * h + e * e);
  float up = .25 * max(0., n.x * (b.y - a.y) - n.y * (b.x - a.x)) * (c.y - c.x) + .25 * abs(n.z) * (b.x - a.x) * (e.x - e.y);
  return vec3(.026, .030, .037) * (1. + 1.5 * sky) + vec3(.34, .305, .25) * up + vec3(1.22, 1.33, 1.46) * sky * max(0., -l.z) * max(0., (dot(n, l) + wrap) / (1. + wrap));
}

// the opal glass: cast panes set in lead, no two alike, the fog passing behind them, brighter where the sun stands for who looks. q: metres from the middle of the dial
float leads(vec2 q, out float who) { // distance from the nearest lead, and whose pane it is
  float r = length(q), turn = atan(-q.x, q.y) / 6.283185, many = r < 1.5 ? 5. : r < 2.86 ? 10. : 15., x = turn * many + step(4.16, r) * .5; who = floor(x) + many * 7. + 40. * step(4.16, r);
  return r > 5.67 ? 1. : min(abs(fract(x + .5) - .5) * 6.283185 * r / many, min(abs(r - 1.5), abs(r - 2.86)));
}
vec3 opal(vec2 q, vec3 ray) {
  float who, lead = leads(q, who), lot = fract(sin(who * 12.9898) * 43758.5453), c = max(dot(ray, SUN), 0.); vec2 way = vec2(cos(who * 2.4), sin(who * 2.4));
  float fog = STONE(q * .021 + uFog, 5.).r - .5, wisps = STONE(vec2(dot(q, way) * .42, dot(q, vec2(-way.y, way.x)) * .07) + lot * 7., 2.5).r - .5;
  vec3 milk = mix(vec3(.50, .605, .72), vec3(.70, .635, .52), fract(lot * 7.)) * (.80 + .36 * lot);
  return milk * (1. + 1.5 * fog + .6 * wisps) * (.88 + .040 * q.y) + vec3(1., .87, .66) * (.42 * pow(c, 7.) + .4 * pow(c, 60.));
}
// the window as things mirror it, out of focus by s: its iron is dark, its hands are coloured
vec3 mirrored(vec2 q, vec3 ray, float s) {
  vec3 c = opal(q, ray) * (1. - iron(q, s)); for (int k = 0; k < 5; k++) c *= hand(k, q, s); return c;
}

// what a metal at p sees towards r: walls that get darker away from the window, the floor with its pool of sun, the window, and the black hole of the hall
vec3 around(vec3 p, vec3 r) {
  vec3 c = mix(vec3(.10, .108, .12), vec3(.022, .024, .029), smoothstep(-.7, .5, r.z)) * (1. + .5 * r.y);
  if (r.y < 0.) {
    vec3 g = p - r * p.y / r.y; float edge = length(g.xy + SUN.xy * (GLASS - g.z) / SUN.z - MIDDLE) - WIDE;
    c = mix(c, mix(vec3(.03), vec3(.36, .33, .28), smoothstep(.8, -.8, edge)), smoothstep(0., -.1, r.y));
  }
  bool ahead = r.z < 0.; float t = ((ahead ? GLASS : 0.) - p.z) / r.z; vec2 q = p.xy + r.xy * t;
  if (ahead) return mix(c, mirrored(q - MIDDLE, r, .05 + .012 * t), smoothstep(.5, -.5, length(q - MIDDLE) - WIDE));
  return t > .3 ? c * mix(.1, 1., smoothstep(-.3, .3, length(q - RING) - ${f(RING.hole)})) : c;
}

// metal worked on a lathe: the scratches run round, and what it mirrors spreads across them. at: metres across the scratches
vec3 metal(vec3 f0, vec3 n, vec3 ray, vec2 across, float at) {
  vec3 c = vec3(0.); float line = STONE(vec2(at * 1.9, .37), 0.).r - STONE(vec2(at * 1.9, .37), 5.).r; f0 *= 1. + .8 * line;
  for (int i = -2; i < 3; i++) {
    vec3 m = normalize(n + vec3(across, 0.) * (.04 * line + .035 * float(i) * abs(float(i))));
    c += (f0 + (1. - f0) * pow(1. - max(dot(-ray, m), 0.), 5.)) * around(vAt, reflect(ray, m)) * (i == 0 ? .3 : abs(i) == 1 ? .22 : .13);
  }
  return c + f0 * window(vAt) * (.2 * max(dot(n, SUN), 0.) + 3. * pow(max(dot(reflect(ray, n), SUN), 0.), 50.));
}
`;

// lime plaster, laid by hand: a fine grain, and the strokes of the trowel, that only a light from the side shows. In front of the wall where the sun falls straight the eye closes a little
const plaster = `
  bool side = abs(n.z) < .5; float sun = dot(n, SUN);
  vec2 g = side ? vec2(vAt.z, vAt.y > MIDDLE.y ? MIDDLE.y + ${f(ROOM.wide)} * atan(vAt.y - MIDDLE.y, abs(vAt.x)) : vAt.y) : vAt.xy; // the wall unrolled, metres
  #define STROKE(e) STONE(mat2(.8, .6, -.6, .8) * (g + e) / 7.3, 3.4).r
  vec2 b = STROKE(vec2(0.)) - vec2(STROKE(vec2(.1, 0.)), STROKE(vec2(0., .1)));
  float grain = texture2D(uStone, g / 1.7).r - texture2D(uStone, g / 1.7, 3.).r;
  vec3 m = n + .45 * (side ? vec3(-n.y * b.y, n.x * b.y, b.x) : vec3(b, 0.)); float rise = (vAt.y - MIDDLE.y) / .1; if (n.z < .5 && abs(rise) < 1.) m.y += 1.2 * sin(rise * 3.14159); // a thin moulding where the vault begins
  m = normalize(m);
  vec3 lime = vec3(.86, .855, .835) * (1. + .5 * grain) * (1. - .3 * exp(-vAt.y / .3));
  c = lime * fill(vAt, m);
  if (vAt.z < ${f(DIAL.wall)} - .001) c = lime * vec3(.88, .96, 1.05) * (.10 + .55 * smoothstep(${f(DIAL.wall)}, GLASS, vAt.z)); // the depth of the opening, bright near the glass
  if (sun > 0.) c += lime * DAY * sun * window(vAt) * (n.z < -.5 ? .42 * clear(vAt) : 1.);`;

const floor = `
  vec2 g = vAt.xz / ${f(ROOM.slab)}, id = floor(g), at = g - id, e = min(at, 1. - at) * ${f(ROOM.slab)}, dx = dFdx(vAt.xz), dy = dFdy(vAt.xz);
  vec4 h = fract(sin(vec4(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9)), dot(id, vec2(17.7, 91.3)))) * 43758.5453); // no slab like its neighbour
  float s = textureGrad(uStone, at * (step(.5, h.xy) * 2. - 1.) + h.zw, dx / 3., dy / 3.).r - .5;
  float w = max(length(dx) + length(dy), 3e-4), gap = (1. - smoothstep(.005, .005 + w, min(e.x, e.y))) * min(1., .014 / w);
  float corner = 1. - .4 * exp(-(${f(ROOM.wide)} - abs(vAt.x)) / .5) - .4 * exp(-(vAt.z - ${f(DIAL.wall)}) / .5);
  vec3 stone = vec3(.40, .378, .34) * (1. + .7 * s) * (.93 + .14 * h.w) * (1. - .55 * gap) * corner;
  vec2 foot = vec2(abs(vAt.x) - HUB.x, vAt.z - HUB.z + .3);                                                  // less light at the foot of the posts and of the ring
  float hid = 1. - .5 * exp(-dot(foot, foot) * 7.) - .4 * exp(-abs(vAt.z) / .12) * smoothstep(1.1, .7, abs(vAt.x));
  c = stone * (fill(vAt, n) * hid + DAY * SUN.y * window(vAt) * clear(vAt));
  // waxed, not wet: the window comes back as a long pale glow
  vec3 r = reflect(ray, n), back = vec3(.03, .033, .04); float t = (GLASS - vAt.z) / r.z;
  if (t > 0.) { vec2 q = vAt.xy + r.xy * t - MIDDLE; float b = .3 + .03 * t; back = mix(back, mirrored(q, r, b), smoothstep(b, -b, length(q) - WIDE)); }
  c = mix(c, back, (.04 + .56 * pow(1. - r.y, 5.)) * (1. - .8 * s) * (1. - gap));`;

// milk scatters light sideways: less of it near the iron and the leads, and a little of the colour of each hand around it
const milk = `
  vec2 q = vAt.xy - MIDDLE; float who, near = leads(q, who), w = .7 * length(fwidth(q)), lead = (1. - smoothstep(.011 - w, .011 + w, near)) * min(1., .016 / w);
  c = opal(q, ray) * (1. - .5 * iron(q, .2)) * (1. - .25 * iron(q, .05)) * (1. - .3 * exp(-near / .05)) * (1. - .85 * lead) * (1. - .35 * exp((length(q) - WIDE) / .4));
  for (int k = 0; k < 5; k++) c *= mix(vec3(1.), hand(k, q, .5), .5);`;

// painted black; the sides of the ironwork catch the light of the glass they stand on
const black = `
  float lit = .5 + 2.6 * step(abs(n.z), .5) * step(vAt.z, GLASS + .6);
  c = vec3(.022, .023, .025) * (lit + 2. * fill(vAt, n)) + around(vAt, reflect(ray, n)) * (.03 + .35 * pow(1. - max(dot(-ray, n), 0.), 4.));`;

// One looks through a hand, bent by its bevel, at the opal behind. The thicker, the deeper its colour; towards the light the bevel is bright, away from it dark. The name is cut into its face and blackened
const glass = `
  int k = int(vWho + .5); vec4 h = HAND[k]; vec3 tint = uGlass[k], into = refract(ray, n, 1. / 1.5), ahead = refract(into, vec3(0., 0., 1.), 1.5);
  if (ahead.z > -.1) ahead = into;
  const vec2 LIT = vec2(-.35, .94); vec2 w = vAt.xy - MIDDLE, q = w + ahead.xy / ahead.z * (GLASS - vAt.z), u = uHand[k], along = vec2(-u.y, u.x), at = vec2(dot(w, u), dot(w, along) - h.x);
  float d = -almond(at, h.y, h.z), cut = ${f(BEVEL)} * h.z, wave = texture2D(uStone, at * vec2(.9, .25) + float(k) * .3).r - .5;
  float thick = (1.05 + .55 * smoothstep(.6 * cut, 1.4 * cut, d) + 1.1 * wave) / max(.55, -into.z);
  #define NAME(e) texture2D(uNames, vec2(.5 - (at.y + e) / (2. * h.y), 1. - (float(k) + .5 - at.x / (2. * h.z)) / 5.)).r
  float name = NAME(0.) * step(cut, d), rim = NAME(.006) * step(cut, d);
  c = opal(q, ray) * (1. - iron(q, .012)) * 1.3 * pow(tint, vec3(thick)) * (1. + 1.3 * dot(n.xy, LIT)) * (.9 + .24 * dot(w - along * h.x, LIT) / h.y);
  c += sqrt(tint) * .22 * smoothstep(.016, 0., d);                                                            // what it gathers comes out at its edge
  c = mix(c * (1. - .88 * name), sqrt(tint) * .5, .35 * clamp(rim - name, 0., 1.));
  c = mix(c, around(vAt, reflect(ray, n)), .04 + .96 * pow(1. - max(dot(-ray, n), 0.), 5.));`;

// a balance wheel: brass outside and steel inside, as a real one, so that heat bends it and the clock keeps its time
const wheel = `
  vec2 w = vAt.xy - vec2(vWho < .5 ? -HUB.x : HUB.x, HUB.y), u = uWheel[int(vWho + .5)]; float r = length(w); bool round_ = r > ${f(r - .12)} || r < .2;
  c = metal(r > ${f(r - .062)} || r < .17 ? ${BRASS} : ${STEEL}, n, ray, round_ ? w / r : vec2(-u.y, u.x), round_ ? r : dot(w, vec2(-u.y, u.x)));`;
const ring = `c = metal(vec3(.80, .47, .14), n, ray, normalize(vAt.xy - RING), length(vAt.xy - RING)) * .82;`;
const blued = `
  vec3 r = reflect(ray, n); c = around(vAt, r) * mix(vec3(.022, .05, .26), vec3(.55, .62, .8), pow(1. - max(dot(-ray, n), 0.), 5.));
  c += vec3(.35, .45, .9) * window(vAt) * pow(max(dot(r, SUN), 0.), 12.);`;

const turning = 'p.xy = rot(uHand[j], p.xy); n.xy = rot(uHand[j], n.xy); p += vec3(MIDDLE, GLASS);';
const swinging = 'p.xy = rot(uWheel[j], p.xy); n.xy = rot(uWheel[j], n.xy); p += vec3(j == 0 ? -HUB.x : HUB.x, HUB.yz);';
// the spring, from the staff (p.x = 0) to the stud on the post (1): when the wheel turns, its turns share the angle among them
const winding = coils => `
  float a = -1.570796 - (1. - p.x) * (${f(coils * 2 * Math.PI)} - (j == 0 ? uCoil.x : uCoil.y)), r = mix(.17, ${f(spring)}, p.x) + p.y * .012;
  vec2 u = vec2(cos(a), sin(a)); n = vec3(side.x * u, side.y); p = vec3((j == 0 ? -HUB.x : HUB.x) + r * u.x, HUB.y + r * u.y, HUB.z - .19 + p.z * .035);`;

// ---- the plates: opal glass, that takes the daylight on both sides and gives it back softly, or paper blackened with smoke, as in the old recorders, on which every line shines
const row = 'if (who < 3.5) { p.y += uRow[j].x; p += uRow[j].y * ' + plateN(BOARD) + '; }';
const lit = `
vec3 soft(vec3 p, vec3 n) { return (fill(p, n) + fill(p, -n)) * .62 + vec3(.17, .18, .19) + DAY * (abs(dot(n, SUN)) * .10) * smoothstep(1.2, -1.2, length(p.xy + SUN.xy * (GLASS - p.z) / SUN.z - MIDDLE) - WIDE); }
vec3 dusk(vec3 p, vec3 n) { return fill(p, n) * 1.5 + .16; }
`;
const plate = `
  if (vWho > 7.) { float s = STONE(vAt.zy * .8, 1.).r - .5, w = STONE(vAt.zy * vec2(.05, .3), 2.).r - .5; c = vec3(.020, .018, .016) * (1. + 1.1 * s + 1.4 * w) * dusk(vAt, n) * 2.; }
  else {
    float a = STONE(vAt.zy * .11 + vWho * .37, 3.).r - .5, edge = vWho > 3.5 && vWho < 4.5 ? smoothstep(0., .5, ${f(DISC.r)} - length(vAt - ${v3(DISC.at)})) : 1.;
    c = vec3(.90, .90, .87) * (1. + .22 * a) * soft(vAt, n) * mix(.72, 1., edge); vec3 r = reflect(ray, n); c = mix(c, around(vAt, r), .03 + .5 * pow(1. - abs(dot(ray, n)), 5.));
  }`;
const inked = `
  float a = 1.; if (vUv.x >= 0.) { a = texture2D(uSigns, vUv).r; float big = fwidth(vUv.x) * float(textureSize(uSigns, 0).x); a = mix(clamp((a - .5) / max(fwidth(a), .06) + .5, 0., 1.), min(1., a * 1.15), smoothstep(.5, 1.1, big)); }
  if (vWhen > uNow.x || a < .01) discard; alpha = a * vPale * (vWhen < 0. ? 1. : uNow.y);
  c = vTone * (vWho > 7. ? dusk(vAt, n) * 2.5 : max(vTone.r, max(vTone.g, vTone.b)) < .1 ? vec3(1.) : soft(vAt, n) * 1.35);`;
const inking = `n = vec3(0., 0., 1.); vUv = uv; vTone = tone; vWhen = when; ${row}
  float wide = length(across), least = length(p - uEye) * uPixel * .62; vPale = wide > 0. ? min(1., wide / least + .25) : 1.; if (wide > 0.) p += across * max(1., least / wide);`;
const threaded = `vTone = tone;
#ifdef USE_INSTANCING
  p = (instanceMatrix * vec4(p, 1.)).xyz; n = mat3(instanceMatrix) * n / vec3(1.);
#else
  p += n * max(thick, length(p - uEye) * uPixel * .55);
#endif`;
const thread = `c = vTone * (fill(vAt, n) * 1.3 + .42) + around(vAt, reflect(ray, n)) * (.03 + .3 * pow(1. - max(dot(-ray, n), 0.), 5.));`;
const fitting = `c = metal(${BRASS}, n, ray, normalize(n.xy + vec2(1e-3)), dot(vAt, vec3(.7, 1., .7)));`;

const MORE = 'uniform vec2 uRow[4], uNow; uniform float uPixel; uniform sampler2D uSigns; uniform mat4 uPen; varying vec3 vTone; varying vec2 vUv; varying float vWhen, vPale;', VERTEX = 'attribute vec3 tone, across; attribute float when, thick;';

export function looks(coils) {
  const uniforms = { ...light, uStone: { value: null }, uNames: { value: null }, uCoil: { value: new THREE.Vector2() }, uFog: { value: new THREE.Vector2() }, uSigns: { value: null }, uNow: { value: new THREE.Vector2(99, 1) }, uRow: { value: BOARD.rows.map(y => new THREE.Vector2(y, 0)) }, uPixel: pixel, uPen: { value: new THREE.Matrix4() } };
  const look = (fragment, vertex = '', more = '', of = {}) => new THREE.ShaderMaterial({
    uniforms, toneMapped: false, ...of,
    vertexShader: `${common} ${more} ${more && VERTEX} attribute float who; attribute vec2 side;
void main() {
  vec3 p = position, n = normal; int j = int(who + .5); vWho = who; ${vertex}
  vAt = p; vN = n; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`,
    fragmentShader: `${common} ${more} ${more && lit}
void main() {
  float alpha = 1.; vec3 n = normalize(vN), ray = vAt - uEye, c; float far = length(ray); ray /= far; { ${fragment} }
  // the glare of the window, in the eye: it lies over what stands before the glass, and fades around it
  float t = (GLASS - uEye.z) / ray.z; if (t > 0.) { float e = max(length(uEye.xy + ray.xy * t - MIDDLE) - WIDE, 0.) / t; c += vec3(.90, .96, 1.) * (.03 * exp(-e / .03) + .035 * exp(-e / .15)); }
  c = mix(c, 1. - .3 * exp((.7 - c) / .3), step(.7, c));                    // as on film, the brightest things keep their colour
  gl_FragColor = vec4(c, alpha);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
}` });
  return { uniforms, plaster: look(plaster), floor: look(floor), milk: look(milk), black: look(black), arms: look(black, turning), glass: look(glass, turning), wheels: look(wheel, swinging), ring: look(ring), springs: look(blued, winding(coils)),
    plates: look(plate, row, MORE), wires: look(thread, threaded, MORE), brass: look(fitting), pen: look(fitting, 'p = (uPen * vec4(p, 1.)).xyz; n = mat3(uPen) * n;', MORE),
    ink: look(inked, inking, MORE, { transparent: true, depthWrite: false, side: THREE.DoubleSide }) };
}
