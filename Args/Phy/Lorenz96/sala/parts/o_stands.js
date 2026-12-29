// What holds the plates of the white room: a hoop of brass and its foot, two iron posts with brass rails, two frames on the walls. And the plates themselves.
import * as THREE from 'three';
import { joined, turned } from './matter.js';
import { together } from './o_dial.js';
import { BOARD, DISC, SHEET } from './o_places.js';
import { board, sheets } from './o_boards.js';
import { disc, place } from './o_deviation.js';

const box = (x, y, z, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rod = (a, b, r, n = 12) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); return new THREE.CylinderGeometry(r, r, l, n).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a); };
const { r } = DISC, { wide, tall, rows, head } = BOARD, half = wide / 2;

// who: 0 to 3 the plates of the leaderboard (they are moved by the graphics card), 4 the round glass, 5 the plate above the others, 8 smoked paper
export const plates = () => together([
  ...rows.map((_, k) => [board.put(box(0, 0, 0, wide, tall, .024)), k]), [board.put(box(0, head, 0, wide, .42, .024)), 5],
  [disc.put(new THREE.CylinderGeometry(r, r, .03, 96).rotateX(Math.PI / 2)), 4], ...Object.values(sheets).map(s => [s.put(box(0, 0, 0, SHEET.wide, SHEET.tall, .01)), 8]),
]);
// the hoop and the two jewels
export async function hoop(breath) {
  const torus = (R, t) => new THREE.TorusGeometry(R, t, 10, 96), out = [disc.put(torus(r + .035, .055))], eye = Math.sqrt(72);
  for (const s of [-1, 1]) { await breath?.(); // in the two eyes of the butterfly, the points where the equations stand still: a jewel on an arm, the wires go round it
    const p = new THREE.Vector3(...place(s * eye, s * eye, 27)), back = p.clone().addScaledVector(new THREE.Vector3(...disc.n), -.78); out.push(rod(back.toArray(), p.toArray(), .012), new THREE.SphereGeometry(.05, 20, 14).translate(...p.toArray()), rod(back.toArray(), back.clone().addScaledVector(new THREE.Vector3(...disc.n), .03).toArray(), .07, 24));
  }
  return joined(...out.map(g => g.toNonIndexed()));
}
export async function brass(breath) {
  const out = []; for (const s of [-1, 1]) out.push(board.put(box(s * (half + .035), 2.45, 0, .03, 3.75, .05))); // the rails on which the plates run
  for (const s of Object.values(sheets)) for (const e of [-1, 1]) { await breath?.(); const a = SHEET.wide / 2 + .04, b = SHEET.tall / 2 + .04; out.push(s.put(rod([-a, e * b, .01], [a, e * b, .01], .045, 14)), s.put(rod([e * a, -b, .01], [e * a, b, .01], .045, 14)), ...[-1, 1].map(k => s.put(new THREE.SphereGeometry(.06, 20, 14).translate(k * a, e * b, .01)))); }
  return joined(...out.map(g => g.toNonIndexed()));
}
export async function iron(breath) {
  const foot = turned([[.3, 0], [.3, .03], [.3, .03], [.27, .05], [.27, .05], [0, .05]], 40), out = [];
  for (const s of [-1, 1]) { await breath?.(); out.push(board.put(foot.clone().translate(s * (half + .1), 0, 0)), board.put(rod([s * (half + .1), 0, 0], [s * (half + .1), 4.5, 0], .04))); }
  await breath?.(); const low = -DISC.at[1]; for (const s of [-1, 1]) out.push(disc.put(foot.clone().translate(s * 1.5, low, 0)), disc.put(rod([s * 1.5, low, 0], [s * 1.5, -Math.sqrt((r + .035) ** 2 - 1.5 ** 2), 0], .05)));
  return joined(...out.map(g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('tangent'); return g; }));
}
// the pen of the recorder: a thin bar that runs over the sheet with the clock
export const pen = () => new THREE.BoxGeometry(.018, 2.35, .02).translate(0, -.04, .05);
