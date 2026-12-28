// Hands and feet: mouse, keys, fingers, and a body 1.65 m tall that follows the ground. Angles here are in radians, yaw clockwise from -z.
export const STEP = .75; // metres of a step
const BODY = .22, MOVES = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyC'];

export class Walker {
  // ground(x, z): height of the floor.  keep(x, z): the nearest allowed point.  posts: [{ x, z, r }], things one walks around; they can move.  actions: { KeyF: fn, ... }
  constructor(canvas, camera, o) {
    Object.assign(this, { canvas, camera, eye: 1.65, walk: 3.5, run: 7, roof: 45, posts: [], actions: {}, calm: false, ground: () => 0, keep: (x, z) => [x, z], onenter() { }, onleave() { }, ontap() { }, grab() { }, onhand() { }, onescape() { }, onhold() { } }, o); // onhand: any key, click or touch
    Object.assign(this, { x: 0, z: 0, yaw: 0, pitch: 0, air: 0, v: [0, 0, 0], keys: new Set(), stick: null, look: null, flying: false, inside: false }); camera.rotation.order = 'YXZ';
    const on = (t, k, f) => t.addEventListener(k, f, { passive: false });
    on(canvas, 'pointerdown', e => this.down(e)); on(canvas, 'pointermove', e => this.move(e)); for (const k of ['pointerup', 'pointercancel']) on(canvas, k, e => this.up(e, k === 'pointercancel'));
    on(canvas, 'contextmenu', e => e.preventDefault()); on(window, 'blur', () => this.letGo());
    on(document, 'pointerlockchange', () => { if (!this.held && this.wasHeld) this.leave(); this.wasHeld = this.held; this.onhold(); });
    on(window, 'keydown', e => this.press(e)); on(window, 'keyup', e => this.keys.delete(e.code));
  }
  get held() { return document.pointerLockElement === this.canvas; }
  enter() { if (!this.inside) { this.inside = true; this.onenter(); } }
  take(mouse) { this.enter(); this.canvas.focus({ preventScroll: true }); if (mouse) this.canvas.requestPointerLock?.()?.catch?.(() => { }); }
  leave() { if (!this.inside) return; this.inside = false; this.letGo(); this.onleave(); }  // Esc: the mouse is free again
  letGo() { this.keys.clear(); this.stick = this.look = this.thing = null; }
  stand({ x = 0, z = 0, y, yaw = 0, pitch = 0 }) { Object.assign(this, { x, z, yaw: yaw * Math.PI / 180, pitch: pitch * Math.PI / 180, v: [0, 0, 0], air: 0 }); if (y !== undefined) { this.flying = true; this.air = y - this.ground(x, z) - this.eye; } this.place(); }

  press(e) {
    if ((e.ctrlKey || e.metaKey || e.altKey) && !e.getModifierState('AltGraph')) return;           // a shortcut of the browser
    if (e.target.closest?.('button, a, input') && /^(Space|Enter)$/.test(e.code)) return;          // Tab and Enter keep working on the page
    if (e.code === 'Escape') { if (!this.onescape()) this.leave(); return; } this.onhand(e.code);
    if (!this.inside && /^(Space|Enter)$/.test(e.code)) { e.preventDefault(); return this.enter(); } if (!MOVES.includes(e.code) && !this.actions[e.code]) return;
    if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); this.enter(); this.keys.add(e.code);
    if (e.code === 'Space') this.flying = true; if (!e.repeat || e.code.startsWith('Bracket')) this.actions[e.code]?.();
  }

  // Fingers: the left thumb walks, any other finger looks; a thing under the finger comes first. Mouse: a click takes it, and without that dragging looks around.
  down(e) {
    const woke = this.onhand(), first = !this.inside || woke, touch = e.pointerType === 'touch'; this.enter(); this.canvas.focus({ preventScroll: true }); try { this.canvas.setPointerCapture(e.pointerId); } catch { }
    const p = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0, at: e.timeStamp, first }, thing = !first && !this.look && this.grab(...this.spot(e), touch) || null; // a thing of the place taken by the hand: { move(dx, dy), drop() }
    if (touch && !thing && !this.stick && e.clientX < innerWidth * .45 && e.clientY > innerHeight * (innerWidth > innerHeight ? .3 : .5)) { this.stick = { ...p, dx: 0, dy: 0 }; return; }
    if (!this.look) { this.look = p; this.thing = thing; }
  }
  move(e) {
    if (this.stick?.id === e.pointerId) { const s = this.stick; s.dx = (e.clientX - s.x0) / 52; s.dy = (e.clientY - s.y0) / 52; return; }
    const l = this.look?.id === e.pointerId ? this.look : null; if (!this.held && !l) return;
    const dx = this.held ? e.movementX : e.clientX - l.x, dy = this.held ? e.movementY : e.clientY - l.y; if (Math.abs(dx) + Math.abs(dy) > 400) return; // some mice jump
    if (l) { l.far += Math.abs(dx) + Math.abs(dy); l.x = e.clientX; l.y = e.clientY; }
    if (this.thing) return this.thing.move(dx, dy); const k = this.held ? .0021 : .0045; this.turn(dx * k, -dy * k);
  }
  up(e, lost) {
    if (this.stick?.id === e.pointerId) { this.stick = null; return; } const l = this.look; if (l?.id !== e.pointerId) return; this.look = null;
    const { thing } = this; this.thing = null; thing?.drop?.(); if (lost || l.far > (thing ? 2 : 9) || e.timeStamp - l.at > 400) return;
    if (e.pointerType === 'mouse' && !this.held) this.canvas.requestPointerLock?.()?.catch?.(() => { }); if (!l.first) this.ontap(...this.spot(e));
  }
  spot(e) { return this.held ? [0, 0] : [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; } // -1 to 1, as the camera wants it
  turn(a, b) { this.yaw += a; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + b)); }

  step(dt) {
    const on = (...k) => +k.some(c => this.keys.has(c)), s = this.stick, arrows = on('ArrowRight') - on('ArrowLeft'), fast = on('ShiftLeft', 'ShiftRight') ? this.run : this.walk;
    let go = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') - (s?.dy || 0), side = on('KeyD') - on('KeyA') + (s?.dx || 0); if (this.held) side += arrows; else this.turn(arrows * 1.7 * dt, 0);
    const len = Math.hypot(go, side), v = Math.min(len * fast, s ? this.run : fast) / (len || 1), rise = this.flying ? Math.sin(this.pitch) : 0, flat = this.flying ? Math.cos(this.pitch) : 1; go *= v; side *= v;
    const want = [go * flat * Math.sin(this.yaw) + side * Math.cos(this.yaw), this.flying ? go * rise + (on('Space') - on('KeyC')) * fast : 0, side * Math.sin(this.yaw) - go * flat * Math.cos(this.yaw)];
    const a = this.calm ? 1 : 1 - Math.exp(-dt / .09); this.v = this.v.map((o, i) => o + (want[i] - o) * a);
    const n = Math.max(1, Math.ceil(Math.hypot(this.v[0], this.v[2]) * dt / .12)); for (let i = 0; i < n; i++) this.go(this.v[0] * dt / n, this.v[2] * dt / n);
    if (this.flying) { this.air += this.v[1] * dt; if (this.air < 0) { this.air = 0; if (on('KeyC')) this.flying = false; } } else this.air = this.calm || this.air < .002 ? 0 : Math.max(this.air - 11 * dt, this.air * Math.exp(-dt / .3));
    this.place();
  }
  // one small step on the ground: uphill the same pace covers less way, and around a post one goes on at the same pace. A post that comes by itself (the bob) puts aside who stands in its way
  go(dx, dz) {
    const foot = this.ground(this.x, this.z), d = Math.hypot(dx, dz); let x = this.x + dx, z = this.z + dz;
    if (!this.flying) {
      const f = d && 1 / Math.hypot(1, (this.ground(x, z) - foot) / d); x = this.x + dx * f; z = this.z + dz * f;
      for (const p of this.posts) {
        const r = p.r + BODY, ex = this.x - p.x, ez = this.z - p.z; if (Math.hypot(x - p.x, z - p.z) >= r) continue;
        const a = Math.atan2(ez, ex) + (ex * dz < ez * dx ? -1 : 1) * d * f / r; x = p.x + r * Math.cos(a); z = p.z + r * Math.sin(a);
      }
    }
    [x, z] = this.keep(x, z); if (this.flying) this.air += foot - this.ground(x, z); this.x = x; this.z = z;
  }
  place() {
    const g = this.ground(this.x, this.z); this.air = Math.max(0, Math.min(this.air, this.roof - g - this.eye));
    this.camera.position.set(this.x, g + this.eye + this.air, this.z); this.camera.rotation.set(this.pitch, -this.yaw, 0);
  }
}
