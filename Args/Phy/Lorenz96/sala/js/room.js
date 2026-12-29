// The room: puts the pieces together, draws them, and rests when nobody looks. A place is an object given to openRoom (see place.js).
import * as THREE from 'three';
import { loadRuns, DAYS, UNITS } from './data.js';
import { Clock } from './clock.js';
import { Crowns } from './crowns.js';
import { Land } from './land.js';
import { Butterfly } from './butterfly.js';
import { Walker, STEP } from './walker.js';
import { Beats } from './beats.js';
import { pixel } from './threads.js';
import { breath, level, rest } from './level.js';
import { word, say, saying, number, span, listeners, door } from '../words.js';
export { THREE };

// Metres. The visitor stands at 0, 0 and looks to -z; x is to the right, z behind. Angles in degrees, yaw clockwise from -z.
export const PLAN = {
  start: { x: 0, z: 0, yaw: 0, pitch: 0 },
  startTall: { x: 0, z: 12, yaw: 0, pitch: 0 },                             // on a tall window (a phone) farther back, so that both front crowns are in sight
  crowns: [
    { run: 'physical', x: -7, z: -20 },                                     // front left: the truth
    { run: 'mlp_next', x: 7, z: -20, copy: { paint: '#ff9f43' } },          // front right: the network that explodes
    { run: 'cnn_tendency', x: -15, z: 13, copy: { paint: '#b278ff' } },     // back left: the network that holds
  ],
  land: { x: 13.5, z: 13.5, heading: 135 },                                 // back right: the landscape of time, t = 0 at 19 m from the centre
  portal: { x: 6, z: 6, yaw: 135 },
  butterfly: { x: 0, y: 22, z: -3 },
  floor: 38,                                                                // one walks up to here, and on all the landscape
};

// The six pictures. t: the instant.  Where: x, z (y: height of the eyes, if not standing) or land: [station, time].  Then yaw, pitch and, if needed, field.
export const VIEWS = {
  1: { name: 'entrance', t: 1 },
  2: { name: 'inside', t: 2.35, x: -16.2, z: 13.7, yaw: 66, pitch: 0 },      // on the left the two still agree, on the right they have parted
  3: { name: 'time', t: 2, land: [34, 1.2], yaw: 135, pitch: -8 },           // from a crest: the whole line of the present is in sight
  4: { name: 'above', t: 2.2, x: 0, z: 0, yaw: 0, pitch: 80 },
  5: { name: 'far', t: 2.35, x: -42, y: 19, z: -42, yaw: 135, pitch: -9.5 },
  6: { name: 'phone', t: 1 },
};

const HOOKS = ['about', 'build', 'late', 'update', 'tap', 'grab', 'draw', 'map', 'tour'], el = id => document.getElementById(id), rad = a => a * Math.PI / 180;

export async function openRoom(place = {}) {
  try { return await open(place); } catch (e) { console.error(e); door.shut(e?.says || (e?.type === 'error' || e?.response || /fetch|load failed|network/i.test(e?.message) ? 'lost' : 'broken')); }
}

async function open(place) {
  const ask = new URLSearchParams(location.search), view = +ask.get('view') || 0, phone = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = el('place'), body = document.body.classList, full = ask.has('full'); body.toggle('still', !!view); body.toggle('phone', phone);
  const context = canvas.getContext('webgl2', { antialias: true, stencil: true, powerPreference: 'high-performance' }), renderer = context && new THREE.WebGLRenderer({ canvas, context, antialias: true }); if (renderer) renderer.debug.checkShaderErrors = !!view; // to ask the card about every program costs time: only the tests do

  place = Object.fromEntries(Object.entries(place).map(([k, v]) => [k, typeof v === 'function' && !HOOKS.includes(k) ? v({ phone, full, drawn: !!renderer }) : v])); // looks can depend on the device, and are not fetched where nothing can be drawn
  const runs = await loadRuns(), plan = { ...PLAN, ...place.plan }, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .06, 700);
  const clock = new Clock({ seconds: +ask.get('seconds') || place.seconds }), crowns = new Crowns(runs, { list: plan.crowns, ...place.crowns });
  const land = new Land(runs, { ...plan.land, fine: phone ? 2 : 4, every: phone ? 2 : 1, ...place.land }), butterfly = new Butterfly({ ...plan.butterfly, points: phone ? 800 : 2500, ...place.butterfly });
  const beats = new Beats(runs, crowns, place.sound), room = { THREE, scene, camera, renderer, runs, plan, clock, crowns, land, butterfly, beats, phone, calm, still: !!view, full, say, sharp: 1, dots: level.full ? 2 : 1.5 }; scene.add(crowns, land, butterfly); window.__room = room;

  // for who cannot see: what is here, with the numbers of these runs
  let read = 0; const about = () => { read = clock.seconds; el('about').textContent = word('about', Object.fromEntries(Object.entries({ seconds: clock.seconds, end: UNITS * DAYS, plates: Math.round(land.long / land.dq) + 1, ...place.about?.(room), ...Object.fromEntries(Object.keys(runs).filter(n => runs[n].v && n !== 'physical').map(n => [n, DAYS * runs.leaves(n)])) }).map(([k, v]) => [k, number(v)]).concat([['ring', !!room.ring]]))); };
  about(); listeners.add(room.about = about); if (!renderer) return flat(room, place);

  // one walks on the round floor and on the landscape; at the edge one slides along it
  const keep = (x, z) => { const r = Math.hypot(x, z), R = plan.floor; if (r <= R) return [x, z]; const l = land.inside(x, z); return Math.hypot(l[0] - x, l[1] - z) < r - R ? l : [x * R / r, z * R / r]; };
  const ray = (x, y) => { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), camera); return r; }, spot = new THREE.Vector3();
  room.off = (point, x, y) => { spot.copy(point).project(camera); return Math.abs(spot.z) > 1 ? Infinity : Math.hypot((spot.x - x) * innerWidth, (spot.y - y) * innerHeight) / 2; }; // how many pixels a point of the place is from a spot of the window
  const taken = (x, y, wide) => map?.on ? null : place.grab?.(room, ray(x, y), { x, y, wide }); // wide: how far from the spot, in pixels, a thing can still be taken

  const sound = async on => { const before = beats.on; await beats.listen(on); if (!beats.on && (on ?? !before)) line('deaf', 5); history.replaceState({ sound: beats.on }, ''); show(); }; // remembered in this visit only
  const actions = {
    KeyF: () => { walker.flying = !walker.flying; show(); }, KeyP: () => { clock.pause(); show(); }, KeyR: () => { clock.restart(); show(); }, KeyB: () => sound(), KeyO: () => { map?.toggle(); show(); }, KeyT: () => { tour?.toggle(); show(); },
    ...Object.fromEntries(Object.entries(place.keys || {}).map(([k, f]) => [k, () => f(room)])),
  };
  let map = null, tour = null; // the plan of the place and the walk by itself, given by the place
  const walker = room.walker = new Walker(canvas, camera, {
    calm, keep, posts: crowns.posts(), actions, ground: (x, z) => land.height(x, z), ...place.body,
    onenter() { if (!clock.started) { clock.start(); if (calm) clock.pause(true); } clock.away = false; from = [walker.x, walker.z]; if (history.state?.sound && !beats.on) sound(true); show(); },
    onleave() { clock.away = true; tour?.stop(); map?.toggle(false); show(); }, onhold: () => show(),
    onhand(key) { beats.wake(); if (!tour?.on || key === 'KeyT') return false; tour.stop(); return true; }, onescape() { if (!map?.on && !tour?.on) return false; tour?.stop(); map?.toggle(false); show(); return true; },
    ontap(x, y) { if (map?.on) { map.toggle(false); return show(); } const r = ray(x, y); if (place.tap?.(room, r)) return; const c = butterfly.aim(r.ray); if (c) butterfly.launch(c); }, // the hand lets a drop fall into the butterfly
    grab(x, y, finger) { const t = taken(x, y, finger ? 40 : 14); if (t) told.add('bob'); return t; },
  });

  // what is written, and which words are on
  const show = () => {
    for (const [name, on] of Object.entries({ inside: walker.inside, held: walker.held, stopped: clock.paused, mapped: !!map?.on, touring: !!tour?.on })) body.toggle(name, on); if (tour?.on || map?.on) body.remove('can');
    for (const [id, on] of Object.entries({ sound: beats.on, pause: clock.paused, fly: walker.flying, map: !!map?.on, tour: !!tour?.on })) el(id).setAttribute('aria-pressed', on);
    el('enter').hidden = walker.inside; el('enter').textContent = word(clock.started ? 'again' : 'enter');
    if (!walker.inside || map?.on) saying() === 'deaf' || say(); else if (clock.paused && !tour?.on) line('still'); else if (saying() === 'still') say(); // the map needs no words
  };
  listeners.add(show);
  // the few lines of the beginning: one at a time, each only if it is still needed
  const told = new Set(), line = (key, seconds = Infinity, ...v) => { told.add(key); say(key, ...v); until = performance.now() + 1000 * seconds; }; let until = Infinity, from = [0, 0], aimed = 0, ticks = 0;
  const lines = now => {
    if (/^(to(Full|Light)|lost)$/.test(saying()) && now > until) say(); const missing = walker.inside && !map?.on && room.ring?.missing();
    if (missing && saying() !== 'side') line('side'); else if (!missing && saying() === 'side' || !room.ring?.inside && !tour?.on && /^(hands|neighbours|first)$/.test(saying())) say(); // each thing is explained where it is
    if (tour?.on) told.add(saying()); if (!walker.inside || tour?.on || map?.on || ++ticks % 6) return; const steps = Math.hypot(walker.x - from[0], walker.z - from[1]) > 1.2, aim = walker.held && !!taken(0, 0, 14); body.toggle('can', aim); aimed = aim ? aimed + 1 : 0;
    const seen = room.ring?.inside && saying() !== 'still' && room.ring.before(); if (seen && !told.has(seen)) return line(seen, 9); // what one stands before explains itself at once, whatever was being said
    if (saying() === 'walk' && steps) until = Math.min(until, now + 700); if (saying()) { if (now > until) say(); return; }
    if (room.ring?.inside) { if (!told.has('hands')) line('hands', 9); return; }
    if (!told.has('ground') && !walker.flying) { const [s, q] = land.local(walker.x, walker.z); if (s > 0 && s < land.wide && q > 0 && q < land.long) return line('ground', 9, () => span(DAYS * STEP / land.unit)); }
    if (!told.has('blue')) line('blue', 8); else if (!told.has('walk') && !steps) line('walk', 14); else if (!told.has('bob') && (aimed > 3 || phone && taken(0, 0, innerWidth * .45))) line('bob', 8);
  };
  // with the mouse free, the words leave when it rests; on the walk by itself, a decided move of the mouse is a hand
  let moved = 0, push = 0; addEventListener('pointermove', e => {
    const now = performance.now(); if (now - moved > 400) push = 0; moved = now; push += Math.abs(e.movementX) + Math.abs(e.movementY); if (walker.held && push > 60 && walker.onhand()) show();
    if (!phone && !walker.held && !walker.look && e.target === canvas) body.toggle('can', walker.inside && !!taken(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 14));
  });
  for (const [id, key] of Object.entries({ sound: 'KeyB', pause: 'KeyP', fly: 'KeyF', map: 'KeyO', tour: 'KeyT' })) el(id).onclick = e => { walker.onhand(key); if (id !== 'sound') walker.take(e.detail && !phone && id !== 'tour'); actions[key](); if (e.detail) canvas.focus({ preventScroll: true }); };
  el('enter').onclick = e => walker.take(e.detail && !phone);
  // light or full: what one stands before changes, a piece at a time, and nothing else. What it weighs is said once, when it is asked for
  const choices = document.querySelectorAll('[data-level]'), mark = level.done = () => { for (const b of choices) { const on = b.dataset.level === level.name; b.setAttribute('aria-pressed', on); b.setAttribute('aria-busy', on && !!level.walking); } }; // busy: its pieces are still coming
  for (const b of choices) b.onclick = async e => { const name = b.dataset.level, full = name === 'full'; if (e.detail) canvas.focus({ preventScroll: true }); line(full ? 'toFull' : 'toLight', 7, full ? level.more : level.less); const done = level.choose(name); mark(); if (!await done) line('lost', 7); mark(); };
  mark();

  // the field is 70 degrees wide; on a tall window it is limited in height
  let field = 70;
  const fit = () => {
    const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dense() * room.sharp); renderer.setSize(w, h, false); camera.aspect = w / h; map?.fit();
    camera.fov = 2 / rad(1) * Math.atan(Math.max(Math.tan(rad(21)), Math.min(Math.tan(rad(field / 2)) * h / w, Math.tan(rad(42))))); camera.updateProjectionMatrix();
    pixel.value = 2 * Math.tan(rad(camera.fov / 2)) / renderer.getDrawingBufferSize(new THREE.Vector2()).y;
  };
  // Fewer pixels when frames get slow. If that does not help (the processor is the slow one) they come back at once, otherwise when things are calm again.
  const paint = () => place.draw ? place.draw(room) : renderer.render(scene, camera); // draw(room): a place that needs more than one picture draws itself
  const dense = () => Math.min(devicePixelRatio, room.dots); let sum = 0, n = -60, calmly = 0, wait = 8, hold = 0, pause = 20, tried = 0, before = null; // read every time: the page can be made larger, or go to another screen
  const sharpen = s => { room.sharp = s; fit(); };
  level.step({ kb: [0, 0], still: true, load: async full => () => { room.dots = full ? 2 : 1.5; fit(); } });
  const working = () => level.busy || !room.whole || room.ring?.coming && !room.ring.there, still = () => !walker.keys.size && !walker.stick && !walker.look && !tour?.on && performance.now() - moved > 400;
  const weigh = dt => { // looks at 45 frames at a time, at 15 after a try; not while something is being built, nor in the second after it
    if (working()) { n = -60; sum = 0; return; } if (dt > .2 || ++n < 1) return; sum += dt; if (n < (tried ? 15 : 45)) return; const ms = 1000 * sum / n, old = before, was = tried, least = Math.max(.5, .6 / dense()); sum = n = tried = 0; before = null; hold--; if (room.sharp === 1) level.weigh(ms, still()); if (level.busy) return;
    if (was && ms >= 18) { wait *= 4; calmly = 0; return sharpen(was); } // too much: back at once, and the next try much later
    if (old && ms > old.ms * .93) { hold = pause; pause *= 2; return sharpen(old.sharp); }
    if (ms >= 18) calmly = 0; else if (room.sharp < 1 && ++calmly > wait) { calmly = 0; tried = room.sharp; return sharpen(room.sharp > .76 ? 1 : room.sharp / .8); }
    if (ms > 24 && hold < 1 && room.sharp > least) { level.forget(); before = { ms, sharp: room.sharp }; sharpen(Math.max(least, room.sharp * Math.max(.6, Math.min(.85, Math.sqrt(16 / ms))))); }
  };
  const update = dt => { crowns.update(clock); land.update(clock); butterfly.update(clock); butterfly.look(walker.held && walker.pitch > .35 ? ray(0, 0).ray : null); place.update?.(room, dt); };
  const stick = el('stick'), thumb = stick.firstElementChild;
  let resting = true; const thumbs = () => { const s = walker.stick; if (!phone || !s && resting) return; resting = !s; stick.classList.toggle('on', !resting); stick.style.transform = s ? `translate(${s.x0 - stick.offsetLeft - 56}px, ${s.y0 - stick.offsetTop - 56}px)` : ''; thumb.style.transform = s ? `translate(${Math.max(-1, Math.min(1, s.dx)) * 40}px, ${Math.max(-1, Math.min(1, s.dy)) * 40}px)` : ''; };

  // The first drawing of a thing takes time, and should not come when one turns the head: in every picture one more is drawn, even if nobody looks at it, until all have been
  const waiting = [], wake = things => waiting.push(...things.filter(o => o.geometry && o.frustumCulled)), paintOneMore = () => { const o = waiting.pop(); if (o) o.frustumCulled = false; paint(); if (o) o.frustumCulled = true; };
  let raf = 0, last = 0, lit = 0, seen = false, bright = 1, flew = false, pace = 0; // seen: have the pictures of the surfaces arrived?
  const dawn = dt => { const to = !seen ? .5 : room.whole ? 1 : room.walls?.visible ? .7 : .5; lit = calm ? +!!(seen && room.whole) : Math.max(lit, Math.min(to, lit + dt / 2.6)); const u = lit; renderer.toneMappingExposure = bright * u ** 3; room.lit = u; }; // the eye gets used to the dark: first the lamp, then what it lights, as soon as its surfaces are here
  const frame = now => {
    raf = requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.25, (now - last) / 1000)), begun = performance.now(); last = now; if (room.lit < 1) dawn(dt); weigh(dt); level.frame(renderer); // before the picture is drawn: a new sharpness wipes it
    clock.tick(dt); if (tour?.on) tour.step(dt); else if (walker.inside) walker.step(dt); update(dt); beats.frame(clock, walker, now); thumbs(); lines(now);
    if (flew !== walker.flying) { flew = walker.flying; show(); } if (pace !== clock.seconds) pace = clock.seconds; else if (pace !== read) about(); // a new pace, once it is there: the pendulum has another length
    body.toggle('day', !!room.ring?.inside); body.toggle('resting', !phone && walker.inside && !walker.held && now - moved > 2500); paintOneMore(); if (map?.on) map.draw(); level.spent(performance.now() - begun);
  };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };

  await place.build?.(room); about(); fit(); bright = renderer.toneMappingExposure;
  const stand = v => { if (v.land) { const [x, , z] = land.point(...v.land); v = { ...v, x, z }; } walker.stand(v); }, first = innerWidth < innerHeight && plan.startTall || plan.start;
  if (view) { const v = { ...first, ...VIEWS[view] }; clock.set(+(ask.get('t') ?? v.t)); stand(v); } else stand(first);
  const surfaces = async () => { for (const p of room.pictures || []) { (await p)(renderer); if (!view) await rest(); } seen = true; }; if (view) await surfaces();
  // A browser that comes for the first time has to translate every material for its card: first the lamp alone; the rest is made and translated while the eye still gets used to the dark, and comes one thing after the other.
  const all = roots => roots.flatMap(o => [o, ...all(o.children)]), learn = things => renderer.compileAsync({ traverse: f => things.forEach(f), traverseVisible() { } }, camera, scene);
  let shown = Promise.resolve(); const bring = async o => { o.parent || scene.add(o); if (view) return; o.visible = false; await breath(); const ready = learn(all([o])); shown = shown.then(() => ready).then(() => { o.visible = true; wake(all([o])); return rest(); }); }; // the card works on all of them together
  if (view) await place.late?.(room, bring); update(0); await learn(all([scene])); paint(); door.waiting = false;

  if (view) { // a still picture: the clock does not run, no words, no controls
    const draw = () => { fit(); update(0); paint(); }; draw(); room.pose = v => { if (v.t !== undefined) clock.set(v.t); field = v.field || 70; stand(v); draw(); }; // to try other points of view
    addEventListener('resize', draw); body.add('open');
    requestAnimationFrame(() => { draw(); requestAnimationFrame(() => window.__ready = true); }); return room;
  }
  map = place.map ? room.map = new place.map(room) : null; tour = place.tour ? room.tour = new place.tour(room, show) : null;
  addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { clock.away = document.hidden || !walker.inside; beats.sleep(document.hidden); document.hidden ? stop() : go(); });
  let patience = 0; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); beats.sleep(true); say('card'); patience = setTimeout(() => door.shut('gone'), 12000); });
  canvas.addEventListener('webglcontextrestored', () => { clearTimeout(patience); body.remove('shut'); say(); show(); beats.sleep(false); fit(); go(); });
  room.lit = 0; dawn(0); const skin = surfaces().catch(e => { console.error(e); stop(); door.shut('lost'); }); body.remove('shut', 'waiting'); body.add('open'); say(); show(); if (door.asked) walker.take(!phone); go(); requestAnimationFrame(() => window.__ready = true);
  wake(all([scene])); await place.late?.(room, bring); await shown; await skin; room.whole = true; level.dark = false; return room;
}

// no 3D here: the plan of the place alone, with time running on it
async function flat(room, place) {
  const { clock, crowns, land, butterfly, calm } = room, body = document.body.classList, map = room.map = new place.map(room), still = el('pause'); let last = performance.now();
  still.onclick = () => { clock.pause(); still.setAttribute('aria-pressed', clock.paused); }; addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) still.onclick(); }); door.waiting = false; body.remove('shut', 'waiting'); body.add('flat', 'open', 'mapped'); room.runs.more().then(room.about, () => { }); say('flat'); clock.start(); if (calm) still.onclick();
  const frame = now => { requestAnimationFrame(frame); clock.tick(Math.min(.25, Math.max(0, now - last) / 1000)); last = now; crowns.update(clock); land.update(clock); butterfly.update(clock); map.draw(); };
  map.toggle(true); listeners.add(() => map.fit()); addEventListener('resize', () => map.fit()); requestAnimationFrame(frame); window.__ready = true; return room;
}
