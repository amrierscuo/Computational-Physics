// Ink: lines, letters and figures on the plates of the white room. They are shapes, not pictures of a page: sharp from near, and a figure that changes costs a few numbers.
import * as THREE from 'three';

// ---- the letters: every sign once, in one picture. Words in the hand of the dial, formulas in slanted ones, as in books; those begin with the sign ~
const PLAIN = ' 0123456789.,:-=()ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzàèéìòù\'', BOOK = ['δ', 'λ', 'e', 't', '‖', '≈', '(', ')', '=', '0'], TALL = .72; // TALL: a capital, in parts of the size of the letter
const FACE = "Routed, 'DIN Alternate', Bahnschrift, sans-serif", SLANTED = "'Cambria Math', Cambria, 'STIX Two Text', 'Noto Serif', Georgia, serif";
export async function letters(wide, rest) { // rest: the first time a sign is drawn takes long, so only a few for each picture of the hall
  await document.fonts.load('40px Routed').catch(() => { });
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'), size = wide / 16, row = size * 1.55, signs = {}; let x = 4, y = 0, n = 0, font = ''; canvas.width = wide; canvas.height = wide / 2;
  const one = (u, v) => { g.beginPath(); g.moveTo(u + size * .05, v - size * .53); g.lineTo(u + size * .24, v - size * (TALL - .045)); g.lineTo(u + size * .24, v - size * .045); Object.assign(g, { strokeStyle: '#fff', lineWidth: size * .09, lineCap: 'round', lineJoin: 'round' }); g.stroke(); }; // the 1 of the dial is a bare stroke: beside other strokes it is not read as a figure
  g.fillRect(0, 0, wide, wide); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  for (const [face, list] of [['', [...PLAIN]], ['~', BOOK]]) for (const c of list) {
    const wants = face ? `${/[δλet]/.test(c) ? 'italic ' : ''}${size}px ${SLANTED}` : `${size}px ${FACE}`; if (wants !== font) g.font = font = wants; if (++n % (face ? 2 : 12) === 0) await rest?.(); const w = c === '1' && !face ? size * .36 : g.measureText(c).width, pad = size * .12; if (x + w + 2 * pad > wide) { x = 4; y += row; }
    if (c === '1' && !face) one(x + pad, y + size * .98); else g.fillText(c, x + pad, y + size * .98); signs[face + c] = { w: w / size, pad: pad / size, uv: [x / wide, (x + w + 2 * pad) / wide, 1 - (y + size * (UP + LOW)) / canvas.height, 1 - y / canvas.height] }; x += w + 2 * pad + 2;
  }
  const picture = new THREE.CanvasTexture(canvas); return Object.assign(picture, { anisotropy: 8, signs });
}
const UP = .98, LOW = 1.4 - UP; // the baseline inside the strip of a letter
const split = text => { const out = []; let book = false; for (const c of text) c === '~' ? book = !book : out.push((book ? '~' : '') + c); return out; }; // '~δ~' : what stands between two ~ is in the slanted hand

// ---- many quads in one drawing. who: which plate they lie on; across: half the thickness of a line, with its direction; when: the instant at which it is drawn (a line that grows with the clock)
const SIZES = { position: 3, uv: 2, tone: 3, across: 3, when: 1, who: 1 };
const SOLID = [[-1, 1], [-1, -1]]; // a line has no letter
export class Ink extends THREE.BufferGeometry {
  constructor(points, live = false) {
    super(); this.used = 0; this.slots = {}; const index = new Uint32Array(points * 1.5); for (let i = 0; i * 4 < points; i++) index.set([0, 1, 2, 2, 1, 3].map(k => 4 * i + k), 6 * i);
    this.setIndex(new THREE.BufferAttribute(index, 1)); for (const [k, n] of Object.entries(SIZES)) this.setAttribute(k, new THREE.BufferAttribute(new Float32Array(points * n), n).setUsage(live ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage)); this.setDrawRange(0, 0);
  }
  put(i, position, uv, tone, across, when, who) {
    const l = this.lists ||= Object.fromEntries(Object.keys(SIZES).map(k => [k, this.attributes[k].array])), a = 3 * i; for (let e = 0; e < 3; e++) { l.position[a + e] = position[e]; l.tone[a + e] = tone[e]; l.across[a + e] = across[e]; }
    l.uv[2 * i] = uv[0]; l.uv[2 * i + 1] = uv[1]; l.when[i] = when; l.who[i] = who;
  }
  room(n) { const i = this.used; this.used += n; if (this.used > this.attributes.when.count) throw Error('no more ink'); this.setDrawRange(0, this.used * 1.5); return i; }

  // a line through points of a plate: [[u, v], ...]
  line(plate, points, { tone, wide, when = () => -1, who = 8, w = .012 }) {
    const n = points.length, side = points.map((_, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = plate.at(0, 0), e = plate.at(-(b[1] - a[1]) / l * wide / 2, (b[0] - a[0]) / l * wide / 2); return e.map((x, j) => x - o[j]); });
    const back = side.map(v => v.map(x => -x)), at = points.map(p => plate.at(...p, w)); let k = this.room(4 * (n - 1)); for (let i = 0; i + 1 < n; i++) for (const j of [i, i + 1]) for (const s of [1, -1]) this.put(k++, at[j], s > 0 ? SOLID[0] : SOLID[1], tone, s > 0 ? side[j] : back[j], when(j), who);
  }
  // letters: tall is the height of a capital, metres. align: 0 from u, .5 around it, 1 up to it. A slot can be written again, up to its length
  width(text, tall, signs) { return split(text).reduce((s, c) => s + (signs[c] || signs[' ']).w, 0) * tall / TALL; }
  write(slot, plate, text, [u, v], tall, { tone, align = 0, who = 8, long = text.length, w = .014, when = -1 }, signs) {
    const s = this.slots[slot] ||= { from: this.room(4 * long), long, text: null }; if (s.text === text && s.u === u && s.v === v && s.tone === tone[0]) return false; Object.assign(s, { text, u, v, tall, plate, tone: tone[0] });
    const k = tall / TALL, list = split(text).slice(0, long); let x = u - align * list.reduce((a, c) => a + (signs[c] || signs[' ']).w, 0) * k;
    for (let j = 0; j < s.long; j++) {
      const c = signs[list[j]], i = s.from + 4 * j; if (!c) { for (let e = 0; e < 4; e++) this.put(i + e, [0, -9, 0], [0, 0], [0, 0, 0], [0, 0, 0], 99, who); if (list[j]) x += signs[' '].w * k; continue; }
      const [a, b, low, high] = c.uv, l = x - c.pad * k, r = x + (c.w + c.pad) * k, o = [0, 0, 0]; x += c.w * k;
      this.put(i, plate.at(l, v + UP * k, w), [a, high], tone, o, when, who); this.put(i + 1, plate.at(l, v - LOW * k, w), [a, low], tone, o, when, who); this.put(i + 2, plate.at(r, v + UP * k, w), [b, high], tone, o, when, who); this.put(i + 3, plate.at(r, v - LOW * k, w), [b, low], tone, o, when, who);
    }
    for (const n in SIZES) this.attributes[n].needsUpdate = true; return true;
  }
}
