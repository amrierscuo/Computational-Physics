// What is written in the white room: the drawing's own signs on the round glass, the leaderboard on its four plates, and two sheets of smoked paper: the runs that part, the power of every wave.
import * as THREE from 'three';
import { Ink } from './o_ink.js';
import { BOARD, DISC, SHEET, SHEETS, stand } from './o_places.js';
import { disc, SCALE, MIDDLE, LAMBDA, heatTone } from './o_deviation.js';
import { COLORS, DAYS, UNITS, clamp } from '../js/data.js';
import { Board, NETWORKS } from '../js/panels.js';
import { word, number, language } from '../words.js';

export const RUNS = ['physical', ...NETWORKS];
const tone = hex => new THREE.Color(hex).toArray(), TONES = Object.fromEntries(RUNS.map(r => [r, tone(COLORS[r])])), BLACK = [.012, .012, .016], RED = [.50, .012, .018], CHALK = [.86, .84, .78], DIM = [.50, .48, .43], FAINT = [.17, .16, .14];
const fixed = (x, n) => { const t = x.toFixed(n); return language === 'it' ? t.replace('.', ',') : t; }, NAMES = { mlp_next: 'MLP next', mlp_tendency: 'MLP tendency', cnn_next: 'CNN next', cnn_tendency: 'CNN tendency' }, nameOf = r => NAMES[r] || word('truth');

export const board = stand(BOARD.at, BOARD.turn), sheets = Object.fromEntries(Object.entries(SHEETS).map(([k, s]) => [k, stand(s.at, s.turn)]));
// where a day, a distance, a station stand on the sheet of the runs that part
const LEFT = -.8, RIGHT = 1.28, dayAt = t => LEFT + (RIGHT - LEFT) * t / UNITS, STRIPS = [.83, .5, .17, -.16, -.49], HIGH = .13, LOW = -1.2, TOP = -.72, farAt = l => LOW + (TOP - LOW) * clamp((l + 6) / 7);
// where a wave stands on the sheet of the power: how many days it lasts, how strong it is
const FIRST = .1, LAST = 5, waveAt = f => -1.85 + 3.85 * Math.log(f / FIRST) / Math.log(LAST / FIRST), powerAt = l => -1.02 + 1.85 * clamp((l + 4.4) / 5.8);
export const scales = { dayAt, farAt, waveAt, powerAt, STRIPS, HIGH };

const SMALL = .13; // the smallest letters: 14 pixels on a phone, from where the tour stops

export class Writing {
  // panels: what loadPanels gives; signs: the picture of the letters
  constructor(runs, panels, signs, look) {
    Object.assign(this, { runs, panels, signs, board: new Board(runs), rows: [0, 1, 2, 3], lane: [0, 0, 0, 0], last: 0 });
    this.lines = new Ink(26000); this.still = new Ink(8000); this.live = new Ink(1100, true); this.steps = [...this.draw(), () => this.speak(1), () => this.speak(2)];
    this.meshes = [this.lines, this.still, this.live].map(g => new THREE.Mesh(g, look)); this.meshes.forEach((m, i) => m.renderOrder = 2 + i);
  }

  // ---- the lines: once, a few in each picture of the hall
  draw() {
    const { lines, panels: { line, facts } } = this, { apart, power } = sheets, on = (plate, points, tone, wide, more) => lines.line(plate, points, { tone, wide, ...more });
    const some = [() => {
    // two starts a millionth apart: station 0 of both runs, one strip for each model; below, how far apart two starts are, the mean of two hundred
    for (let d = 0; d <= UNITS; d += 3) on(apart, [[dayAt(d), STRIPS[0] + .19], [dayAt(d), LOW]], FAINT, .004);
    for (const y of STRIPS) on(apart, [[LEFT, y], [RIGHT, y]], FAINT, .004); for (const l of [-6, -4, -2, 0]) on(apart, [[LEFT, farAt(l)], [RIGHT, farAt(l)]], FAINT, .004);
    // the colour of each run, on its plate of the leaderboard
    for (const r of NETWORKS) on(board, [[-BOARD.wide / 2 + .13, -.25], [-BOARD.wide / 2 + .13, .25]], TONES[r], .13, { who: NETWORKS.indexOf(r), w: .02 });
    // the measure of the colours of the wire, on the glass
    const n = 40, at = i => -.62 + .6 * i / n; for (let i = 0; i < n; i++) on(disc, [[at(i), 2.4], [at(i + 1), 2.4]], heatTone(-1 + 7 * i / n), .07, { who: 4, w: .03 });
    }];
    RUNS.forEach((r, j) => some.push(() => {
      const out = facts.runs[r].outAt ?? UNITS, n = Math.round(out / .05), when = i => i * .05, curve = v => [...v].slice(0, n + 1).map((x, i) => [dayAt(when(i)), STRIPS[j] + HIGH * clamp((x - 2.5) / 9, -1.15, 1.15)]);
      on(apart, curve(line('one/' + r)), TONES[r], .021, { when, w: .013 }); on(apart, curve(line('other/' + r)), CHALK, .011, { when, w: .015 });
      on(apart, [...line('mean/' + r)].slice(0, n + 1).map((x, i) => [dayAt(when(i)), farAt(x)]), TONES[r], .017, { when, w: .014 });
    }));
    // the power of the waves
    some.push(() => {
    // the truth wide and underneath, the networks thin on it: the violet one lies on the blue
    for (const d of [50, 20, 10, 5, 2, 1]) on(power, [[waveAt(DAYS / d), .92], [waveAt(DAYS / d), -1.04]], FAINT, .004); for (const l of [-4, -3, -2, -1, 0, 1]) on(power, [[waveAt(FIRST), powerAt(l)], [waveAt(LAST), powerAt(l)]], FAINT, .004);
    for (const r of ['physical', 'mlp_tendency', 'cnn_next', 'cnn_tendency']) { const v = line('power/' + r), { every } = facts.spectrum, p = []; for (let i = 0; i < v.length; i++) { const f = (i + 1) * every; if (f >= FIRST * .95 && f <= LAST) p.push([waveAt(f), powerAt(v[i])]); } on(power, p, TONES[r], r === 'physical' ? .05 : .014, { w: r === 'physical' ? .012 : .016 }); }
    });
    return some;
  }

  // ---- the words that stay, in the language of the moment
  speak(half = 0) { // half: the first or the second, when there is little time
    const { still: s, signs, panels: { facts } } = this, say = (slot, plate, text, at, tall, more) => s.write(slot, plate, text, at, tall, { long: 46, ...more }, signs), { apart, power } = sheets, title = { tone: CHALK };
    if (half < 2) {
    say('t1', apart, word('starts'), [-2.05, 1.2], .15, title); say('l1', apart, `~λ~ ${word('each')}`, [2.13, 1.2], SMALL, { tone: CHALK, align: 1 });
    RUNS.forEach((r, j) => { const l = facts.runs[r].lyapunov; say('n' + j, apart, nameOf(r), [-2.05, STRIPS[j] - .06], SMALL, { tone: TONES[r] }); say('v' + j, apart, l ? fixed(l, 2) : word('away'), [2.13, STRIPS[j] - .06], l ? .15 : SMALL, { tone: TONES[r], align: 1 }); });
    say('far', apart, word('far'), [-2.05, -1.02], SMALL, { tone: DIM }); for (let d = 0; d <= UNITS; d += 3) say('d' + d, apart, String(d * DAYS), [dayAt(d), -1.38], SMALL, { tone: DIM, align: .5, long: 3 }); say('one', apart, '1', [2.13, farAt(0) - .05], SMALL, { tone: DIM, align: 1 }); say('least', apart, fixed(1e-6, 6), [2.13, farAt(-6) - .01], SMALL, { tone: DIM, align: 1 }); say('days', apart, word('daysOf'), [1.46, -1.38], SMALL, { tone: DIM });
    }
    if (half === 1) return;
    say('t2', power, word('power'), [-2.05, 1.2], .15, title); for (const d of [50, 20, 10, 5, 2, 1]) say('w' + d, power, String(d), [waveAt(DAYS / d), -1.19], SMALL, { tone: DIM, align: .5, long: 3 }); say('waves', power, word('waves'), [0, -1.39], SMALL, { tone: DIM, align: .5 });
    ['physical', 'cnn_tendency', 'mlp_tendency', 'cnn_next'].forEach((r, j) => say('p' + j, power, nameOf(r), [-1.72, -.04 - .2 * j], SMALL, { tone: TONES[r] })); say('p4', power, word('noPower'), [-1.72, -.84], SMALL, { tone: TONES.mlp_next });
    say('law', disc, '~‖δ(t)‖ ≈ ‖δ(0)‖ e~', [-.12, -2.06], .18, { tone: BLACK, align: .5, who: 4, w: .03 }); say('up', disc, '~λt~', [.89, -1.93], .13, { tone: BLACK, who: 4, w: .03 });
    say('cool', disc, word('closer'), [-.7, 2.32], .168, { tone: BLACK, align: 1, who: 4, w: .03 }); say('hot', disc, word('apart'), [.06, 2.32], .168, { tone: RED, who: 4, w: .03 });
    for (const k in this.live.slots) this.live.slots[k].text = null;
  }

  // ---- what changes. now: the pair on the butterfly; dt: seconds, or null when everything has to be in its place at once. Figures are looked at ten times a second, and written only if they are others
  update(clock, now, dt) {
    const t = clock.back ? (clock.back < .5 ? UNITS : 0) : clock.t, list = this.board.at(t); this.list = list;
    list.forEach((r, i) => { const k = NETWORKS.indexOf(r.name), d = i - this.rows[k]; this.rows[k] += dt === null ? d : d * (1 - Math.exp(-5 * dt)); if (Math.abs(i - this.rows[k]) < .002) this.rows[k] = i; const off = Math.abs(this.rows[k] - Math.round(this.rows[k])); this.lane[k] = off * (d < 0 ? .3 : -.02); }); // who goes ahead passes in front
    if (dt !== null && (this.last += dt) < .1) return; this.last = 0;
    const { live, signs } = this, say = (slot, plate, text, at, tall, more) => live.write(slot, plate, text, at, tall, more, signs); let changed = false; const row = { u: -BOARD.wide / 2 };
    for (const r of list) {
      const k = NETWORKS.indexOf(r.name), who = k, lost = r.lost !== null;
      changed = say('place' + k, board, r.place ? String(r.place) : '-', [row.u + .47, -.15], .3, { tone: lost ? [.25, .24, .23] : BLACK, align: .5, who, w: .02, long: 1 }) || changed;
      say('name' + k, board, NAMES[r.name], [row.u + .82, lost ? .04 : -.09], .19, { tone: BLACK, who, w: .02, long: 12 }); say('lost' + k, board, lost ? word('lostOn', number(r.lost * DAYS)) : '', [row.u + .82, -.22], .156, { tone: RED, who, w: .02, long: 20 });
      say('error' + k, board, fixed(r.place ? r.error : 0, r.error < 9.995 ? 2 : r.error < 99.95 ? 1 : 0), [-row.u - .14, -.15], .3, { tone: lost ? [.25, .24, .23] : BLACK, align: 1, who, w: .02, long: 6 });
    }
    say('head', board, word('error'), [row.u + .2, BOARD.head - .09], .19, { tone: BLACK, who: 5, w: .02, long: 24 }); say('day', board, word('day', Math.floor(t * DAYS + 1e-9)), [-row.u - .14, BOARD.head - .09], .19, { tone: BLACK, align: 1, who: 5, w: .02, long: 12 });
    if (now) {
      const side = this.side(now.n); say('d0', disc, now.whole ? '~‖δ(0)‖ =~ 1' : '', [side * 1.6, -1.3], .19, { tone: BLACK, align: .5, who: 4, w: .03, long: 12 });
      say('dt', disc, now.whole ? `~‖δ(t)‖ =~ ${fixed(now.far, now.far < 9.95 ? 1 : 0)}` : '', [-side * 1.2, -1.62], .22, { tone: RED, align: .5, who: 4, w: .03, long: 14 });
      say('rate', disc, `~λ =~ ${fixed(LAMBDA, 2)} ${word('mean')}${now.rate && now.whole ? `, ${fixed(now.rate, 1).replace(/^-(0.0)$/, '$1')} ${word('here')}` : ''}`, [0, -2.36], .168, { tone: BLACK, align: .5, who: 4, w: .03, long: 44 });
    }
  }
  side(n) { return n % 2 ? 1 : -1; } // on which side the pair starts
  // from where the thin lines go to the arrow, on the glass
  leaders(n) { const s = this.side(n); return { start: disc.at(s * 1.75, -1.02, .02), now: disc.at(-s * 1.0, -1.34, .02) }; }
}
