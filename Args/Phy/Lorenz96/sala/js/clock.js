// One clock for everything. It counts units of the model and never jumps: after 15 units it rests for one beat,
// while everything goes back to the common start; then a new round begins, on the beat.
import { UNITS, clamp, smooth } from './data.js';

const PACES = [.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8]; // seconds for one unit; in the showroom: 1

export class Clock {
  constructor({ seconds = 3.5, rest = 1 } = {}) {
    Object.assign(this, { seconds, rest, total: 0, zero: 0, end: UNITS, next: UNITS + rest, started: false, paused: false, away: false });
  }

  get running() { return this.started && !this.paused && !this.away; }
  get t() { return Math.min(this.total - this.zero, this.end); }                                 // 0 to 15, the instant of the data
  get back() { return clamp((this.total - this.zero - this.end) / (this.next - this.zero - this.end)); } // 0 while it runs, 0 to 1 during the rest
  // For marks that cannot walk back (a line, a lit plate): the instant to show and how strong. They go out at 15 and come on again at 0.
  get mark() { return this.back < .5 ? this.t : 0; }
  get light() { const b = this.back; return b < .5 ? 1 - smooth(b / .35) : smooth((b - .65) / .35); }
  get turn() { return this.mark / UNITS; }                                                       // one turn in 15 units: 1 and 0 are the same place

  // the instant the clock will show when the count is n; null during the rest
  instant(n) { const u = n - this.zero; return u <= this.end ? u : n < this.next ? null : n - this.next; }

  tick(dt) { if (this.running) this.total += dt / this.seconds; if (this.total >= this.next) this.begin(this.next); }
  begin(zero) { this.zero = zero; this.end = UNITS; this.next = zero + UNITS + this.rest; }
  set(t) { this.total = t; this.begin(0); }

  start() { this.started = true; }
  pause(on = !this.paused) { this.paused = on; }
  // from wherever it is, quietly back to the start; the new round begins on a whole beat
  restart() { this.paused = false; if (this.back) return; this.end = this.total - this.zero; this.next = Math.ceil(this.total + this.rest); }
  slower() { this.seconds = PACES.find(s => s > this.seconds + 1e-6) ?? this.seconds; }
  faster() { this.seconds = PACES.findLast(s => s < this.seconds - 1e-6) ?? this.seconds; }
}
