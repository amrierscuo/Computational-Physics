// The sound of time. The truth beats on every unit, tic and tac in turn; the nearest network beats with it, softer, and later and later as the two part:
//   lag = 1/2 beat * min(1, rms difference now / rms difference of two unrelated states)      both from the data, at that instant
// Everything is written in advance on the clock of the sound card, a third of a second ahead: a picture that comes late does not delay a beat.
import { clamp } from './data.js';

const AHEAD = .35, SOUND = new URL('../sound/', import.meta.url);

export class Beats {
  // four recordings; loudness of truth and network; reach: metres at which the sound of a crown is halved; least: what is heard from far away
  constructor(runs, crowns, { tic = 'b_tic.wav', tac = 'b_tac.wav', copyTic = 'b_cupo_tic.wav', copyTac = 'b_cupo_tac.wav', truth = .42, copy = .22, reach = 8, least = .35 } = {}) {
    Object.assign(this, { runs, crowns, files: { tic, tac, copyTic, copyTac }, truth, copy, reach, least, on: false, queue: [], next: 0, log: null });
  }
  lag(run, t) { return .5 * Math.min(1, this.runs.apart(run, t) / this.runs.unrelated); } // in beats

  // to be called from a tap or a key: before that a browser gives no sound
  async listen(on = !this.on) {
    this.on = on; if (!on) { this.recall(); return; }
    try {
      const c = this.ctx ||= new AudioContext(); c.resume(); if (!this.air) { this.air = c.createGain(); this.air.connect(c.destination); }
      this.sounds ||= Object.fromEntries(await Promise.all(Object.entries(this.files).map(async ([k, f]) => {
        const b = await c.decodeAudioData(await (await fetch(new URL(f, SOUND))).arrayBuffer()), d = b.getChannelData(0), top = d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
        return [k, { b, onset: d.findIndex(v => Math.abs(v) > top * .25) / b.sampleRate }]; // the instant the ear takes as the beat
      })));
    } catch { this.on = false; } // no sound here, or it did not arrive
  }
  // the page is hidden: the air goes still in a few hundredths of a second, so that nothing is cut with a click
  sleep(yes) {
    clearTimeout(this.nap); if (!this.air || !this.on) return; const { ctx: c, air: { gain } } = this; gain.cancelScheduledValues(c.currentTime); gain.setTargetAtTime(yes ? 0 : 1, c.currentTime, .015);
    if (yes) { this.recall(); this.nap = setTimeout(() => c.suspend(), 150); } else c.resume();
  }
  wake() { if (this.on && this.ctx && !document.hidden && this.ctx.state !== 'running') this.ctx.resume(); } // after a telephone call
  recall() { for (const b of this.queue) if (b.source && b.when > this.ctx.currentTime + .03) { b.source.stop(); b.source = null; } this.key = null; } // what has not sounded yet is taken back; what is about to sound is let go, or a pace that quickens right then would lose it

  // loudness and side of a crown for an ear at x, z that looks towards yaw
  place(c, ear) { const dx = c.x - ear.x, dz = c.z - ear.z, d = Math.hypot(dx, dz); return { gain: Math.max(this.least, 1 / (1 + (d / this.reach) ** 2)), pan: clamp(d / 3) * .7 * (dx * Math.cos(ear.yaw) + dz * Math.sin(ear.yaw)) / (d || 1) }; }

  // beat number n: the truth, and the network of the nearest crown
  beat(n, clock, ear) {
    const t = clock.instant(n), near = this.crowns.nearest(ear.x, ear.z).c, odd = n % 2, out = [{ who: 'physical', n, t, unit: n, sound: odd ? 'tac' : 'tic', level: this.truth, ...this.place(near, ear) }];
    const net = this.crowns.nearest(ear.x, ear.z, true)?.c; if (!net || t === null) return out; // during the rest only the truth is heard
    const lag = this.lag(net.run, t); return [...out, { who: net.run, n, t, lag, unit: n + lag, sound: odd ? 'copyTac' : 'copyTic', level: this.copy, ...this.place(net, ear) }];
  }

  // called at every frame; now = the page time (ms) to which clock.total belongs
  frame(clock, ear, now) {
    const c = this.ctx; if (!this.on || !this.sounds || c.state !== 'running') return;
    const o = c.getOutputTimestamp?.(), gap = o?.performanceTime ? o.contextTime - o.performanceTime / 1000 : c.currentTime - performance.now() / 1000; // sound seconds minus page seconds
    this.reads = Math.abs(gap - this.gap) < .05 ? this.reads + 1 : 0; this.gap = this.reads ? this.gap + (gap - this.gap) / Math.min(this.reads + 1, 600) : gap;
    if (!this.reads) this.key = null; // a long average, for the noise of single readings; after a leap (new headphones) what is written is written again
    const key = clock.running && clock.seconds, late = this.seen ? clock.total - this.seen.total - (now - this.seen.now) / 1000 / clock.seconds : 0; this.seen = { total: clock.total, now };
    if (key !== this.key || Math.abs(late) * clock.seconds > .03) { this.recall(); this.key = key; this.next = Math.ceil(clock.total); if (this.queue.some(b => b.source && b.n === this.next)) this.next++; this.queue = this.queue.filter(b => b.source || b.unit > clock.total && b.n < this.next); } // new pace, pause or leap: written again
    if (!clock.running) return;
    const at = unit => now / 1000 + this.gap + (unit - clock.total) * clock.seconds;
    for (; at(this.next) < c.currentTime + AHEAD; this.next++) this.queue.push(...this.beat(this.next, clock, ear));
    for (const b of this.queue) if (!b.source) this.play(b, at(b.unit)); this.queue = this.queue.filter(b => b.when > c.currentTime - 2);
  }
  play(b, when) {
    const c = this.ctx, s = this.sounds[b.sound], g = c.createGain(), p = c.createStereoPanner(); b.source = c.createBufferSource(); b.source.buffer = s.b; b.when = when; g.gain.value = b.level * b.gain; p.pan.value = b.pan;
    b.source.connect(g).connect(p).connect(this.out || this.air); b.source.start(Math.max(c.currentTime, when - s.onset)); this.log?.push({ who: b.who, n: b.n, t: b.t, when, lag: b.lag, gain: g.gain.value, pan: b.pan, written: c.currentTime, seconds: this.key });
  }
}
