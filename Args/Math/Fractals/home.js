(() => {
  "use strict";
  const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const seen = (el, f) => { let on = false; new IntersectionObserver((e) => { on = e[e.length - 1].isIntersecting; f(on) }, { rootMargin: "80px" }).observe(el); return () => on };
  const ahead = new IntersectionObserver((e) => { for (const x of e) if (x.isIntersecting) { x.target.classList.add("near"); ahead.unobserve(x.target) } }, { rootMargin: "80%" }); for (const x of document.querySelectorAll(".plate,.chart")) ahead.observe(x);

  // the lens: the same plant, three times larger. Once, by itself, it goes from the trunk up a branch; a touch on the plant calls it there
  const weed = $("weed"), lens = $("lens"), glass = lens.querySelector("i"), rest = [.36, .2], inside = (x) => Math.max(.02, Math.min(.98, x)); let at = still ? rest : [.5, .72], trip = 0;
  const place = () => {
    const W = weed.clientWidth, H = weed.clientHeight, k = Math.min(W / 1700, H / 1597), w = 1700 * k, h = 1597 * k, ox = (W - w) / 2, oy = (H - h) / 2, r = glass.offsetWidth / 2, gx = glass.offsetLeft + r, gy = glass.offsetTop + r, m = 3;
    lens.style.transform = `translate(${ox + at[0] * w - gx}px,${oy + at[1] * h - gy}px)`; glass.style.backgroundSize = `${w * m}px auto`; glass.style.backgroundPosition = `${r - at[0] * w * m}px ${r - at[1] * h * m}px`; return [w, h, ox, oy];
  };
  const glide = (to, ms, by = at) => { const from = at, me = ++trip, t0 = performance.now(); if (still) { at = to; place(); return } const go = (t) => { if (me !== trip) return; const s = Math.min(1, Math.max(0, t - t0) / ms), u = s * s * (3 - 2 * s), v = 1 - u; at = from.map((x, i) => v * v * x + 2 * u * v * by[i] + u * u * to[i]); place(); if (s < 1) requestAnimationFrame(go) }; requestAnimationFrame(go) };
  const show = () => { lens.hidden = false; place() }; if (weed.complete) show(); else weed.onload = show; addEventListener("resize", place); addEventListener("load", place);
  if (!still) new IntersectionObserver((e, o) => { if (!e.some((x) => x.isIntersecting)) return; o.disconnect(); setTimeout(() => { if (!trip) glide(rest, 4200, [.4, .45]) }, 700) }, { threshold: .3 }).observe(weed);
  weed.addEventListener("click", (e) => { const r = weed.getBoundingClientRect(), [w, h, ox, oy] = place(); glide([(e.clientX - r.left - ox) / w, (e.clientY - r.top - oy) / h].map(inside), 700) });
  lens.addEventListener("keydown", (e) => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!m) return; e.preventDefault(); trip++; at = at.map((x, i) => inside(x + .02 * m[i])); place() });
  let hold = null;
  lens.addEventListener("pointerdown", (e) => { lens.setPointerCapture(e.pointerId); trip++; hold = [e.clientX, e.clientY, ...at]; e.preventDefault() });
  lens.addEventListener("pointermove", (e) => { if (!hold) return; const [w, h] = place(); at = [hold[2] + (e.clientX - hold[0]) / w, hold[3] + (e.clientY - hold[1]) / h].map(inside); place() });
  for (const n of ["pointerup", "pointercancel"]) lens.addEventListener(n, () => { hold = null });

  // the camera that chooses its own road
  const road = $("road"), metric = $("metric"), turn = $("turn"), pen = road.getContext("2d"); let busy = false, restart = true, fall = false, worker;
  try { worker = new Worker("walk.js") } catch { }
  const frame = () => { if (!worker || busy || document.hidden || !walking()) return; const r = road.getBoundingClientRect(), w = Math.round(Math.min(760, r.width)), h = Math.round(w * r.height / r.width); if (!h) return; busy = true; worker.postMessage({ w, h, restart, fall }); restart = false };
  const walking = seen(road, () => frame());
  if (worker) worker.onmessage = ({ data }) => { busy = false; if (road.width !== data.w || road.height !== data.h) { road.width = data.w; road.height = data.h } pen.putImageData(new ImageData(data.p, data.w, data.h), 0, 0); metric.textContent = "Resolution: 1 / " + (data.shown < 1e4 ? Math.round(data.shown) : data.shown.toExponential(3).replace("+", "")); if (!still) setTimeout(frame, 45) };
  document.addEventListener("visibilitychange", frame);
  turn.addEventListener("click", () => { fall = !fall; restart = true; turn.textContent = fall ? "last" : "first"; turn.setAttribute("aria-pressed", fall); frame() });

  // the cube blown up into a sphere, cut in four again and again
  const globe = $("globe"), gl = globe.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false }), level = $("level");
  if (!gl) { globe.style.display = "none"; return }
  const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, "#version 300 es\n" + text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s };
  const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, "in vec2 a;out vec2 q;void main(){q=a*1.02;gl_Position=vec4(a,0.,1.);}"));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, `precision highp float;in vec2 q;out vec4 o;uniform mat3 M;uniform sampler2D T;uniform float L,px,R;uniform int N;uniform vec3 S[160];
  float st(float u){return u>=0.?.5*sqrt(1.+3.*u):1.-.5*sqrt(1.-3.*u);}
  float line(vec2 s,float n,float w){vec2 f=s*n,d=abs(f-round(f))/max(fwidth(f),vec2(1e-5));return 1.-smoothstep(w-.5,w+.5,min(d.x,d.y));}
  void main(){float r=dot(q,q);if(r>1.){o=vec4(0.);return;}vec3 v=vec3(q,sqrt(1.-r)),n=v*M,a=abs(n);vec2 u;
   if(a.x>=a.y&&a.x>=a.z)u=n.x>0.?vec2(n.y,n.z)/n.x:vec2(n.z,n.y)/n.x;else if(a.y>=a.z)u=n.y>0.?vec2(-n.x,n.z)/n.y:vec2(n.z,-n.x)/n.y;else u=n.z>0.?vec2(-n.x,-n.y)/n.z:vec2(-n.y,-n.x)/n.z;
   vec2 s=vec2(st(u.x),st(u.y)),e=vec2(atan(n.y,n.x)/6.2831853+.5,.5-asin(clamp(n.z,-1.,1.))/3.14159265);
   vec3 t=textureLod(T,e,0.).rgb;float g=dot(t,vec3(.35,.45,.2));g=smoothstep(.03,.62,g);vec3 c=mix(vec3(.075,.065,.068),vec3(.93,.89,.82),g*.86+.05);c*=.34+.72*pow(v.z,.55);
   if(N>0){float one=-2.,two=-2.;int i1=0,i2=0;for(int i=0;i<N;i++){float d=dot(n,S[i]);if(d>one){two=one;i2=i1;one=d;i1=i;}else if(d>two){two=d;i2=i;}}
    vec3 h=M*normalize(S[i1]-S[i2]);float far=dot(v,h)/max(length(h.xy-h.z*q/max(v.z,.02)),1e-4)*R,seme=length(M*S[i1]-v)*R;
    c*=.72+.3*fract(float(i1)*.618);c=mix(c,vec3(1.,.82,.4),max((1.-smoothstep(.8*px-.5,.8*px+.5,far))*.92,1.-smoothstep(2.2*px-.6,2.2*px+.6,seme))*smoothstep(.05,.4,v.z));}
   else{float k=floor(L),fine=line(s,exp2(k),.55*px),nuova=line(s,exp2(k+1.),.45*px)*smoothstep(.0,.5,fract(L));
   float faccia=1.-smoothstep(1.1*px-.5,1.1*px+.5,min(min(s.x,1.-s.x)/max(fwidth(s.x),1e-5),min(s.y,1.-s.y)/max(fwidth(s.y),1e-5)));
   c=mix(c,vec3(1.,.82,.4),max(max(fine*.8,nuova*.72),faccia)*smoothstep(.05,.4,v.z));}
   float b=smoothstep(1.,1.-3.*fwidth(r),r);o=vec4(c*b,b);}`)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const A = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(A); gl.vertexAttribPointer(A, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(p, n), uM = U("M"), uL = U("L"), uP = U("px"), uR = U("R"), uN = U("N"), uS = U("S"); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([60, 60, 60])); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
  const earth = new Image(); earth.onload = () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, earth); draw(performance.now(), true) };
  // Voronoi: points at random, then each one walks to the middle of its cell
  const four = $("four"), near = $("near"), many = $("many"), told2 = $("step"), flat = new Float32Array(480), PACE = 1.15; let voro = false, from, to, sides, n = 0, u = 0, M = null, ago = 0;
  const say = () => { many.textContent = from.length; told2.textContent = `Step ${n}: ${sides.filter((x) => x === 6).length} cells have six sides.` };
  const walk = () => { const r = Voronoi.step(from); to = r.next; sides = r.sides; say() };
  const scatter = () => { from = Voronoi.scatter(122); n = 0; u = 0; walk(); if (still) { for (; n < 12; n++) { from = to; walk() } say() } };
  const choose = (v) => { voro = v; four.setAttribute("aria-pressed", !v); near.setAttribute("aria-pressed", v); level.parentNode.classList.toggle("off", v); many.parentNode.classList.toggle("off", !v); if (v) scatter(); else clock = 0; if (still) draw(0, true) };
  $("ways").hidden = false; four.addEventListener("click", () => choose(false)); near.addEventListener("click", () => choose(true));
  const add = (e) => { const r = globe.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width * 2 - 1) * 1.02, y = (1 - (e.clientY - r.top) / r.height * 2) * 1.02, k = x * x + y * y; if (!voro || k > .98 || from.length > 159) return; const z = Math.sqrt(1 - k); from = now(); from.push([0, 1, 2].map((i) => x * M[3 * i] + y * M[3 * i + 1] + z * M[3 * i + 2])); n = 0; u = 0; walk(); if (still) draw(0, true) };
  const now = () => { const t = still ? 0 : u * u * (3 - 2 * u); return from.map((a, i) => Voronoi.unit(a.map((x, j) => x + (to[i][j] - x) * t))) };
  let yaw = -.25, pitch = .5, drag = null, before = 0, clock = 0, told = -1;
  const draw = (t, once) => {
    const dt = Math.min(.1, (t - before) / 1000 || 0); before = t; if (!drag && !still) yaw -= dt * .07; if (!still) clock += dt;
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(Math.min(globe.clientWidth * d, voro ? 1000 : 1e4)); if (globe.width !== w) globe.width = globe.height = w; gl.viewport(0, 0, w, w);
    if (voro && !still) { u += dt / PACE; if (u >= 1) { if (n < 40) { from = to; n++; u = 0; walk() } else { u = 1; ago += dt; if (ago > 6) { ago = 0; scatter() } } } }
    const m = still ? 3 : clock / 2.6 % 6, L = m < 5 ? m : 5 * (6 - m), k = Math.min(5, Math.floor(L + .8)); if (k !== told) { told = k; level.textContent = `Now ${(6 * 4 ** k).toLocaleString("en")} cells.` }
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), f = [cp * cy, cp * sy, sp], r = [-sy, cy, 0], up = [-sp * cy, -sp * sy, cp];
    M = [r[0], up[0], f[0], r[1], up[1], f[1], r[2], up[2], f[2]]; gl.uniformMatrix3fv(uM, false, M); gl.uniform1f(uR, w / 2.04); gl.uniform1i(uN, voro ? from.length : 0); if (voro) { now().forEach((p, i) => flat.set(p, 3 * i)); gl.uniform3fv(uS, flat) } gl.uniform1f(uL, L); gl.uniform1f(uP, w / globe.clientWidth); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!once && turning() && !still) requestAnimationFrame(draw);
  };
  const turning = seen(globe, (on) => { if (!on) return; if (!earth.src) earth.src = "plates/earth.webp"; before = performance.now(); requestAnimationFrame(draw) });
  globe.addEventListener("pointerdown", (e) => { globe.setPointerCapture(e.pointerId); drag = [e.clientX, e.clientY, yaw, pitch] });
  globe.addEventListener("pointermove", (e) => { if (!drag) return; const k = 2 / globe.clientWidth; yaw = drag[2] - (e.clientX - drag[0]) * k; pitch = Math.max(-1.5, Math.min(1.5, drag[3] + (e.clientY - drag[1]) * k)); if (still) draw(0, true) });
  for (const n of ["pointerup", "pointercancel"]) globe.addEventListener(n, (e) => { if (drag && n === "pointerup" && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 6) add(e); drag = null });
})();
