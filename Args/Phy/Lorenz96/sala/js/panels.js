// The numbers of the panels beyond the ring: data/panels.bin (made by the programs that trained the networks) and the order of the leaderboard, read from the runs of the hall.
import { UNITS, clamp } from './data.js';

export const NETWORKS = ['mlp_next', 'mlp_tendency', 'cnn_next', 'cnn_tendency'];

// { facts, line }.  line('power/physical') is a Float32Array; the names, and what is in facts, are in facts.lines and in the notes.
//   power/<run>   log10 of the power spectrum, one value every facts.spectrum.every cycles per unit of time, the first at that frequency.  None for mlp_next: it runs away
//   apart/<run>   log10 of the distance (rms over the 40 stations) of two starts a millionth apart, every .05 from 0 to 15: one example, from the state where the hall starts
//   mean/, low/, high/<run>   the same for 200 starts: the mean of the logarithms, and the band that holds eight in ten
//   one/, other/<run>   station 0 in the two runs of the example
export async function loadPanels(url = new URL('../data/panels.bin', import.meta.url)) {
  const lost = () => { throw Object.assign(Error('panels.bin did not arrive'), { says: 'numbers' }); }, r = await fetch(url).catch(lost); if (!r.ok) lost();
  return readPanels(await r.arrayBuffer());
}
export function readPanels(b) {
  const long = new DataView(b).getUint32(0, true), facts = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, long)));
  return { facts, line(name) { const [from, n, middle, step] = facts.lines[name]; return Float32Array.from(new Int16Array(b, 4 + long + 2 * from, n), q => middle + step * q); } };
}

// The leaderboard. Who leaves the truth (the rule of the hands: runs.leaves) keeps for ever the place it had: behind it nobody, before it those who still hold.
export class Board {
  constructor(runs) { this.runs = runs; this.leaves = Object.fromEntries(NETWORKS.map(n => [n, runs.leaves(n)])); this.first = UNITS / runs.physical.last; }
  // at the instant t (0 to 15): from the first to the last { name, error, lost: the instant it was lost or null, place: 1 to 4, or 0 when nobody is ahead yet }
  at(t) {
    t = clamp(t, 0, UNITS); const { leaves, runs } = this, row = name => ({ name, error: runs.apart(name, t), lost: leaves[name] <= t && leaves[name] < UNITS ? leaves[name] : null }), all = NETWORKS.map(row);
    if (t < this.first) return all.map(r => ({ ...r, place: 0 })); // before the first number after the start they are all still equal
    return all.sort((a, b) => a.lost === null && b.lost === null ? a.error - b.error : a.lost === null ? -1 : b.lost === null ? 1 : b.lost - a.lost).map((r, i) => ({ ...r, place: i + 1 }));
  }
}
