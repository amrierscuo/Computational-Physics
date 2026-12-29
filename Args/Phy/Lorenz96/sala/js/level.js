// Light or full: how much of the same place a device is given. What the visitor chose last time > what the browser says of the machine and of the connection (only Chrome does) >
// a phone starts light and grows, one step at a time, while its pictures stay short; a computer starts full. ?level=light and ?level=full hold it still, for the tests.
const KEY = 'cp-demol-level-v1', known = v => v === 'light' || v === 'full' ? v : null;                              // kept there: light or full if chosen, copes if this device has grown by itself
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, write = v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { } };
const asked = known(new URLSearchParams(location.search).get('level')), kept = read(), phone = matchMedia('(pointer: coarse)').matches;
const small = navigator.deviceMemory <= 2, dear = () => { const c = navigator.connection; return !!c && (!!c.saveData || /2g|3g/.test(c.effectiveType)); }; // too little memory gives no sign before the page is gone, so there it never grows by itself; dear: every KB counts

export const rest = () => new Promise(requestAnimationFrame);                                           // the place goes on meanwhile
// what is long is built in small pieces, and between them one breathes: when its share of this picture has gone the next piece waits for the next one
let since = 0; export const breath = () => { if (performance.now() - since > level.share) return rest().then(() => { since = performance.now(); }); };
// a list made one by one, breathing in between
export const each = async (list, make, breath) => { const all = []; for (const x of list) { all.push(make(x)); await breath?.(); } return all; };

export const level = {
  name: asked || known(kept) || (small || dear() ? 'light' : kept === 'copes' || !phone ? 'full' : 'light'),
  grows: !asked && !known(kept) && !small,
  dark: true, own: 10, steps: [], busy: false, put: null, last: null, short: 0, watch: 0,
  get full() { return this.name === 'full'; },
  // ms for the building in each picture. own: what a picture takes by itself. In the dark of the beginning it is the light that is waited for; then a picture is filled up to 22 ms, and where it is already long
  // it grows by a third: a slow phone draws few pictures, and if each one brought only a crumb it would wait the longest
  get share() { return this.dark ? 12 : Math.min(14, Math.max(22 - this.own, this.own / 3)); },
  spent(ms) { const more = Math.min(ms, 40) - this.own; this.own += (more > 0 ? .3 : .1) * more; },

  // One thing that can be finer: { kb: [light, full], load, still, once }.  load(full) fetches it and gives a function that puts it in its place, called just before a picture is drawn.
  // still: only while nobody moves.  once: it is never taken away
  step(s) { this.steps.push(Object.assign(s, { full: s.full ?? this.full })); },
  next() { return this.full ? this.steps.find(s => !s.full) : this.steps.findLast(s => s.full && !s.once); },
  get more() { return Math.round(this.steps.reduce((sum, s) => sum + (s.full ? 0 : s.kb[1]), 0)); },  // KB still to come
  get less() { return Math.round(this.steps.reduce((sum, { kb: [light, full] }) => sum + full - light, 0)); },
  async take(step, full) {
    this.busy = true;
    try { const put = await step.load(full); await new Promise((done, no) => this.put = r => { try { put?.(r); done(); } catch (e) { no(e); } }); step.full = full; return true; }
    catch (e) { console.warn('A piece did not arrive.', e); return false; } finally { this.busy = false; }
  },
  frame(renderer) { const { put } = this; this.put = null; put?.(renderer); },

  // light or full, by hand: one step after the other, the last word counts.  Gives false if something did not arrive
  async choose(name) {
    Object.assign(this, { name, grows: false }); if (!asked && !this.full) write(name); if (this.walking) return true; this.walking = true; let ok = true;
    while (ok && this.next()) if (this.busy) await new Promise(r => setTimeout(r, 50)); else ok = await this.take(this.next(), this.full);
    this.walking = false; if (!ok && this.full) this.name = 'light'; if (ok && this.full && !asked) write('full'); return ok; // full is remembered only when all of it is here
  },
  // by itself. ms: the mean of the last 45 pictures; still: does the visitor stand still?  After three short lots one step up; if after it they get long, back by that step, and no more in this visit
  weigh(ms, still) {
    if (!this.grows || this.busy) return;
    if (this.watch && ms > 21) { this.grows = false; write(null); if (!this.last.once) this.take(this.last, false); return; }
    if (this.watch) { if (!--this.watch && this.steps.every(s => s.full)) { Object.assign(this, { name: 'full', grows: false }); write('copes'); this.done?.(); } return; }
    this.short = ms < 18.5 ? this.short + 1 : 0; const step = this.steps.find(s => !s.full && (still || !s.still) && !(s.kb[1] && dear())); if (this.short < 3 || !step) return;
    Object.assign(this, { short: 0, last: step }); this.take(step, true).then(ok => ok ? this.watch = 2 : this.grows = false);
  },
  forget() { if (read() === 'copes') write(null); },                                                  // it did not cope after all
};

export const hall = full => new URL(`../tex/hall${full ? '' : '_half'}.hdr`, import.meta.url).href; // nothing can be drawn without this light: it is asked for before three.js is here
document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', crossOrigin: 'anonymous', href: hall(level.full) }));
