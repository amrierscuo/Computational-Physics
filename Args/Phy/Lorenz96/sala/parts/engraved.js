// Letters cut into the brass and filled with white wax: light on dark, so that they can be read in the shade of the teeth. All of them are written once in one picture; every line lies on an arc of a wheel.
import * as THREE from 'three';
import { joined } from './matter.js';

const SIZE = 64, ROW = 88, WIDE = 2048;

// the hand of the formulas. A font used for the first time takes long: they are met in the dark, before anybody walks
export const SLANTED = "'Cambria Math', Cambria, 'STIX Two Text', 'Noto Serif', Georgia, serif";
export async function meet(breath) { const g = document.createElement('canvas').getContext('2d'); for (const c of ['italic λ', ' =']) { g.font = `${c.slice(0, -1)}40px ${SLANTED}`; g.measureText(c.at(-1)); await breath(); } }

// lines: [{ text, size, x, z, r, angle }] in metres, y the height of the plate. Read from inside the circle, clockwise, the middle of the line at `angle`.
export async function engraved(lines, y) {
  const font = `${SIZE}px Routed, sans-serif`; await document.fonts.load(font).catch(() => { }); const c = document.createElement('canvas'), g = c.getContext('2d'), texts = [...new Set(lines.map(l => l.text))], at = new Map(); g.font = font;
  let x = 0, row = 0; for (const t of texts) { const w = g.measureText(t).width; if (x + w + 16 > WIDE) { x = 0; row++; } at.set(t, { x: x + 8, row, w }); x += w + 32; }
  c.width = WIDE; c.height = ROW * (row + 1); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.font = font; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; for (const [t, p] of at) g.fillText(t, p.x, p.row * ROW + SIZE);
  const picture = Object.assign(new THREE.CanvasTexture(c), { format: THREE.RedFormat, anisotropy: 8 }), strips = lines.map(({ text, size, x, z, r, angle }) => {
    const { x: x0, row, w } = at.get(text), k = size / SIZE, n = Math.ceil(w / 40), p = [], uv = [], up = [], v = d => 1 - (row * ROW + d) / c.height;
    for (let i = 0; i < n; i++) for (const [j, top] of [[i, 0], [i + 1, 0], [i + 1, 1], [i, 0], [i + 1, 1], [i, 1]]) { const a = angle + (j / n - .5) * w * k / r, R = r + (top ? SIZE : SIZE - ROW) * k; p.push(x + R * Math.sin(a), y, z - R * Math.cos(a)); uv.push((x0 + j / n * w) / WIDE, v(top ? 0 : ROW)); up.push(0, 1, 0); }
    const g = new THREE.BufferGeometry(); for (const [k, d, s] of [['position', p, 3], ['normal', up, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); return g;
  });
  const wax = new THREE.MeshStandardMaterial({ color: 0xcdbb94, emissive: 0x2c2415, alphaMap: picture, transparent: true, depthWrite: false, roughness: .8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  wax.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).r;'); }; // the picture has one channel only
  return new THREE.Mesh(joined(...strips), wax);
}
