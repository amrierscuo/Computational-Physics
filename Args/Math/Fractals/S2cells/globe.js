(() => {
  "use strict";
  const $ = (id) => document.getElementById(id), { Cell } = window.S2Grid, still = matchMedia("(prefers-reduced-motion:reduce)").matches, DEG = Math.PI / 180, R2 = 6371.0088 ** 2;
  const xyz = ({ lat, lng }) => { const c = Math.cos(lat * DEG); return [c * Math.cos(lng * DEG), c * Math.sin(lng * DEG), Math.sin(lat * DEG)] };
  const place = (p) => ({ lat: Math.atan2(p[2], Math.hypot(p[0], p[1])) / DEG, lng: Math.atan2(p[1], p[0]) / DEG });
  const { unit, dot } = Voronoi, TOP = 17, ZOOM = .11, wide = (l) => Math.max(1, ZOOM * 2 ** l);

  // where we look from (lat, lng, enlargement) and where we are going
  let eye = { lat: 24, lng: 4, zoom: 1 }, goal = null, level = 2, spot = { lat: 41.9028, lng: 12.4964 }, voronoi = false, spin = !still, drag = null, before = 0, dirty = true, B;
  const basis = () => { const a = eye.lng * DEG, b = eye.lat * DEG, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); B = [[-sa, ca, 0], [-sb * ca, -sb * sa, cb], [cb * ca, cb * sa, sb]] };
  const view = (p) => [dot(B[0], p) * eye.zoom, dot(B[1], p) * eye.zoom, dot(B[2], p)];
  const back = (x, y) => { x /= eye.zoom; y /= eye.zoom; const k = x * x + y * y; if (k > 1) return null; const z = Math.sqrt(1 - k); return [0, 1, 2].map((i) => x * B[0][i] + y * B[1][i] + z * B[2][i]) };
  const fly = (to) => { goal = { lat: to.lat, lng: to.lng, zoom: to.zoom }; if (still) { eye = { ...goal }; goal = null } dirty = true };
  const shown = () => { const l = Math.log2(eye.zoom / ZOOM), t = Math.log2(wide(level) / ZOOM); return Math.abs(l - t) < .8 || voronoi ? level : Math.max(0, Math.min(TOP, Math.round(l))) };
  // a hand stops the flight: from there on the level is the one reached, not the one it was going to
  const halt = () => { const l = shown(); if (goal && l !== level) { level = l; say() } goal = null };

  // the ball: height of the land and its light, printed in the colours of an old globe
  const ball = $("earth"), gl = ball.getContext("webgl2", { antialias: false }); let paint = null;
  if (gl) {
    const make = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, "#version 300 es\n" + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); return h }, p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, "in vec2 a;out vec2 q;void main(){q=a;gl_Position=vec4(a,0.,1.);}"));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, `precision highp float;in vec2 q;out vec4 o;uniform mat3 M;uniform sampler2D T;uniform float Z;
    float up(vec2 e){return textureLod(T,vec2(e.x,e.y*.5),0.).r;}float down(vec2 e){return textureLod(T,vec2(e.x,.5+e.y*.5),0.).r;}
    float grain(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}
    void main(){float r=dot(q,q);if(r>1.){o=vec4(0.);return;}vec2 s=q/Z;vec3 n=vec3(s,sqrt(1.-dot(s,s)))*M;float z=sqrt(1.-r);
     vec2 e=vec2(atan(n.y,n.x)/6.2831853+.5,clamp(.5-asin(clamp(n.z,-1.,1.))/3.14159265,.0008,.9992));vec2 d=vec2(1.3/3072.,1.3/1536.);
     float land=down(e),h=up(e),side=max(cos(asin(clamp(n.z,-1.,1.))),.15),relief=clamp(((up(e+vec2(d.x/side,0.))-up(e-vec2(d.x/side,0.)))+(up(e+vec2(0.,d.y))-up(e-vec2(0.,d.y))))*7.,-.45,.45);
     float m=smoothstep(.1,.24,land),shore=m*(1.-m)*4.,far=1.-smoothstep(12.,45.,Z);
     vec3 sea=vec3(.80,.70,.48),earth=mix(vec3(.60,.50,.27),vec3(.90,.76,.50),smoothstep(.3,.85,land));earth=mix(earth,vec3(.66,.38,.22),smoothstep(.12,.6,h)*.75);
     vec3 c=mix(sea,earth*(1.-relief*mix(1.,.55,smoothstep(1.,6.,Z))),m*far);c=mix(c,vec3(.27,.17,.09),shore*.55*far);c*=.965+.05*grain(gl_FragCoord.xy*.7);
     c*=.30+.78*pow(z,.6);vec2 l=q-vec2(-.42,.5);c+=vec3(1.,.93,.78)*.16*exp(-dot(l,l)*9.);
     o=vec4(c,1.)*smoothstep(1.,1.-3.*fwidth(r),r);}`)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const uM = gl.getUniformLocation(p, "M"), uZ = gl.getUniformLocation(p, "Z"); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3)); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const im = new Image(); im.onload = () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); dirty = true }; im.src = "globe/earth.webp";
    paint = (w) => { if (ball.width !== w) ball.width = ball.height = w; gl.viewport(0, 0, w, w); gl.uniformMatrix3fv(uM, false, [B[0][0], B[1][0], B[2][0], B[0][1], B[1][1], B[2][1], B[0][2], B[1][2], B[2][2]]); gl.uniform1f(uZ, eye.zoom); gl.drawArrays(gl.TRIANGLES, 0, 3) };
  } else ball.style.background = "radial-gradient(circle at 36% 30%,#d9c48d,#b39a62 55%,#4a3a20)";

  // the lines, in ink
  const canvas = $("cells"), pen = canvas.getContext("2d"); let W = 0, D = 1;
  const px = (v) => [(v[0] + 1) * W / 2, (1 - v[1]) * W / 2];
  const ring = (P) => { let on = false; for (const p of P) { const v = view(p); if (v[2] > 0) { const [x, y] = px(v); if (on) pen.lineTo(x, y); else pen.moveTo(x, y); on = true } else on = false } };
  const patch = (P) => { let seen = false; pen.beginPath(); P.forEach((p, i) => { const v = view(p); if (v[2] > 0) seen = true; else { const l = Math.hypot(v[0], v[1]) || 1; v[0] /= l; v[1] /= l } const [x, y] = px(v); if (i) pen.lineTo(x, y); else pen.moveTo(x, y) }); pen.closePath(); return seen };
  const outline = (c, n) => { const P = c.boundary(n).map(xyz); P.push(P[0]); return P };
  const curved = (P) => { const Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.acos(Math.min(1, dot(p, q))) / .07)); for (let k = 0; k < n; k++) Q.push(unit(p.map((x, j) => x + (q[j] - x) * k / n))) }); Q.push(Q[0]); return Q };
  const cellsInView = (l) => {
    if (l < 3) { const n = 2 ** l, all = []; for (let f = 0; f < 6; f++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) all.push(Cell.fromFaceIJ(f, [i, j], l)); return all }
    const m = new Map(); for (let a = -19; a <= 19; a++) for (let b = -19; b <= 19; b++) { const x = a / 19, y = b / 19; if (x * x + y * y > 1) continue; const p = back(x * .999, y * .999); if (!p) continue; const c = Cell.fromLatLng(place(p), l); m.set(c.key(), c) } return [...m.values()];
  };
  const drawFour = () => {
    const l = shown(), n = l < 3 ? 14 : l < 6 ? 6 : 2, mine = Cell.fromLatLng(spot, l);
    if (patch(outline(mine, 12))) { pen.fillStyle = "rgba(250,186,48,.6)"; pen.fill() }
    pen.beginPath(); for (const c of cellsInView(l)) ring(outline(c, n)); pen.strokeStyle = "rgba(44,24,12,.72)"; pen.lineWidth = 1.1 * D; pen.stroke();
    pen.beginPath(); ring(outline(mine, 24)); pen.strokeStyle = "#2c180c"; pen.lineWidth = 2.2 * D; pen.stroke();
    if (l >= 3) { pen.beginPath(); ring(outline(mine.parent(l - 3), 24)); pen.strokeStyle = "#a31c1c"; pen.lineWidth = 2.6 * D; pen.stroke() }
  };

  // Voronoi: the cities, or points at random
  const towns = window.CITIES.map(([name, lat, lng]) => ({ name, p: xyz({ lat, lng }) })); let S = [], next = null, sides = [], cells = [], n = 0, u = 0, own = -1, names = true, even = false;
  const count = () => { const r = Voronoi.step(S); next = r.next; sides = r.sides }, now = () => { if (!even) return S; const t = still ? 0 : u * u * (3 - 2 * u); return S.map((a, i) => unit(a.map((x, j) => x + (next[i][j] - x) * t))) };
  const load = (cities) => { names = cities; S = cities ? towns.map((t) => t.p) : Voronoi.scatter(122); n = 0; u = 0; own = -1; even = false; count(); cells = S.map((_, i) => Voronoi.cell(S, i)); $("cities").setAttribute("aria-pressed", cities); $("random").setAttribute("aria-pressed", !cities); $("even").setAttribute("aria-pressed", false); if (cities) own = towns.findIndex((t) => t.name === "Rome"); sayNear() };
  const area = (s, P) => P.reduce((t, a, i) => { const b = P[(i + 1) % P.length]; return t + 2 * Math.atan2(Math.abs(s[0] * (a[1] * b[2] - a[2] * b[1]) + s[1] * (a[2] * b[0] - a[0] * b[2]) + s[2] * (a[0] * b[1] - a[1] * b[0])), 1 + dot(s, a) + dot(a, b) + dot(b, s)) }, 0) * R2;
  const drawNear = () => {
    const P = now(); if (even) cells = P.map((_, i) => Voronoi.cell(P, i)); const lines = cells.map(curved);
    if (own >= 0 && patch(lines[own])) { pen.fillStyle = "rgba(250,186,48,.6)"; pen.fill() }
    pen.beginPath(); lines.forEach(ring); pen.strokeStyle = "rgba(44,24,12,.8)"; pen.lineWidth = 1.2 * D; pen.stroke();
    if (own >= 0) { pen.beginPath(); ring(lines[own]); pen.strokeStyle = "#2c180c"; pen.lineWidth = 2.2 * D; pen.stroke() }
    pen.fillStyle = "#a31c1c"; pen.beginPath(); P.forEach((p) => { const v = view(p); if (v[2] < .05) return; const [x, y] = px(v), r = (names ? 1.9 : 2.4) * D; pen.moveTo(x + r, y); pen.arc(x, y, r, 0, 7) }); pen.fill();
    if (own >= 0 && names && !n && !even) { const v = view(P[own]); if (v[2] > .1) { const [x, y] = px(v); pen.font = `italic ${23 * D}px Tavola,Georgia,serif`; pen.lineWidth = 5 * D; pen.lineJoin = "round"; pen.strokeStyle = "rgba(226,204,150,.9)"; pen.fillStyle = "#2c180c"; const w = pen.measureText(towns[own].name).width, tx = Math.min(x + 8 * D, W * .96 - w); pen.strokeText(towns[own].name, tx, y - 8 * D); pen.fillText(towns[own].name, tx, y - 8 * D) } }
  };

  // words
  const big = (km) => km >= 1e6 ? `${(km / 1e6).toLocaleString("en", { maximumSignificantDigits: 3 })}\u00a0million\u00a0km²` : km >= 1 ? `${km.toLocaleString("en", { maximumSignificantDigits: 3 })} km²` : `${Math.round(km * 1e6).toLocaleString("en", { maximumSignificantDigits: 3 })} m²`, long = (m) => m >= 1e4 ? `${Math.round(m / 1e3).toLocaleString("en")} km` : m >= 1e3 ? `${(m / 1e3).toFixed(1)} km` : `${Math.round(m)} m`;
  const heap = (k) => k < 1e6 ? k.toLocaleString("en") : k < 1e9 ? `${(k / 1e6).toPrecision(3)} million` : `${(k / 1e9).toPrecision(3)} billion`;
  const say = () => {
    const c = Cell.fromLatLng(spot, level), km = c.size(), side = (km.sides[0] + km.sides[1]) / 2, mean = 4 * Math.PI * R2 / 6 / 4 ** level, token = c.token();
    $("level").textContent = "Level " + level; $("less").disabled = level === 0; $("more").disabled = level === TOP; $("many").textContent = `${heap(6 * 4 ** level)} cells, ${big(mean)} ${level ? "on average" : "each"}.`;
    const p = c.center(), q = xyz(p), town = towns.reduce((a, b) => dot(b.p, q) > dot(a.p, q) ? b : a), away = Math.acos(Math.min(1, dot(town.p, q))) * Math.sqrt(R2) * 1e3;
    $("gold").textContent = level ? "The gold one" : ""; $("size").textContent = level ? `: ${big(km.area / 1e6)}, about ${long(side)} wide${level < 8 ? "" : `, ${long(away)} from ${town.name}`}.` : "";
    $("red").textContent = level >= 3 ? `The red one, level ${level - 3}, holds 64 of them.` : "Touch a cell to pick it, again to cut it."; $("red").classList.toggle("red", level >= 3); $("copy").textContent = "S2 cell " + token; $("copy").dataset.token = token;
    $("map").hidden = level < 8 || Math.abs(p.lat) > 85; $("map").textContent = level === 14 || level === 17 ? "Open it on the map" : "Open the place on the map"; $("map").href = `map.html?lat=${p.lat.toFixed(6)}&lng=${p.lng.toFixed(6)}&z=${Math.max(5, Math.min(18, level + 1))}`;
    document.querySelectorAll("[data-level]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.level === level)); dirty = true;
  };
  const sayNear = () => { $("whose").textContent = names && !n && !even ? own < 0 ? "Touch the globe." : `${towns[own].name}: ${big(area(S[own], cells[own]))} are closer to it than to any other of these cities. Touch another.` : names ? "" : `${S.length} points. Touch the globe to add one.`; $("step").textContent = `${n ? `Step ${n}: ` : ""}${sides.filter((x) => x === 6).length} cells of ${S.length} have six sides.`; dirty = true };
  const go = (l, to) => { level = Math.max(0, Math.min(TOP, l)); if (to) spot = to; const c = Cell.fromLatLng(spot, Math.max(0, level >= 3 ? level - 3 : level)).center(); if (level >= 3) spin = false; fly({ ...(level >= 3 ? c : to ? spot : eye), zoom: wide(level) }); say() };

  // hands
  const at = (e) => { const r = canvas.getBoundingClientRect(); return back((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2) };
  const touch = (p) => {
    if (!p) return; if (!voronoi) { const to = place(p), same = Cell.fromLatLng(to, level).key() === Cell.fromLatLng(spot, level).key(); spin = false; if (same && level < TOP) go(level + 1, to); else { spot = to; say() } return }
    if (names) { if (n || even) return; own = S.reduce((m, s, i) => dot(s, p) > dot(S[m], p) ? i : m, 0); spin = false } else if (S.length < 400) { S = now(); S.push(p); n = 0; u = 0; count(); cells = S.map((_, i) => Voronoi.cell(S, i)) } sayNear();
  };
  const fingers = new Map();
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); halt(); const f = [...fingers.values()]; drag = f.length > 1 ? { pinch: Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]), level } : { x: e.clientX, y: e.clientY, lat: eye.lat, lng: eye.lng } });
  canvas.addEventListener("pointermove", (e) => {
    if (!fingers.has(e.pointerId) || !drag) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); const f = [...fingers.values()];
    if (drag.pinch) { if (voronoi || f.length < 2) return; const l = drag.level + Math.round(Math.log2(Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]) / drag.pinch) * 1.5); if (l !== level && l >= 0 && l <= TOP) go(l); return }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 6) drag.moved = true; if (!drag.moved) return; const k = 2 / canvas.clientWidth / eye.zoom / DEG; eye.lng = drag.lng - dx * k / Math.max(.2, Math.cos(eye.lat * DEG)); eye.lat = Math.max(-89, Math.min(89, drag.lat + dy * k)); dirty = true;
  });
  const up = (e) => { fingers.delete(e.pointerId); const d = drag; if (!fingers.size) drag = null; if (d && !d.pinch && !d.moved && e.type === "pointerup") touch(at(e)) };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  let turned = 0; canvas.addEventListener("wheel", (e) => { if (voronoi) return; e.preventDefault(); turned += e.deltaY; if (Math.abs(turned) > 90) { go(level - Math.sign(turned)); turned = 0 } }, { passive: false });
  canvas.addEventListener("keydown", (e) => { const k = 14 / eye.zoom, m = { ArrowLeft: [0, -k], ArrowRight: [0, k], ArrowUp: [k, 0], ArrowDown: [-k, 0] }[e.key]; if (m) { eye.lat = Math.max(-89, Math.min(89, eye.lat + m[0])); eye.lng += m[1]; spin = false; halt(); dirty = true } else if (!voronoi && (e.key === "+" || e.key === "=")) go(level + 1); else if (!voronoi && e.key === "-") go(level - 1); else if (e.key === "Enter") { halt(); touch(B[2]) } else return; e.preventDefault() });
  addEventListener("keydown", (e) => { if (e.key === "a" && !e.ctrlKey && !e.metaKey) { spin = !spin; dirty = true } });
  $("less").onclick = () => go(level - 1); $("more").onclick = () => go(level + 1);
  document.querySelectorAll("[data-level]").forEach((b) => { b.onclick = () => go(+b.dataset.level) }); document.querySelectorAll("[data-place]").forEach((b) => { b.onclick = () => { const [lat, lng] = b.dataset.place.split(",").map(Number); spin = false; go(level, { lat, lng }) } });
  $("copy").onclick = async () => { const t = $("copy").dataset.token; try { await navigator.clipboard.writeText(t); $("copy").textContent = "Copied" } catch { return } setTimeout(say, 1200) };
  const choose = (v) => { voronoi = v; $("four").setAttribute("aria-pressed", !v); $("near").setAttribute("aria-pressed", v); $("fourWords").hidden = v; $("nearWords").hidden = !v; if (v) { if (!S.length) load(true); fly({ lat: 40, lng: 14, zoom: 1 }); spin = false } else go(level) };
  $("four").onclick = () => choose(false); $("near").onclick = () => choose(true); $("cities").onclick = () => load(true); $("random").onclick = () => { load(false); spin = !still };
  $("even").onclick = () => { if (still) { S = next; n++; own = -1; count(); cells = S.map((_, i) => Voronoi.cell(S, i)); sayNear(); return } if (even) { S = now(); cells = S.map((_, i) => Voronoi.cell(S, i)) } even = !even; own = -1; u = 0; count(); $("even").setAttribute("aria-pressed", even); sayNear() };

  let known = "", seen = true; new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting }).observe(canvas);
  const frame = (t) => {
    requestAnimationFrame(frame); const dt = Math.min(.1, (t - before) / 1000 || 0); before = t;
    if (goal && !drag) { const k = 1 - Math.exp(-dt * 3.2), turn = ((goal.lng - eye.lng) % 360 + 540) % 360 - 180, high = Math.min(goal.zoom, Math.max(1, 57 / Math.hypot(goal.lat - eye.lat, turn * Math.cos(eye.lat * DEG)))), aim = Math.min(1, (eye.zoom < goal.zoom ? k * 2.4 : k) * Math.min(1, high / eye.zoom)); eye.lat += (goal.lat - eye.lat) * aim; eye.lng += turn * aim; eye.zoom *= (high / eye.zoom) ** k; dirty = true; if (Math.abs(Math.log(goal.zoom / eye.zoom)) < .004 && Math.hypot(goal.lat - eye.lat, turn) * eye.zoom < .05) { eye = { ...goal }; goal = null } }
    else if (spin && !drag && eye.zoom < 1.2) { eye.lng += dt * 4 * (voronoi ? 1 : Math.cos(t / 9000)); dirty = true }
    if (voronoi && even) { u += dt / 1.15; dirty = true; if (u >= 1) { S = next; n++; u = 0; count(); sayNear() } }
    D = Math.min(devicePixelRatio || 1, 2); const w = Math.round(canvas.clientWidth * D); if (w !== W) dirty = true; if (!dirty || !w) return;
    basis(); if (!voronoi) { const l = shown(); if (known !== l) { known = l; $("level").textContent = "Level " + l } }
    if (!seen) return; dirty = false; // out of sight only the words go on
    W = w; if (canvas.width !== w) canvas.width = canvas.height = w; if (paint) paint(w); pen.clearRect(0, 0, w, w); if (voronoi) drawNear(); else drawFour();
  };
  basis(); say(); if (document.fonts) document.fonts.ready.then(() => { dirty = true }); requestAnimationFrame(frame);
})();
