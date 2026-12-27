/* player.js: a film of this folder with its words written by the page. No dependencies, no look of its own (player.css holds the bones).
   var f = Film(element, { folder: 'video/', name: 'venus', lang: 'en', words: { label: 'Venus goes round the Sun', euler: 'Euler' }, turn: true });
   All options, methods and the shape of the data file: LEGGIMI_PLAYER.md */
(function (root) {
  'use strict';
  var SAY = {
    en: { play: 'Play', pause: 'Pause', again: 'From the start', turn: 'Drag to turn', line: 'Move through the film', years: 'years', year: 'year', slow: '{n} times slower', energy: 'Largest error in the energy so far' },
    it: { play: 'Avvia', pause: 'Pausa', again: 'Dall’inizio', turn: 'Trascina per girare', line: 'Scorri il film', years: 'anni', year: 'anno', slow: '{n} volte più lento', energy: 'Errore massimo sull’energia, fin qui' }
  };
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), kept = {}, here = (document.currentScript || {}).src || '';
  function add(to, tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return to.appendChild(e); }
  function lim(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function read(u) { return kept[u] || (kept[u] = fetch(u).then(function (r) { if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); }).catch(function (e) { delete kept[u]; throw e; })); }
  function script(u) { return kept[u] || (kept[u] = new Promise(function (ok, no) { var s = add(document.head, 'script'); s.onload = ok; s.onerror = function () { delete kept[u]; no(Error(u)); }; s.src = u; })); }
  /* words: { euler: 'Euler' } or { euler: { en: …, it: … } } or { en: { euler: … }, it: { … } } */
  var AROUND = [0, 55, -55, 110, -110, 180]; /* degrees from the outward side, in the order in which a name tries them */
  function speaker(o) { return function (id) { var w = o.words || {}, x = (w[o.lang] || {})[id]; if (x === undefined) x = w[id]; if (x && typeof x === 'object') x = x[o.lang]; return x !== undefined ? x : (SAY[o.lang] || SAY.en)[id]; }; }
  function digits(o, x, d) { x = x.toFixed(d); return o.lang === 'it' ? x.replace('.', ',') : x; }

  function Film(box, opt) {
    var o = Object.assign({ folder: '', lang: (document.documentElement.lang || 'en').slice(0, 2) }, opt), word = speaker(o), wall = !!o.wall, narrow = matchMedia(o.narrow || '(max-width: 700px)');
    var data, name, square, f = 0, N = 2, fps = 30, places = 1, bodies = [], marks = [], charts = [], view = {}, want = !calm.matches && o.play !== false && !(navigator.connection || {}).saveData, near, seen, bad, grab, asked, gone, said, at, clockAt = 0, ears = { time: [], event: [], state: [] }, api = {};
    box.textContent = ''; box.classList.add('film');
    var stage = add(box, 'div', 'film-stage'), video = add(stage, 'video'), poster = add(stage, 'img'), names = add(stage, 'div', 'film-names');
    video.muted = video.defaultMuted = video.playsInline = true; video.setAttribute('playsinline', ''); video.preload = 'none'; video.loop = !calm.matches; video.disableRemotePlayback = video.disablePictureInPicture = true; video.tabIndex = -1;
    video.setAttribute('aria-hidden', 'true'); names.setAttribute('aria-hidden', 'true'); poster.draggable = false; poster.decoding = 'async';
    var line, done, hand, keys, play, again, now, num, unit, hint, wish = null;
    if (!wall && o.line !== false) { line = add(box, 'div', 'film-line'); line.tabIndex = 0; line.setAttribute('role', 'slider'); line.setAttribute('aria-valuemin', 0); add(line, 'i'); done = add(line, 'i', 'film-done'); hand = add(line, 'i', 'film-hand'); }
    if (!wall && o.keys !== false) { keys = add(box, 'div', 'film-keys'); play = add(keys, 'button', 'film-play'); again = add(keys, 'button', 'film-again'); play.type = again.type = 'button'; [0, 1].forEach(function () { add(play, 'span'); }); add(again, 'span'); play.onclick = function () { want = !want; go(); }; again.onclick = function () { api.again(); }; }
    if (!wall && o.time !== false) { now = o.time && o.time.nodeType ? o.time : add(keys || box, 'p'); now.classList.add('film-now'); now.textContent = ''; num = add(now, 'b'); now.appendChild(document.createTextNode(' ')); unit = add(now, 'span'); }

    /* ---- words ---- */
    function speak() {
      poster.alt = word('label') || ''; stage.setAttribute('aria-label', word('label') || ''); if (hint) hint.textContent = word('turn');
      if (keys) { [word('pause'), word('play')].forEach(function (t, i) { play.children[i].textContent = t; }); again.firstChild.textContent = word('again'); }
      if (line) line.setAttribute('aria-label', word('line'));
      bodies.forEach(function (b) { var t = word(b.id); if (b.e) b.e.remove(); b.e = null; if (t && o.names !== false && !wall) { b.e = add(names, 'span', 'film-name'); b.e.textContent = t; b.e.style.setProperty('--c', 'var(--film-' + b.id + ',var(--film-' + b.as + ',currentColor))'); } });
      marks.forEach(function (m) { var t = word(m.id); if (m.e) m.e.remove(); m.e = null; if (t && line) { m.e = add(line, 'span'); m.e.textContent = t; } });
      said = at = null; state(); measure(); charts.forEach(function (c) { c.draw(); });
    }
    function state() { if (keys) { play.children[0].hidden = !want; play.children[1].hidden = want; keys.style.visibility = bad ? 'hidden' : ''; } if (line) line.style.visibility = bad ? 'hidden' : ''; tell('state', want); }
    function tell(what, a, b) { ears[what].forEach(function (fn) { fn(a, b, api); }); }
    function clock(f) { var k = lim(f / data.every, 0, data.t.length - 1), i = Math.floor(k), a = data.t[i], b = data.t[Math.min(i + 1, data.t.length - 1)]; return b < a ? a : a + (b - a) * (k - i); } /* a film of several runs starts its clock again: never read it backwards */

    /* ---- sizes ---- */
    function measure() {
      if (gone) return; var W = stage.clientWidth, H = stage.clientHeight, w = square ? 1 : 16 / 9, k = getComputedStyle(video).objectFit === 'cover' ? Math.max(W / w, H) : Math.min(W / w, H); view = { x: (W - w * k) / 2, y: (H - k) / 2, w: w * k, h: k, W: W, H: H }; fitted();
      var s = stage.getBoundingClientRect(), over = function (e) { var c = e && e.getBoundingClientRect(); return c && c.width ? { l: c.left - s.left, r: c.right - s.left, t: c.top - s.top, b: c.bottom - s.top } : null; }; view.C = over(o.avoid); view.T = over(hint); /* a title and a hint over the picture: no name on them */
      bodies.forEach(function (b) { if (b.e) { b.w = b.e.offsetWidth; b.h = b.e.offsetHeight; } });
      if (line && data) { var L = view.L = line.clientWidth, last = null, edge = -99;
        marks.forEach(function (m) { /* two names that would touch slide apart, each still under its own mark; only then is one left out */
          var x = m.frame / (N - 1) * L; m.i.style.transform = 'translateX(' + Math.min(L - 1, x) + 'px)'; if (!m.e) return; m.e.hidden = false; var t = m.e.offsetWidth, l = lim(x - t / 2, 0, L - t), gap = last ? last.l + last.t + 10 - l : 0;
          if (gap > 0) { var a = Math.max(0, Math.min(last.l - Math.max(0, edge + 10), last.l + last.t - last.x)), b = Math.max(0, Math.min(x, L - t) - l); if (a + b < gap) { m.e.hidden = true; return; } var p = lim(gap / 2, gap - b, a); last.l -= p; last.e.style.transform = 'translateX(' + last.l + 'px)'; l += gap - p; }
          if (last) edge = last.l + last.t; m.e.style.transform = 'translateX(' + l + 'px)'; last = { e: m.e, l: l, t: t, x: x };
        }); }
      if (data) { places = data.digits !== undefined ? data.digits : Math.max.apply(0, data.t) < 10 ? 1 : 0; if (num) num.style.minWidth = digits(o, Math.max.apply(0, data.t), places).length + 'ch'; }
      paint(true);
    }

    /* ---- one instant: years, line, names ---- */
    function paint(jump, spots) {
      if (!data || gone) return; var g = lim(f, 0, N - 1), t = clock(g), s = digits(o, t, places), i, k = -1, lit = box.classList.contains('film-on');
      if (num && s !== said) { num.textContent = s; unit.textContent = word(s === '1' ? 'year' : 'years'); said = s; }
      if (line) { done.style.transform = 'scaleX(' + g / (N - 1) + ')'; hand.style.transform = 'translateX(' + g / (N - 1) * (view.L || 0) + 'px)'; if (performance.now() - clockAt > 900 || jump) { clockAt = performance.now(); line.setAttribute('aria-valuenow', (g / fps).toFixed(1)); line.setAttribute('aria-valuetext', s + ' ' + word('years')); } }
      for (i = 0; i < marks.length; i++) if (marks[i].frame <= g + .5) k = i;
      if (k !== at) { marks.forEach(function (m, i) { if (m.e) m.e.className = i === k ? 'film-here' : ''; }); at = k; tell('event', k < 0 ? null : data.events[k], g); }
      names.style.opacity = lit ? lim(Math.min(g, N - 1 - g) / 12, 0, 1) : 1; place(g, jump, spots); charts.forEach(function (c) { c.step(g); }); tell('time', t, g);
    }
    function spot(b, g) { /* a smooth curve through the positions written every ten frames */
      var x = b.at, T = data.t, k = lim(g / data.every, 0, x.length - 1), i = Math.min(Math.floor(k), x.length - 2), u = k - i, p = x[i], q = x[i + 1]; if (!p || (!q && u > .05)) return null; if (!q || T[i + 1] < T[i]) return p;
      var a = i && x[i - 1] && T[i] >= T[i - 1] ? x[i - 1] : p, z = x[i + 2] && T[i + 2] >= T[i + 1] ? x[i + 2] : q, v = u * u, w = v * u; return [0, 1].map(function (c) { return .5 * (2 * p[c] + (q[c] - a[c]) * u + (2 * a[c] - 5 * p[c] + 4 * q[c] - z[c]) * v + (3 * p[c] - a[c] - 3 * q[c] + z[c]) * w); });
    }
    function place(g, jump, spots) { /* each name stands outside its body, seen from the middle; it goes away before touching another name or body, and comes back only when there is room for a while */
      var T = performance.now(), dt = jump ? 9 : Math.min(.3, (T - (place.last || 0)) / 1000), ease = 1 - Math.exp(-dt / .4), mid = [0, 0], n = 0, sun; place.last = T; if (!view.h) return;
      bodies.forEach(function (b) { var p = spot(b, g); if (p && spots) p = spots[b.as]; b.p = p && [view.x + p[0] / 1000 * view.w, view.y + p[1] / 1000 * view.h]; if (b.p) { mid[0] += b.p[0]; mid[1] += b.p[1]; n++; if (b.id === 'sun') sun = b.p; } }); if (sun) mid = sun; else if (n) mid = [mid[0] / n, mid[1] / n];
      function lay(b, side) { /* the box of the name as near to its body as it can stand, in that direction: as the direction turns it slides round without jumps */
        var a = side * Math.PI / 180, n = Math.hypot(b.dx, b.dy) || 1, x = (b.dx * Math.cos(a) - b.dy * Math.sin(a)) / n, y = (b.dx * Math.sin(a) + b.dy * Math.cos(a)) / n, r = b.r * view.h + b.h * .22, p = Math.abs(x) + 1e-6, q = Math.abs(y) + 1e-6, W = b.w / 2, H = b.h * .4, k = (r + W) / p; if (k * q > H) { k = (r + H) / q; if (k * p > W) { var m = p * W + q * H; k = m + Math.sqrt(Math.max(0, m * m - W * W - H * H + r * r)); } }
        var l = lim(b.p[0] + x * k - W, 4, view.W - b.w - 4), t = lim(b.p[1] + y * k - b.h / 2, 2, view.H - b.h - 2); return { l: l, t: t, r: l + b.w, b: t + b.h };
      }
      function hits(b, q, m) { if ([view.C, hint && !box.classList.contains('film-known') && view.T].some(function (C) { return C && q.l < C.r + m && q.r > C.l - m && q.t < C.b + m && q.b > C.t - m; })) return true; return bodies.some(function (c) { if (!c.p) return false; var R = c === b ? c.r * view.h * .6 : c.r * view.h * .8 + m; if (c.p[0] > q.l - R && c.p[0] < q.r + R && c.p[1] > q.t - R && c.p[1] < q.b + R) return true; return c !== b && c.e && c.q && q.l < c.q.r + m && q.r > c.q.l - m && q.t < c.q.b + m && q.b > c.q.t - m; }); }
      var live = bodies.filter(function (b) { if (!b.e) return false; if (!b.p) { b.q = null; b.free = 0; b.e.style.opacity = 0; return false; }
        var x = b.p[0] - mid[0], y = b.p[1] - mid[1], r = Math.hypot(x, y) || 1, k = b.dx === undefined ? 1 : ease; b.dx = (b.dx || 0) + (x / r - (b.dx || 0)) * k; b.dy = (b.dy || 0) + (y / r - (b.dy || 0)) * k; b.q = lay(b, b.side); return true; });
      live.forEach(function (b) { b.off = Math.hypot(b.dx, b.dy) < .45 || hits(b, b.q, b.free > .3 ? 3 : 9); });
      live.forEach(function (b) { b.free = b.off ? 0 : (b.free || 0) + dt; b.shut = b.off ? (b.shut || 0) + dt : 0; if (b.shut > .5 && Math.hypot(b.dx, b.dy) >= .45) { var free = AROUND.filter(function (s) { return s !== b.side && !hits(b, lay(b, s), 12); })[0]; if (free !== undefined) { b.side = free; b.shut = 0; b.q = lay(b, free); } } b.e.style.opacity = b.free > .3 ? 1 : 0; b.e.style.transform = 'translate(' + b.q.l.toFixed(1) + 'px,' + b.q.t.toFixed(1) + 'px)'; });
    }

    /* ---- the film ---- */
    function url(what) { return o.folder + name + what; } url.of = function (file) { return o.folder + file; };
    function show(n, keep) {
      var t = keep ? video.currentTime : 0, first = n !== name; name = n; square = !wall && (o.square !== undefined ? o.square : narrow.matches); box.classList.toggle('film-square', square); bad = false; box.classList.remove('film-on'); put();
      poster.src = url((square ? '-q' : '') + '.webp'); video.removeAttribute('src'); if (first) { data = null; f = 0; names.textContent = ''; marks.forEach(function (m) { m.i.remove(); if (m.e) m.e.remove(); }); bodies = []; marks = []; }
      if (!wall || o.data) read(url('.json')).then(function (d) { if (name !== n || gone) return; dress(d); if (!box.classList.contains('film-on') && !t) { f = d.poster || 0; paint(true); } }).catch(function () { });
      show.at = t; go(); speak();
    }
    function dress(d) {
      data = d; N = d.frames; fps = d.fps; var list = square && d.bodies_q || d.bodies || [];
      names.textContent = ''; bodies = list.map(function (b) { var x = b.xy, a = x; if (!x.some(Array.isArray)) { a = []; for (var i = 0; i < x.length; i += 2) a.push(x[i] === null ? null : [x[i], x[i + 1]]); } return { id: b.id, at: a, r: (b.r || 16) / 1000, side: b.side < 0 ? 180 : 0, as: b.as || b.id }; });
      marks.forEach(function (m) { m.i.remove(); if (m.e) m.e.remove(); }); marks = line ? (d.events || []).map(function (e) { return { id: e.id, frame: e.frame, i: add(line, 'i', 'film-mark') }; }) : []; if (line) line.setAttribute('aria-valuemax', (N / fps).toFixed(1)); speak();
    }
    function attach() { if (video.getAttribute('src') || bad || !name) return; video.src = url((wall ? '-s' : square ? '-q' : '') + '.mp4'); video.preload = 'auto'; if (show.at) { var t = show.at; show.at = 0; video.addEventListener('loadedmetadata', function () { video.currentTime = t; }, { once: true }); } }
    function go() { if (gone || !name) return; var on = want && seen && !document.hidden && !bad && !grab; if (near || on) attach(); if (on) { var p = video.play(); if (p) p.catch(function (e) { if (e.name === 'NotAllowedError') { want = false; state(); } }); } else video.pause(); state(); }
    function frame(t, m) { asked = false; if (gone) return; f = (m && m.mediaTime !== undefined ? m.mediaTime : video.currentTime) * fps; if (!turning) paint(); next(); }
    function next() { if (asked || gone) return; if (video.requestVideoFrameCallback) { asked = true; video.requestVideoFrameCallback(frame); } else if (!video.paused) { asked = true; requestAnimationFrame(frame); } }
    video.addEventListener('playing', function () { box.classList.add('film-on'); next(); });
    video.addEventListener('seeked', function () { if (wish !== null) { var w = wish; wish = null; seek(w); } else { if (!video.requestVideoFrameCallback && !turning) { f = video.currentTime * fps; paint(true); } next(); } });
    video.addEventListener('ended', function () { want = false; box.classList.remove('film-on'); f = data && data.poster || 0; video.currentTime = 0; state(); paint(true); });
    video.addEventListener('error', function () { if (!video.getAttribute('src')) return; bad = true; box.classList.remove('film-on'); f = data && data.poster || 0; back(true); state(); paint(true); });

    /* ---- the line ---- */
    function seek(g) { g = lim(g, 0, N - 1); attach(); f = g; box.classList.add('film-on'); if (!turning) paint(true); if (video.seeking) wish = g; else if (video.readyState) video.currentTime = (g + .5) / fps; else { show.at = (g + .5) / fps; video.removeAttribute('src'); attach(); } }
    if (line) {
      var aim = function (e) { var b = line.getBoundingClientRect(); seek((e.clientX - b.left) / b.width * (N - 1)); }, press = null;
      line.addEventListener('pointerdown', function (e) { if (e.button || !data) return; press = { x: e.clientX, on: e.pointerType === 'mouse', f: f, mark: marks.filter(function (m) { return m.e === e.target; })[0] }; if (press.on) { line.setPointerCapture(e.pointerId); grab = true; go(); if (press.mark) seek(press.mark.frame); else aim(e); } });
      line.addEventListener('pointermove', function (e) { if (!press) return; if (!press.on && Math.abs(e.clientX - press.x) > 6) { press.on = grab = true; line.setPointerCapture(e.pointerId); go(); } if (press.on && (e.pointerType !== 'mouse' || Math.abs(e.clientX - press.x) > 2)) aim(e); });
      line.addEventListener('pointerup', function (e) { if (press && !press.on) { if (press.mark) seek(press.mark.frame); else aim(e); } press = null; grab = false; go(); });
      line.addEventListener('pointercancel', function () { if (press && press.on) seek(press.f); press = null; grab = false; go(); });
      line.addEventListener('keydown', function (e) { var k = e.key, m = marks.map(function (m) { return m.frame; }), g = { ArrowRight: f + fps, ArrowUp: f + fps, ArrowLeft: f - fps, ArrowDown: f - fps, Home: 0, End: N - 1, PageUp: m.filter(function (x) { return x > f + 2; })[0], PageDown: m.filter(function (x) { return x < f - fps / 2; }).pop() }; if (!(k in g) || !data) return; e.preventDefault(); if (k === 'PageUp' && g[k] === undefined) g[k] = N - 1; seek(g[k] || 0); });
    }

    /* ---- turning by hand: the scene itself (vivo.js), drawn at the film's own instant over the running film ---- */
    var turning = false, scene = null, canvas = null, asleep = true, turn = [0, 0], sent = [0, 0], held = null, rest = 0, home = null, then = 0, dir = o.turn === true ? here.replace(/[^/]*$/, '') : o.turn;
    if (dir && !wall && root.WebGL2RenderingContext) { box.classList.add('film-turns'); stage.tabIndex = 0; hint = add(stage, 'p', 'film-hint'); }
    function wake() { /* fetched and made ready at the first sign that somebody wants to turn it */
      if (!asleep || !hint || !data) return; asleep = false; var mine = name + square, cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
      script(dir + 'vivo.js').then(function () { return root.Vivo(dir, name, square ? 'q' : ''); }).then(function (v) { if (gone || mine !== name + square) return; stage.insertBefore(cv, poster); canvas = cv; fitted(); scene = v.start(cv, { sharpest: view.w > 1000 ? 1.5 : 2 }); scene.pause(); if (turn[0] || turn[1]) enter(); })
        .catch(function (e) { cv.remove(); if (mine === name + square) still(e); });
    }
    function still(e) { box.classList.remove('film-turns'); stage.removeAttribute('tabindex'); if (hint) hint.remove(); hint = null; held = null; if (root.console) console.warn('film: no live scene, ' + (e && e.message)); }
    function fitted() { if (canvas) { canvas.style.cssText = 'left:' + view.x + 'px;top:' + view.y + 'px;width:' + view.w + 'px;height:' + view.h + 'px;right:auto;bottom:auto'; if (scene) scene.resize(); } }
    function enter() { if (turning || !scene || bad) return; turning = true; then = performance.now(); sent = [0, 0]; requestAnimationFrame(swing); }
    function swing(now) {
      if (!turning) return; var d = Math.min(.1, Math.max(0, now - then) / 1000); then = now; if (!held && !home && (rest -= d) <= 0) { turn[0] -= 360 * Math.round(turn[0] / 360); home = { from: turn.slice(), t: 0 }; }
      if (home) { home.t += d / 1.3; var k = home.t >= 1 ? 0 : 1 - home.t * home.t * (3 - 2 * home.t); turn = [home.from[0] * k, home.from[1] * k]; }
      var lit = box.classList.contains('film-on'), t = lit ? video.currentTime : f / fps; f = t * fps; scene.playing = true; scene.turn(turn[0] - sent[0], turn[1] - sent[1]); sent = turn.slice(); scene.playing = false; scene.seek(t); /* one drawing for both */
      var w = {}; scene.where().forEach(function (q) { w[q.id] = q.seen ? [q.x * 1000, q.y * 1000] : null; }); paint(false, w); box.classList.add('film-turned'); if (home && home.t >= 1) back(); else requestAnimationFrame(swing);
    }
    function back(now) { held = home = null; turn = [0, 0]; if (!turning) return; turning = false; scene.playing = true; scene.turn(-sent[0], -sent[1]); scene.playing = false; box.classList.remove('film-turned'); if (!now) paint(); }
    function put() { back(true); if (scene) scene.destroy(); if (canvas) canvas.remove(); scene = canvas = null; asleep = true; }
    function push(x, y) { turn = [turn[0] - x, lim(turn[1] + y, -100, 100)]; home = null; rest = want ? 3 : 9; box.classList.add('film-known'); wake(); enter(); }
    if (hint) {
      stage.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') wake(); });
      stage.addEventListener('pointerdown', function (e) { if (e.button || !e.isPrimary || !hint) return; held = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; });
      stage.addEventListener('pointermove', function (e) { if (!held || e.pointerId !== held.id) return; var x = e.clientX - held.x, y = e.clientY - held.y; if (!held.on) { if (Math.hypot(x, y) < 5 || (e.pointerType !== 'mouse' && Math.abs(x) < Math.abs(y))) return; held.on = true; stage.setPointerCapture(e.pointerId); box.classList.add('film-held'); } held.x = e.clientX; held.y = e.clientY; push(x * 200 / Math.max(view.w, 500), y * 200 / Math.max(view.w, 500)); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { stage.addEventListener(k, function (e) { if (held && e.pointerId === held.id) { held = null; box.classList.remove('film-held'); } }); });
      stage.addEventListener('keydown', function (e) { var x = { ArrowLeft: -6, ArrowRight: 6 }[e.key]; if (x && e.target === stage) { e.preventDefault(); push(x, 0); } else if (e.key === 'Escape') { if (turning) rest = 0; } });
    }

    /* ---- the error in the energy, method by method, growing in step with the film: thin = now, thick = the largest so far. One step of the scale is a hundred times ---- */
    function energy(to, src) {
      var svg = 'http://www.w3.org/2000/svg', id = 'film-clip-' + (energy.n = (energy.n || 0) + 1), c = add(to, 'div', 'film-chart'), s = document.createElementNS(svg, 'svg'), D, W, H, left, top, low, rect, rows = [], scale = [], under = [], g = 0, ro = new ResizeObserver(draw), me = { draw: draw, step: step, remove: function () { ro.disconnect(); c.remove(); charts = charts.filter(function (x) { return x !== me; }); } };
      s.setAttribute('role', 'img'); c.appendChild(s); charts.push(me);
      function part(x) { x *= 100; return digits(o, x, x >= 10 ? 0 : x >= 1 ? 1 : x > 0 ? Math.min(6, 1 - Math.floor(Math.log10(x))) : 0) + '%'; }
      function y(v) { return low - (Math.log10(Math.max(v, 1e-7)) + 7) / 7 * (low - top); } function x(k) { return left + k / D.moving * (W - left); }
      function el(tag, cls, to) { var e = document.createElementNS(svg, tag); if (cls) e.setAttribute('class', cls); return (to || s).appendChild(e); }
      function word_(t, id) { var e = add(c, 'span'); e.textContent = t; e.setAttribute('aria-hidden', 'true'); if (id) e.style.setProperty('--c', 'var(--film-' + id + ',currentColor)'); return e; }
      function draw() {
        if (!D || gone) return; W = c.clientWidth; H = c.clientHeight; if (!W) return; s.textContent = ''; s.setAttribute('viewBox', '0 0 ' + W + ' ' + H); [].slice.call(c.querySelectorAll('span')).forEach(function (e) { e.remove(); }); rows = []; var t = [1, .01, 1e-4, 1e-6].map(function (v) { return [v, word_(digits(o, v * 100, v < .01 ? -Math.log10(v * 100) : 0) + '%')]; }), h = t[0][1].offsetHeight; left = Math.max.apply(0, t.map(function (q) { return q[1].offsetWidth; })) + h * .6; top = h * .6; low = H - h * 1.5;
        t.forEach(function (q) { q[1].style.transform = 'translate(' + (left - h * .6 - q[1].offsetWidth) + 'px,' + (y(q[0]) - h * .5) + 'px)'; el('path').setAttribute('d', 'M' + left + ' ' + y(q[0]).toFixed(1) + 'H' + W); }); el('path').setAttribute('d', 'M' + left + ' ' + low.toFixed(1) + 'H' + W);
        var end = left - 9; (D.marks || []).forEach(function (m) { el('path').setAttribute('d', 'M' + x(m.frame).toFixed(1) + ' ' + low.toFixed(1) + 'v' + (h * .3).toFixed(1)); var t = word(m.id); if (!t) return; var e = word_(t), w = e.offsetWidth, l = lim(x(m.frame) - w / 2, left, W - w); if (l < end + 4) e.remove(); else { end = l + w; e.style.transform = 'translate(' + l + 'px,' + (low + h * .45) + 'px)'; } });
        var clip = el('clipPath'); clip.id = id; rect = el('rect', '', clip); rect.setAttribute('height', H); var G = el('g'); G.setAttribute('clip-path', 'url(#' + id + ')');
        D.methods.forEach(function (m) { ['e', 'top'].forEach(function (k) { var p = el('path', k === 'e' ? 'film-each' : 'film-most', G); p.style.setProperty('--c', 'var(--film-' + m.id + ',currentColor)'); p.setAttribute('d', m[k].map(function (v, i) { return (i ? 'L' : 'M') + x(Math.min(i * D.every, D.moving)).toFixed(1) + ' ' + y(Math.abs(v)).toFixed(1); }).join('')); }); var e = word_('', m.id), a = add(e, 'b'), n = document.createTextNode(''); a.textContent = word(m.id) || m.id; e.appendChild(n); rows.push({ m: m, e: e, n: n, h: h }); });
        s.setAttribute('aria-label', word('energy') + ': ' + D.methods.map(function (m) { return (word(m.id) || m.id) + ' ' + part(m.top[m.top.length - 1]); }).join(', ')); step(f);
      }
      function step(k) {
        g = k; if (!rect || !W) return; var i = lim(Math.floor(g / D.every), 0, D.methods[0].top.length - 1), last = null; rect.setAttribute('width', Math.max(0, x(Math.min(g, D.moving)) + 1.5));
        rows.map(function (r) { var v = r.m.top[i], t = ' ' + part(v), a; if (t !== r.t) { r.n.data = r.t = t; r.w = r.e.offsetWidth; } a = y(v) - r.h * 1.15; if (a < top + 3) a = y(v) + r.h * .3; return { r: r, a: a }; }).sort(function (p, q) { return p.a - q.a; }).forEach(function (q) { if (last !== null && q.a < last + q.r.h) q.a = last + q.r.h; last = q.a; var t = 'translate(' + (W - q.r.w) + 'px,' + q.a.toFixed(1) + 'px)'; if (t !== q.r.at) q.r.e.style.transform = q.r.at = t; }); c.style.setProperty('--film-lit', box.classList.contains('film-on') ? lim(Math.min(g, N - 1 - g) / 12, 0, 1) : 1);
      }
      if (src && src.methods) { D = src; ro.observe(c); } else read(src || url.of('energy.json')).then(function (d) { D = d; if (!gone) { ro.observe(c); draw(); } }).catch(function () { c.remove(); }); return me;
    }

    /* ---- when to play ---- */
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { seen = e.isIntersecting && (e.intersectionRatio >= .3 || e.intersectionRect.height > innerHeight * .4); }); go(); }, { threshold: [0, .15, .3, .5, .8] }), io2 = new IntersectionObserver(function (es) { near = es[es.length - 1].isIntersecting; go(); }, { rootMargin: '300px 0px' }), ro = new ResizeObserver(measure);
    function hide() { go(); } function shape() { if (!wall && o.square === undefined && square !== narrow.matches) show(name, true); }
    io.observe(stage); io2.observe(stage); ro.observe(box); document.addEventListener('visibilitychange', hide); narrow.addEventListener('change', shape); if (document.fonts) document.fonts.ready.then(measure);

    Object.assign(api, {
      show: function (n, words) { if (words) o.words = words; show(n); if (!calm.matches) want = o.play !== false; go(); }, speak: function (l, words) { o.lang = l; if (words) o.words = words; speak(); },
      play: function () { want = true; go(); }, pause: function () { want = false; go(); }, again: function () { back(true); want = true; if (video.getAttribute('src')) seek(0); go(); }, go: seek,
      on: function (what, fn) { ears[what].push(fn); if (data) { at = null; paint(true); } return api; }, words: word, number: function (x, d) { return digits(o, x, d); },
      energy: energy,
      remove: function () { charts.slice().forEach(function (c) { c.remove(); }); gone = true; io.disconnect(); io2.disconnect(); ro.disconnect(); put(); document.removeEventListener('visibilitychange', hide); narrow.removeEventListener('change', shape); video.pause(); video.removeAttribute('src'); video.load(); box.textContent = ''; box.classList.remove('film', 'film-on', 'film-square', 'film-turns', 'film-turned'); }
    });
    Object.defineProperties(api, { data: { get: function () { return data; } }, frame: { get: function () { return f; } }, time: { get: function () { return data ? clock(f) : 0; } }, playing: { get: function () { return !video.paused; } }, failed: { get: function () { return !!bad; } }, turned: { get: function () { return turning; } }, video: { value: video }, element: { value: box } });
    if (o.name) show(o.name); return api;
  }
  root.Film = Film;
})(window);
