// Where the new things of the white room stand, in the measures of o_light.js (the ring is at z = 0, the window at z = -28.5).
import * as THREE from 'three';

// Where a flat thing stands: its middle, and which way it looks (degrees; 0 is towards the hall, 90 towards +x). u: metres to the right for who stands before it, v: up, w: towards him
export function stand([x, y, z], turn) {
  const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), n = [s, 0, c], m = new THREE.Matrix4().set(c, 0, s, x, 0, 1, 0, y, -s, 0, c, z, 0, 0, 0, 1);
  return { n, m, at: (u, v = 0, w = 0) => [x + c * u + s * w, y + v, z - s * u + c * w], put: g => g.applyMatrix4(m) };
}

export const DISC = { at: [6.62, 3.15, -19.4], turn: -52, r: 2.85 };                 // the round glass before which the butterfly hangs
export const BOARD = { at: [-6.55, 0, -19.4], turn: 48, wide: 3.7, tall: .66, rows: [3.36, 2.6, 1.84, 1.08], head: 4.08 }; // the leaderboard: four plates on two posts
export const SHEETS = { apart: { at: [8.55, 2.2, -4.7], turn: -90 }, power: { at: [-8.55, 2.2, -4.7], turn: 90 } }, SHEET = { wide: 4.5, tall: 3 }; // two sheets of smoked paper on the side walls
// for the feet of the visitor: nobody walks through a plate. A strip with round ends, as long as the thing; one slides along it, on the side where one is, and flies over it
const strip = ({ at: [x, , z], turn }, half, r, off, high) => { const { at } = stand([x, 0, z], turn), a = at(-half, 0, off), b = at(half, 0, off); return { a: [a[0], a[2]], b: [b[0], b[2]], r: r + .3, high }; };
const STRIPS = [strip(DISC, 2.35, .7, .42, 6.2), strip(BOARD, 1.8, .3, 0, 4.6)];
export function aside(x, z, eye) {
  for (const { a, b, r, high } of STRIPS) if (eye < high) {
    const d = [b[0] - a[0], b[1] - a[1]], s = Math.min(1, Math.max(0, ((x - a[0]) * d[0] + (z - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))), u = x - a[0] - s * d[0], w = z - a[1] - s * d[1], l = Math.hypot(u, w);
    if (l && l < r) { x += u * (r / l - 1); z += w * (r / l - 1); }
  }
  return [x, z];
}
