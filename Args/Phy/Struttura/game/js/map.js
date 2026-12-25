// The map is the index written by hand on the last page of the notebook.
// One line is one level. The rings drawn in red pen around the page numbers are the orbits; whoever plays is the electron.
// A finished line comes back as real paper.
const SVG = "http://www.w3.org/2000/svg";
const LEFT = 118, RIGHT = 22, TURN = Math.PI * 2;

export function createSheet({ data, stage, isDone, isUnlocked, name, onPick, onTravel }) {
  const M = data.map, L = data.lessons, W = M.w + LEFT + RIGHT;
  const $ = s => stage.querySelector(s);
  const sheet = $("#sheet"), paper = $("#mapPaper"), side = $("#mapSide"), pen = $("#mapPen"), layer = $("#nodeLayer"), orbit = $("#mapOrbit"), electron = $("#mapElectron");
  const still = matchMedia("(prefers-reduced-motion: reduce)"), coarse = matchMedia("(pointer: coarse)");
  const pc = v => v.toFixed(4) + "%", X = x => pc((x + LEFT) / W * 100), Y = y => pc((y - M.y0) / M.h * 100), w = v => pc(v / W * 100), h = v => pc(v / M.h * 100);
  const cut = L.map((l, i) => i ? (L[i - 1].row + l.row) / 2 : M.first).concat(M.last); // the paper is cut half way between two lines
  const svg = (tag, attrs) => { const e = document.createElementNS(SVG, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); pen.append(e); return e; };

  // ---------- the red pen, from one ring to the next ----------
  const on = (r, t) => [r[0] + r[2] * Math.cos(t), r[1] + r[3] * Math.sin(t)];
  const angle = (r, p) => Math.atan2((p[1] - r[1]) / r[3], (p[0] - r[0]) / r[2]);
  const edge = (r, p) => on(r, angle(r, p));
  const segs = L.slice(1).map((l, i) => {
    const a = L[i].ring, b = l.ring, p = edge(a, b), q = edge(b, a), dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
    const touch = dx * (b[0] - a[0]) + dy * (b[1] - a[1]) <= 0 || len < 8, bend = (i % 2 ? 1 : -1) * Math.min(24, len * .15);
    const c = [p[0] + dx * .32 - dy / len * bend, p[1] + dy * .32 + dx / len * bend], d = [p[0] + dx * .7 - dy / len * bend * .4, p[1] + dy * .7 + dx / len * bend * .4];
    const path = touch ? null : svg("path", { d: `M${p} C${c} ${d} ${q}` });
    return { p, c, d, q, path };
  });

  // ---------- what never changes: titles in the margin, marks, lines ----------
  pen.setAttribute("viewBox", `${-LEFT} ${M.y0} ${W} ${M.h}`);
  $("#mapImage").style.cssText = `left:${X(0)};width:${w(M.w)}`;
  paper.style.cssText = `left:${X(0)};width:${w(M.w - 8)}`;
  for (const l of L) if (l.boss || l.stat) svg("ellipse", { class: l.boss ? "boss" : "stat", cx: l.ring[0], cy: l.ring[1], rx: l.ring[2] + 7, ry: l.ring[3] + 6 });
  const label = (cls, x, wide, range, color) => { const e = document.createElement("span"), a = cut[range[0] - 1], b = cut[range[1]]; e.className = cls; e.append(document.createElement("b")); e.style.cssText = `left:${X(x)};width:${w(wide)};top:${Y(a + 5)};height:${h(b - a - 10)};--c:${color}`; side.append(e); return e; };
  const titles = Object.values(data.worlds).map(o => ({ o, e: label("worldName", -112, 46, o.range, o.ink || o.color) }));
  const parts = data.blocks.map(o => ({ o, e: label("blockName", -58, 40, o.range, (x => x.ink || x.color)(Object.values(data.worlds).find(x => x.range[0] <= o.range[0] && x.range[1] >= o.range[1]))) }));
  const nodes = L.map((l, i) => {
    const b = document.createElement("button"), hit = document.createElement("i"), a = cut[i], tall = cut[i + 1] - a, r = l.ring;
    b.type = "button"; b.className = "node"; b.dataset.id = l.id; b.tabIndex = -1;
    b.style.cssText = `left:${X(0)};width:${w(M.w)};top:${Y(a)};height:${h(tall)}`;
    hit.style.cssText = `left:${pc((r[0] - r[2] - 8) / M.w * 100)};width:${pc((r[2] * 2 + 16) / M.w * 100)};top:${pc((r[1] - r[3] - 5 - a) / tall * 100)};height:${pc((r[3] * 2 + 10) / tall * 100)}`;
    b.append(hit); b.addEventListener("click", () => onPick(l.id)); layer.append(b); return b;
  });

  // ---------- paper ----------
  function strip(i, j) { // lines i..j of the photo, in one piece
    const e = document.createElement("div"), a = cut[i], tall = cut[j + 1] - a;
    e.className = "strip";
    e.style.cssText = `top:${Y(a)};height:${h(tall)};background-image:url("${M.paper}");background-size:${pc(M.w / (M.w - 8) * 100)} ${pc(M.paperH / tall * 100)};background-position:0 ${pc(a / (M.paperH - tall) * 100)}`;
    return e;
  }
  function refresh(fresh = 0) { // fresh: the level finished just now, its line develops in front of you
    const done = L.map(l => isDone(l.id)), out = [];
    for (let i = 0; i < L.length; i++) if (done[i] && L[i].id !== fresh) { let j = i; while (done[j + 1] && L[j + 1].id !== fresh) j++; out.push(strip(i, j)); i = j; }
    paper.replaceChildren(...out);
    if (fresh && done[fresh - 1]) { const e = strip(fresh - 1, fresh - 1); e.classList.add("fresh"); paper.append(e); }
    L.forEach((l, i) => {
      const b = nodes[i], open = isUnlocked(l.id);
      b.classList.toggle("done", done[i]); b.classList.toggle("locked", !open);
      b.setAttribute("aria-label", name(l));
      const p = segs[i]?.path; if (!p) return;
      if (done[i] && l.id === fresh) p.setAttribute("pathLength", 100); else p.removeAttribute("pathLength");
      p.setAttribute("class", done[i] ? (l.id === fresh ? "walked fresh" : "walked") : open ? "next" : "ahead");
    });
  }
  function words(lang) { titles.forEach(t => { t.e.firstChild.textContent = t.o.title; }); parts.forEach(t => { t.e.firstChild.textContent = t.o[lang]; }); }

  // ---------- size: the whole width on a computer, a line as tall as a finger on a phone ----------
  let z = 1, view = { w: 0, h: 0, top: 0, low: 0 };
  function resize(top = view.top, low = view.low) {
    const sw = stage.clientWidth, sh = stage.clientHeight; if (!sw) return;
    z = Math.min(1.32, Math.max(coarse.matches ? 1.04 : .84, sw / W));
    view = { w: sw, h: sh, top, low };
    const wide = W * z;
    sheet.style.width = wide + "px"; sheet.style.height = M.h * z + "px"; sheet.style.setProperty("--z", z.toFixed(3));
    sheet.style.margin = `${top + 14}px 0 ${low + 26}px ${Math.max(0, (sw - wide) / 2)}px`; sheet.style.setProperty("--top", top + 26 + "px");
    place(); cam.on = true; cam.jump = true;
  }

  // ---------- the electron ----------
  let sel = 1, at = 1, turn = 0, trip = null, pos = on(L[0].ring, 0), last = 0;
  const trail = Array.from({ length: 7 }, (_, i) => { const e = document.createElement("i"); e.className = "ghost"; e.style.opacity = (.5 - i * .065).toFixed(2); electron.before(e); return e; }), past = [];
  const px = p => `translate(${((p[0] + LEFT) * z).toFixed(1)}px,${((p[1] - M.y0) * z).toFixed(1)}px)`;
  function place() { const r = L[sel - 1].ring; orbit.style.cssText = `width:${r[2] * 2 * z}px;height:${r[3] * 2 * z}px;transform:${px([r[0] - r[2], r[1] - r[3]])}`; }
  function route(from, to) {
    const pts = [pos], dir = Math.sign(to - from); let t = trip ? angle(L[from - 1].ring, pos) : turn;
    for (let i = from; i !== to; i += dir) {
      const s = segs[Math.min(i, i + dir) - 1], r = L[i - 1].ring, [p, c, d, q] = dir > 0 ? [s.p, s.c, s.d, s.q] : [s.q, s.d, s.c, s.p];
      let swing = ((angle(r, p) - t) % TURN + TURN) % TURN; if (swing > Math.PI) swing -= TURN;
      const n = Math.max(1, Math.ceil(Math.abs(swing) / .3)); for (let k = 1; k <= n; k++) pts.push(on(r, t + swing * k / n));
      for (let k = 1; k <= 14; k++) { const u = k / 14, v = 1 - u; pts.push([0, 1].map(j => v * v * v * p[j] + 3 * v * v * u * c[j] + 3 * v * u * u * d[j] + u * u * u * q[j])); }
      t = angle(L[i + dir - 1].ring, q);
    }
    const len = [0]; for (let k = 1; k < pts.length; k++) len.push(len[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    return { from, to, dir, pts, len, end: t, total: len[len.length - 1] };
  }
  function along(r, e) { const s = e * r.total; let k = 1; while (k < r.len.length - 1 && r.len[k] < s) k++; const a = r.pts[k - 1], b = r.pts[k], f = Math.min(1, Math.max(0, (s - r.len[k - 1]) / (r.len[k] - r.len[k - 1] || 1))); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }

  // go to a level: an open one is reached along the pen, a locked one is only looked at
  function go(id, { jump = false, read = false } = {}) { // read: come in from the left, along the written line
    const old = nodes[sel - 1], now = nodes[id - 1], held = document.activeElement?.classList.contains("node");
    old.classList.remove("on"); old.removeAttribute("aria-current"); old.tabIndex = -1;
    now.classList.add("on"); now.setAttribute("aria-current", "step"); now.tabIndex = 0; if (held) now.focus({ preventScroll: true });
    sel = id; place();
    cam.on = true; cam.pace = 5.5; if (jump || still.matches) cam.jump = true; if (read && !still.matches) cam.pace = 1.9;
    if (!isUnlocked(id)) return;
    if (jump || still.matches || at === id && !trip) { trip = null; if (at !== id || jump) { at = id; turn = -2.2; pos = on(L[id - 1].ring, turn); past.length = 0; } onTravel(null); return; }
    const from = trip ? nearest() : at; if (from === id) { trip = null; at = id; turn = angle(L[id - 1].ring, pos); onTravel(null); return; }
    const r = route(from, id); at = id; trip = { ...r, at: performance.now(), ms: Math.min(2600, 460 + r.total * .95) };
  }
  function nearest() { let best = at, m = 1e9; for (const l of L) { const v = Math.hypot(l.ring[0] - pos[0], l.ring[1] - pos[1]); if (v < m) { m = v; best = l.id; } } return best; }

  // ---------- the camera: follows the electron until you move the sheet yourself ----------
  const cam = { on: true, jump: true, pace: 5.5, x: 0, y: 0 };
  const free = () => { cam.on = false; };
  stage.addEventListener("wheel", free, { passive: true }); stage.addEventListener("touchstart", free, { passive: true });
  let drag = null;
  stage.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button === 0) drag = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop, far: false }; });
  addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.far && Math.hypot(dx, dy) < 6) return; drag.far = true; free(); stage.classList.add("held"); stage.scrollLeft = drag.l - dx; stage.scrollTop = drag.t - dy; });
  addEventListener("pointerup", () => { if (drag?.far) { const stop = e => { e.stopPropagation(); e.preventDefault(); }; stage.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => stage.removeEventListener("click", stop, true), 60); } drag = null; stage.classList.remove("held"); });

  function frame(now) {
    const dt = Math.min(.25, (now - last) / 1000 || .016); last = now;
    if (trip) {
      const k = Math.min(1, (now - trip.at) / trip.ms), e = k * k * (3 - 2 * k); pos = along(trip, e); onTravel(trip, e);
      if (k === 1) { turn = trip.end; trip = null; onTravel(null); }
    } else if (!still.matches) { turn += dt * 2.4; pos = on(L[at - 1].ring, turn); }
    else pos = on(L[at - 1].ring, turn);
    past.unshift(pos); past.length = Math.min(past.length, trail.length * 2 + 1);
    electron.style.transform = px(pos); trail.forEach((e, i) => { e.style.transform = `${px(past[Math.min(past.length - 1, i * 2 + 2)])} scale(${(1 - i * .11).toFixed(2)})`; });
    if (!cam.on) return;
    const t = trip ? pos : L[sel - 1].ring, x = Math.max(0, Math.min(stage.scrollWidth - view.w, parseFloat(sheet.style.marginLeft) + (t[0] + LEFT) * z - view.w / 2)), y = Math.max(0, Math.min(stage.scrollHeight - view.h, view.top + 14 + (t[1] - M.y0) * z - view.top - (view.h - view.top - view.low) / 2));
    if (cam.jump) { cam.jump = false; cam.x = cam.pace < 5 ? 0 : x; cam.y = y; }
    else { if (Math.abs(cam.x - stage.scrollLeft) > 2 || Math.abs(cam.y - stage.scrollTop) > 2) { cam.x = stage.scrollLeft; cam.y = stage.scrollTop; } const k = 1 - Math.exp(-dt * cam.pace); cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k; }
    stage.scrollLeft = cam.x; stage.scrollTop = cam.y;
    if (!trip && Math.abs(x - cam.x) < .5 && Math.abs(y - cam.y) < .5) { cam.on = false; cam.pace = 5.5; }
  }

  return { refresh, words, resize, go, frame, warm: () => { new Image().src = M.paper; }, get selected() { return sel; }, get place() { return at; }, get travelling() { return !!trip; } };
}
