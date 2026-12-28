// The plan of the white room, for who opens the map while standing in it: drawn by the same hand as the plan of the hall (plan.js). The dial is laid down outside its wall.
import { COLORS, UNITS } from '../js/data.js';
import { word } from '../words.js';
import { DIAL, HANDS, RING, WHEEL, light, turn } from './o_light.js';
import { ROOM } from './o_look.js';
import { BOARD, DISC, SHEET, SHEETS } from './o_places.js';

const TURN = 2 * Math.PI, { sin, cos, min, max, round } = Math, MID = [0, DIAL.wall - .9 - DIAL.r], THICK = .9;
const across = ({ at: [x, , z], turn: a }, half, off = 0) => [-1, 1].map(s => [x + cos(a * TURN / 360) * half * s + sin(a * TURN / 360) * off, z - sin(a * TURN / 360) * half * s + cos(a * TURN / 360) * off]);

export function fitRoom(plan) {
  const w = innerWidth, h = innerHeight, tall = h > w, ratio = min(devicePixelRatio, 4), top = MID[1] - DIAL.r - .4, end = ROOM.back + THICK, long = end - top, broad = 2 * (ROOM.wide + THICK), head = tall ? 60 : 50, foot = tall ? 92 : h < 500 ? 84 : 116;
  plan.ratio = min(ratio, 2); for (const [c, r] of [[plan.still, ratio], [plan.live, plan.ratio]]) { c.canvas.width = round(w * r); c.canvas.height = round(h * r); c.setTransform(r, 0, 0, r, 0, 0); }
  const k = plan.k = tall ? min((h - head - foot) / long, (w - 32) / broad) : min((w - 112) / long, (h - head - foot) / broad), middle = (top + end) / 2, u = tall ? (head + h - foot) / 2 : w / 2, v = tall ? w / 2 : (head + h - foot) / 2; // upright: the dial is above; lying: to the right
  plan.tall = tall; plan.at = ([x, z]) => tall ? [v + x * k, u + (z - middle) * k] : [u - (z - middle) * k, v + x * k];

  const c = plan.still, { wide, back } = ROOM, wall = DIAL.wall, r = DIAL.r, inner = [[-r, wall], [-wide, wall], [-wide, back], [wide, back], [wide, wall], [r, wall]], outer = [[r, wall - THICK], [wide + THICK, wall - THICK], [wide + THICK, back + THICK], [-wide - THICK, back + THICK], [-wide - THICK, wall - THICK], [-r, wall - THICK]], all = [...inner, ...outer];
  c.clearRect(0, 0, w, h); c.lineJoin = 'round'; c.save(); plan.trace(c, all, true); c.clip(); Object.assign(c, { globalAlpha: .6, strokeStyle: '#ecd8b2', lineWidth: .8 }); c.beginPath(); for (let i = .5; i < max(w, h); i += 3) tall ? (c.moveTo(0, i), c.lineTo(w, i)) : (c.moveTo(i, 0), c.lineTo(i, h)); c.stroke(); c.restore(); plan.line(c, 1.1, .95, all, true);
  for (let z = back; z > wall; z -= ROOM.slab) plan.line(c, .7, .14, [[-wide, z], [wide, z]]); for (let x = -3; x < 4; x++) plan.line(c, .7, .14, [[x * ROOM.slab, wall], [x * ROOM.slab, back]]);
  plan.round(c, 1.2, .9, MID, r); plan.round(c, .8, .6, MID, 4.17); for (let i = 0; i < UNITS; i++) { const a = i / UNITS * TURN; plan.line(c, .9, .7, [[MID[0] - 5.7 * sin(a), MID[1] - 5.7 * cos(a)], [MID[0] - r * sin(a), MID[1] - r * cos(a)]]); }
  for (const s of [-1, 1]) plan.line(c, 2, .9, [[s * WHEEL.x - WHEEL.r, WHEEL.z], [s * WHEEL.x + WHEEL.r, WHEEL.z]]);
  plan.line(c, 2.4, 1, [[-RING.hole, 0], [RING.hole, 0]], false, '#ffffff');
  plan.line(c, 2.6, 1, across(DISC, DISC.r)); plan.line(c, .9, .8, across(DISC, 2.3, .78)); plan.line(c, 2.6, 1, across(BOARD, BOARD.wide / 2)); for (const s of Object.values(SHEETS)) plan.line(c, 3, 1, across(s, SHEET.wide / 2));
  // the names, inside: on an upright map they lean on the walls, each at its own height
  const names = [['butterfly', [7.9, -15.4], [4.6, -15.6], 'right'], ['order', [-7.9, -15.4], [-4.6, -15.6], 'left'], ['starts2', [7.9, -3.6], [7.5, SHEETS.apart.at[2]], 'right'], ['power', [-7.9, -5.8], [-7.5, SHEETS.power.at[2]], 'left']];
  plan.names = names.map(([key, up, flat, side]) => [word(key), plan.at(tall ? up : flat), tall ? side : 'center', '#ecd8b2']);
}

export function drawRoom(plan) {
  const c = plan.live, { clock, runs, ring, walker } = plan.room; c.clearRect(0, 0, innerWidth, innerHeight); c.lineCap = 'round';
  for (const h of HANDS) { const a = TURN * turn(clock, plan.stops?.[h.run] ?? ((plan.stops ||= {})[h.run] = runs.leaves(h.run))), at = q => [MID[0] - q * sin(a), MID[1] - q * cos(a)]; plan.line(c, 1, .9, [MID, at(h.from)], false, COLORS[h.run]); plan.line(c, max(2.5, .4 * plan.k), 1, [at(h.from), at(h.to)], false, COLORS[h.run]); }
  for (const n of plan.names) plan.write(c, ...n);
  const p = light.uEye.value, here = [p.x, p.z], [x, y] = plan.at(here), yaw = walker.yaw - plan.room.plan.portal.yaw * TURN / 360, reach = max(3, 46 / plan.k); c.globalAlpha = 1; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 4, 0, TURN); c.fill();
  for (const d of [-.61, .61]) { const b = yaw + d, [ex, ey] = plan.at([here[0] + reach * sin(b), here[1] - reach * cos(b)]), fade = c.createLinearGradient(x, y, ex, ey); fade.addColorStop(0, '#fff'); fade.addColorStop(1, '#fff0'); Object.assign(c, { lineWidth: 1.4, strokeStyle: fade }); c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); }
}
