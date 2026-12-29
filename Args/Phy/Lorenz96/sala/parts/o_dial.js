// The clock's own dial, made to be read from outside and seen here from behind: iron ribs, rings, days, figures and words, and the hands.
// One list of pieces gives both the iron one sees and the picture that throws its shadow (uIron in o_light.js).
import * as THREE from 'three';
import { each } from '../js/level.js';
import { joined } from './matter.js';
import { LETTERS } from './o_letters.js';
import { BEVEL, DIAL, HANDS, SPAN } from './o_light.js';
import { DAYS, UNITS } from '../js/data.js';

const TURN = 2 * Math.PI;
const marks = n => [...Array(n)].map((_, i) => i / n * TURN);                     // angles run clockwise from the top, as read from outside
const RINGS = [[6.18, DIAL.r, .24], [6.04, 6.08, .07], [5.67, 5.71, .07], [4.14, 4.19, .07], [0, .16, .56]]; // from, to, how thick
const BARS = [                                                                    // angle, from, to, half its width
  ...marks(UNITS * DAYS).map((a, i) => [a, 5.71, 6.04, i % DAYS ? .014 : .042]),
  ...marks(UNITS).map(a => [a + TURN / 2 / UNITS, 4.19, 5.67, .015]),
  ...marks(5).map(a => [a, .16, 4.14, .015]),
];
const WORDS = [                                                                   // text, its middle, its height
  ...marks(UNITS).map((a, i) => [String(DAYS * (i || UNITS)), 4.93 * Math.sin(a), 4.93 * Math.cos(a), .62]),
  ['DEMOL', 0, -2.58, .56], ['DAYS', 0, -3.48, .28],
];

// a word as outlines in metres: for each letter first the outer one, then its holes
function outlines(text, x, y, tall) {
  const k = tall / 1000, { Vector2, ShapeUtils } = THREE; let left = x - [...text].reduce((sum, c) => sum + LETTERS[c][0], 0) * k / 2;
  return [...text].map(c => {
    const [advance, ...loops] = LETTERS[c], at = left; left += advance * k;
    const points = loops.map(l => l.flatMap((v, i) => i % 2 ? [] : [new Vector2(at + v * k, y + (l[i + 1] - 500) * k)]));
    return points.sort((a, b) => Math.abs(ShapeUtils.area(b)) - Math.abs(ShapeUtils.area(a)));
  });
}

// the ironwork as a picture, white where it is iron
export function ironPicture(size) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'); canvas.width = canvas.height = size;
  g.fillRect(0, 0, size, size); g.translate(size / 2, size / 2); g.scale(size / SPAN, -size / SPAN); g.fillStyle = g.strokeStyle = '#fff';
  for (const [from, to] of RINGS) { g.lineWidth = to - from; g.beginPath(); g.arc(0, 0, (from + to) / 2, 0, TURN); g.stroke(); }
  for (const [a, from, to, half] of BARS) { g.save(); g.rotate(-a); g.fillRect(-half, from, 2 * half, to - from); g.restore(); }
  for (const word of WORDS) for (const letter of outlines(...word)) {
    g.beginPath(); for (const loop of letter) { loop.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); } g.fill('evenodd');
  }
  return Object.assign(new THREE.CanvasTexture(canvas), { format: THREE.RedFormat });
}

// ... and as iron, its back to us
const thick = (shape, depth, curveSegments = 12) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments });
const cut = ([outer, ...holes]) => { const s = new THREE.Shape(outer); s.holes = holes.map(h => new THREE.Path(h)); return s; };
const fromBehind = g => g.rotateY(Math.PI).translate(0, DIAL.high, DIAL.glass);
export async function frame(breath) {
  // a flat hoop of iron, a side of it at a time: two faces, two walls
  const ring = ([from, to, depth]) => {
    if (!from) return thick(new THREE.Shape().absarc(0, 0, to, 0, TURN), depth, 32).translate(0, 0, -depth);
    const n = 240, points = [], at = (r, i, z) => [r * Math.cos(i / n * TURN), r * Math.sin(i / n * TURN), z], quad = (a, b, c, d) => points.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0, j = 1; i < n; i++, j++) for (const [r, z, s, w] of [[from, 0, to, 0], [to, -depth, from, -depth], [to, 0, to, -depth], [from, -depth, from, 0]]) quad(at(r, i, z), at(s, i, w), at(s, j, w), at(r, j, z));
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(points.length / 3 * 2, 2)); g.computeVertexNormals(); return g;
  };
  const bar = ([a, from, to, half]) => new THREE.BoxGeometry(2 * half, to - from, .07).translate(0, (from + to) / 2, -.035).rotateZ(-a).toNonIndexed();
  const all = joined(...await each(RINGS, ring, breath), ...await each(BARS, bar, breath)); await breath?.(); return fromBehind(all);
}
export const figures = async breath => fromBehind(joined(...await each(WORDS.flatMap(w => outlines(...w)), letter => thick(cut(letter), .06).translate(0, 0, -.06), breath)));

// geometries joined into one, and every point knows whose it is: [[geometry, whose], ...]
export function together(list) {
  const g = joined(...list.map(([shape]) => shape)), who = new Float32Array(g.attributes.position.count); let i = 0;
  for (const [shape, k] of list) { const n = (shape.index || shape.attributes.position).count; who.fill(k, i, i + n); i += n; }
  return g.setAttribute('who', new THREE.BufferAttribute(who, 1));
}

// The outline of a pane of glass, drawn in by some metres: an almond made of two arcs. x across the hand, y along it
function almond(h, inset, n = 26) {
  const a = (h.to - h.from) / 2, b = h.half, d = (a * a - b * b) / (2 * b), r = d + b - inset, tip = Math.acos(d / r), mid = (h.from + h.to) / 2;
  const right = [...Array(n + 1)].map((_, i) => { const u = tip * (2 * i / n - 1); return new THREE.Vector2(r * Math.cos(u) - d, mid + r * Math.sin(u)); });
  return [...right, ...right.slice(1, -1).reverse().map(v => new THREE.Vector2(-v.x, v.y))];
}
// a thick plate with a wide bevel towards the room
export async function panes(breath) {
  return together(await each([...HANDS.entries()], ([k, h]) => {
    const loops = [[0, -.03], [0, .02], [BEVEL * h.half, .055]].map(([inset, z]) => almond(h, inset).map(v => [v.x, v.y, z])), points = [], n = loops[0].length, face = loops[2];
    const quad = (a, b, c, d) => points.push(...a, ...b, ...c, ...a, ...c, ...d), next = i => (i + 1) % n;
    for (const r of [0, 1]) for (let i = 0; i < n; i++) quad(loops[r][i], loops[r][next(i)], loops[r + 1][next(i)], loops[r + 1][i]);
    for (let i = 0; i < n / 2; i++) quad(face[i], face[i + 1], face[(n - i - 1) % n], face[(n - i) % n]);
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2));
    g.computeVertexNormals(); return [g.translate(0, 0, h.off), k];
  }, breath));
}
// The names of the runs, as they were written in June, each along its own pane, from the point to the hub: one row for each hand, as long and as broad as the pane
const NAMES = { physical: 'PHYSICAL', cnn_tendency: 'CNN tendency', cnn_next: 'CNN next', mlp_tendency: 'MLP tendency', mlp_next: 'MLP next' };
export async function names(wide, breath) {
  await document.fonts.load('100px Routed').catch(() => { }); const canvas = document.createElement('canvas'), g = canvas.getContext('2d'), row = wide / 8; canvas.width = wide; canvas.height = row * HANDS.length; g.fillRect(0, 0, wide, canvas.height);
  for (const [k, h] of HANDS.entries()) {
    await breath?.(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = '100px Routed, sans-serif'; const name = NAMES[h.run], long = h.to - h.from, w = g.measureText(name).width, size = Math.min(.6 * long / w, .5 * h.half / 72); // metres for a pixel of the letters. They run a little off the middle, where the arms of the longer hands pass
    g.setTransform(size * wide / long, 0, 0, size * row / 2 / h.half, wide / 2, row * (k + .37)); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(name, 0, 36);
  }
  return Object.assign(new THREE.CanvasTexture(canvas), { format: THREE.RedFormat, anisotropy: 8 });
}
// the iron of each hand: its arm, a thin frame round the glass, a point
export async function arms(breath) {
  const poly = (...points) => cut([points.map(p => new THREE.Vector2(...p))]);
  return together((await each([...HANDS.entries()], ([k, h]) => [
    thick(poly([-.04, -.42], [.04, -.42], [.016, h.from], [-.016, h.from]), .035),
    thick(cut([almond(h, -.014), almond(h, 0)]), .08).translate(0, 0, -.035),
    thick(poly([-.018, h.to], [.018, h.to], [0, h.to + .15]), .03),
  ].map(g => [g.translate(0, 0, h.off), k]), breath)).flat());
}
