// The switchboard. The links are in the page itself; here are the cord, the lamps, the search, the dial, the tape of the calls and the terminal.
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], body = document.body, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
  let lang = store.get('cp-language-v1') === 'it' ? 'it' : 'en'; const T = (it, en) => lang === 'it' ? it : en;

  let look = window.LOOK === 'retro' ? 'retro' : 'classic'; const retro = () => look === 'retro'; // the light page opens; the switchboard only for who asked for it

  // language of the page (the names of the programme stay in Italian)
  document.documentElement.lang = lang;
  if (lang === 'it') {
    $$('[data-t]').forEach(e => { e.innerHTML = WORDS[e.dataset.t]; }); $$('[data-a]').forEach(e => e.setAttribute('aria-label', WORDS[e.dataset.a]));
    $('#search').placeholder = 'Cerca argomento...'; $('#search').setAttribute('aria-label', 'Cerca argomento'); $('#console input').setAttribute('aria-label', 'Comando: scrivi help'); $('.shut').setAttribute('aria-label', 'Chiudi');
  }
  const speak = l => { store.set('cp-language-v1', l); location.reload(); };
  $$('[data-language]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.language === lang); b.onclick = () => speak(b.dataset.language); });
  addEventListener('pageshow', e => { if (e.persisted && (store.get('cp-language-v1') || lang) !== lang) location.reload(); }); // back with the browser's button: the language may have changed elsewhere

  // the lines
  const lines = $$('.line').map(el => ({ el, n: +el.dataset.n, a: el.querySelector('.strip'), name: el.querySelector('.strip span').textContent, topic: el.closest('.topic')?.querySelector('h4').textContent || '', mod: +el.closest('.modulo-card').dataset.modulo }));
  const at = n => lines.find(l => l.n === +n), url = (l, k = net) => l.a.dataset[k]; let net = 'en', now = null;
  $('#linkCount').textContent = lines.filter(l => l.topic).length;
  const seen = new Set((store.get('wikimap-seen') || '').split(',').filter(Boolean).map(Number)), shutters = () => { lines.forEach(l => l.el.classList.toggle('seen', seen.has(l.n))); store.set('wikimap-seen', [...seen].join()); };
  shutters();
  const opened = l => { seen.add(l.n); shutters(); };

  // sound: only after it is asked for
  let sound = false; const box = {}; const play = k => { if (!sound) return; const a = box[k] ||= new Audio('wikimap/' + k + '.mp3'); a.currentTime = 0; a.play().catch(() => { }); };

  // the open line
  const ticket = $('#ticket'), idle = ticket.innerHTML, mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const link = (l, k, c) => { const a = mk('a', c); a.lang = k; a.append(mk('small', '', k.toUpperCase()), decodeURIComponent(url(l, k).split('/wiki/')[1]).replace(/_/g, ' ').replace('#', ' · ')); a.href = url(l, k); a.target = '_blank'; a.rel = 'noopener'; a.onclick = () => opened(l); return a; };
  function preview(l) {
    if (!l) { ticket.innerHTML = idle; return; }
    const p = mk('p', 'name'); p.lang = 'it'; p.append(mk('b', '', l.n), l.name);
    const w = mk('p', 'where', l.topic ? l.topic.substring(0, 80) + (l.topic.length > 80 ? '…' : '') : ''); w.lang = 'it';
    const g = mk('div', 'go'), other = net === 'en' ? 'it' : 'en'; g.append(link(l, net, 'main'), link(l, other, ''));
    const twins = lines.filter(x => x !== l && url(x) === url(l)); if (twins.length) { const s = mk('span', 'same', T('stessa pagina: ', 'same page: ')); twins.forEach((x, i) => { const b = mk('button', '', x.n); b.type = 'button'; b.setAttribute('aria-label', x.n + ' ' + x.name); b.onclick = () => { halt(); call(x); }; s.append(i ? '  ' : '', b); }); g.append(s); }
    ticket.replaceChildren(p, w, g); if (!l.topic) w.remove();
  }
  // the tape: every call is written on it, rew runs it back
  const tape = (store.get('wikimap-tape') || '').split(',').filter(Boolean).map(Number).filter(at).slice(-200);
  function call(l, { write = true, show = true } = {}) {
    if (l === now) { if (l && show) reveal(l); return; }
    if (l && field.value) clear(); now?.el.classList.remove('on'); now?.a.removeAttribute('aria-current'); play(l ? 'spina_entra' : 'spina_esce'); now = l;
    if (l) { l.el.classList.add('on'); l.a.setAttribute('aria-current', 'true'); if (write) { tape.push(l.n); store.set('wikimap-tape', tape.slice(-200).join()); } setTimeout(() => play('rele'), 180); }
    preview(l); plug(l); if (l && show) requestAnimationFrame(() => reveal(l));
  }
  function reveal(l) { const r = l.el.getBoundingClientRect(), low = shelf.getBoundingClientRect().top; if (r.top < 60 || r.bottom > low - 12) scrollTo({ top: scrollY + r.top - low * .42, behavior: calm ? 'instant' : 'smooth' }); }
  $('#moduliContainer').addEventListener('click', e => { const a = e.target.closest('.strip'); if (!a) return; const l = at(a.closest('.line').dataset.n); halt(); if (e.ctrlKey || e.metaKey || e.shiftKey || l === now) return opened(l); e.preventDefault(); call(l); });
  $('#moduliContainer').addEventListener('auxclick', e => { const a = e.target.closest('.strip'); if (a && e.button === 1) opened(at(a.closest('.line').dataset.n)); });

  let timer, mode = 'pause'; const keys = $$('.keys button');
  const set = m => { mode = m; keys.forEach(b => b.setAttribute('aria-pressed', b.dataset.k === m)); }, halt = () => { clearTimeout(timer); set('pause'); };
  function run(m) {
    halt(); if (m === 'pause') return; set(m);
    const step = () => {
      if (document.hidden) { timer = setTimeout(step, 1000); return; }
      if (m === 'rew') { if (tape.at(-1) === now?.n) tape.pop(); const l = at(tape.at(-1)); store.set('wikimap-tape', tape.join()); call(l || null, { write: false }); if (!l) return halt(); timer = setTimeout(step, 700); }
      else { const l = lines[now ? lines.indexOf(now) + 1 : 0]; if (!l) return halt(); call(l); timer = setTimeout(step, 5000); }
    }; step();
  }
  keys.forEach(b => b.onclick = () => run(b.dataset.k)); set('pause');

  // the cord: the photographed braid laid along a curve, from the jack to the metal stile and down behind the shelf
  const cv = $('#cord'), g = cv.getContext('2d'), shelf = $('#shelf'), foot = $('main'), braid = new Image(); let W = 0, H = 0, D = 1, from = null, t0 = -1e9, raf = 0; braid.onload = () => draw();
  function size() { if (!retro()) { cv.width = cv.height = 0; return; } D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; cv.style.width = W + 'px'; cv.style.height = H + 'px'; draw(); }
  const jack = l => { const r = l.el.querySelector('.jack').getBoundingClientRect(), s = l.el.closest('.modulo-card').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, g: s.left + 10 }; };
  function plug(l) { from = l && last ? { ...last } : null; t0 = performance.now(); if (!l) last = null; if (calm) t0 = -1e9; tick(); }
  let last = null;
  function tick() { cancelAnimationFrame(raf); if (!retro()) return; const f = () => { draw(); if (performance.now() - t0 < 1700 && !document.hidden) raf = requestAnimationFrame(f); }; f(); }
  function draw() {
    if (!retro()) return; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); if (!now || !braid.width) return;
    const t = (performance.now() - t0) / 1000, end = jack(now), low = shelf.getBoundingClientRect().top + 3, k = Math.min(1, t / .3), e = k * k * (3 - 2 * k), a = from || { x: end.g, y: low, g: end.g };
    const x = a.x + (end.x - a.x) * e, y = a.y + (end.y - a.y) * e - Math.sin(Math.PI * k) * 26, gx = a.g + (end.g - a.g) * e; last = { x: end.x, y: end.y, g: end.g };
    if (y > low - 4) return; const drop = Math.min(100, low - y), sway = 13 * Math.exp(-2.6 * t) * Math.cos(9 * t), y1 = y + drop, L1 = Math.max(0, low - y1);
    const P = [], bez = (p, q, r, s, u) => { const v = 1 - u; return v * v * v * p + 3 * v * v * u * q + 3 * v * u * u * r + u * u * u * s; };
    for (let i = 0; i <= 40; i++) { const u = i / 40; P.push([bez(x, x - 1, gx, gx, u), bez(y, y + drop * .46, y + drop * .42, y1, u)]); }
    for (let s = 8; s < L1 + 8; s += 8) { const u = Math.min(1, s / L1); P.push([gx + sway * Math.sin(Math.PI * u), y1 + u * L1]); }
    g.save(); g.beginPath(); g.rect(0, 0, W, Math.max(0, foot.getBoundingClientRect().bottom)); g.clip(); // the cord goes in behind the lower edge of the board, never over the credits
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = 11; g.beginPath(); P.forEach(([p, q], i) => g[i ? 'lineTo' : 'moveTo'](p + 4, q + 4)); g.stroke();
    if (body.classList.contains('dark')) g.filter = 'brightness(.7)';
    let s = 0, i = 0, r = 0; const w = 11, z = 64 / w, B = 100, F = braid.height - B - 10; // B: sleeve and collar at the top of the photograph
    while (i < P.length - 1) { const [p, q] = P[i], [m, n] = P[i + 1], d = Math.hypot(m - p, n - q); if (r >= d) { r -= d; i++; continue; } const X = p + (m - p) * r / d, Y = q + (n - q) * r / d;
      if (Y > -12 && Y < H + 12) { let v = s * z, wide = w; if (v < B) wide = w * 1.28; else { v = (v - B) % (2 * F); v = B + (v < F ? v : 2 * F - v - 1); } g.save(); g.translate(X, Y); g.rotate(Math.atan2(n - q, m - p) - Math.PI / 2); g.drawImage(braid, 0, v, 64, 14, -wide / 2, 0, wide, 2.6); g.restore(); }
      r += 1.8; s += 1.8; }
    g.restore();
  }
  addEventListener('resize', size); addEventListener('scroll', () => { if (retro() && now && performance.now() - t0 > 1700) { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); } }, { passive: true });
  new ResizeObserver(() => { document.documentElement.style.setProperty('--shelf', shelf.offsetHeight + 'px'); draw(); }).observe(shelf); size();

  // links in English or in Italian
  const nets = $$('.lang-btn'); function wire(k) { net = k; lines.forEach(l => { l.a.href = url(l); }); nets.forEach(b => { b.classList.toggle('active', b.dataset.lang === k); b.setAttribute('aria-pressed', b.dataset.lang === k); }); preview(now); if (field.value.trim()) search(field.value); }
  nets.forEach(b => b.onclick = () => wire(b.dataset.lang));

  // search: the matching names stay in the light, the list opens under the strip
  const field = $('#search'), list = $('#previewResults');
  const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-_\u2013\s]+/g, ' ').trim(), title = l => fold(decodeURIComponent(url(l).split('/wiki/')[1])); // accents and hyphens do not matter; the title of the article counts too, in the language of the links
  const hits = q => { q = fold(q); if (!q) return []; const r = []; let topic = ''; lines.forEach(l => { if (l.topic && l.topic !== topic) { topic = l.topic; if (fold(topic).includes(q)) r.push({ l, name: topic.substring(0, 80) + (topic.length > 80 ? '…' : ''), tipo: T('argomento', 'topic') }); } if (fold(l.name).includes(q) || title(l).includes(q) || String(l.n) === q) r.push({ l, name: l.name, tipo: l.topic ? T('sottovoce', 'sub-topic') : T('modulo', 'module') }); }); return r; };
  function search(q) {
    const r = hits(q), on = new Set(r.filter(x => x.name === x.l.name).map(x => x.l)); lines.forEach(l => l.el.classList.toggle('off', !!q.trim() && !on.has(l)));
    list.replaceChildren(...(!q.trim() ? [] : r.length ? r.map(x => { const d = mk('div', 'preview-item'), a = mk('a'), n = mk('span', '', x.name); n.style.cssText = 'display:inline;padding:0;min-height:0'; n.lang = 'it'; a.href = url(x.l); a.target = '_blank'; a.rel = 'noopener'; a.append(mk('b', '', x.l.n), n, mk('small', '', x.tipo)); a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return opened(x.l); e.preventDefault(); halt(); field.blur(); clear(); call(x.l); }; d.append(a); return d; }) : [(() => { const d = mk('div', 'preview-item'); d.append(mk('span', '', T('Nessun risultato', 'No result'))); return d; })()]));
  }
  const clear = () => { field.value = ''; search(''); };
  field.addEventListener('input', () => search(field.value)); field.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const q = fold(field.value), as = [...list.querySelectorAll('a')]; (as.find(x => fold(x.querySelector('span').textContent) === q) || as[0])?.click(); } if (e.key === 'Escape') clear(); });

  // the dial: three figures make the number of a name
  const dial = $('#dial'), ring = $('.ring'), shown = $('#dialled'); let digits = '', wait, turning = false; const next = [];
  $$('.face button').forEach((b, i) => { const a = i * Math.PI / 6; b.style.left = 55.1 + 30.6 * Math.cos(a) + '%'; b.style.top = 50.5 - 29.3 * Math.sin(a) + '%'; b.onclick = () => turn(i, b.dataset.d); });
  function turn(i, d) {
    if (turning) { if (next.length < 3) next.push([i, d]); return; } const full = 30 * i + 52, done = () => { turning = false; ring.style.setProperty('--turn', '0deg'); dialled(d); if (next.length) turn(...next.shift()); }; if (calm) return done(); turning = true; const s = performance.now(), go = 260 + full * 1.1, back = 200 + full * 1.7;
    const f = () => { const t = performance.now() - s; if (t >= go + back) return done(); ring.style.setProperty('--turn', (t < go ? full * Math.sin(Math.PI / 2 * t / go) : full * (1 - (t - go) / back)) + 'deg'); requestAnimationFrame(f); }; f();
  }
  function dialled(d) { clearTimeout(wait); digits += d; shown.textContent = digits; if (digits.length < 3) { wait = setTimeout(() => { digits = shown.textContent = ''; }, 6000); return; } const l = at(digits); digits = ''; if (!l) { shown.append(mk('small', '', T('non c\'è', 'no such line'))); return; } halt(); dial.classList.remove('big'); call(l); }
  $('.wake').onclick = () => dial.classList.add('big');

  // look and light, remembered. The photographs, the typefaces and the sheet of the switchboard are asked for by its button, and the cord goes towards the jack as they arrive
  const lampKey = $('#themeToggle'), lookKey = $('#lookKey'), base = $('#cssBase'), words = lookKey.querySelector('small').innerHTML; let coming = false;
  const lay = (l, on) => { if (!l) return; const m = on ? 'all' : 'not all'; if (l.sheet) l.sheet.media.mediaText = m; else l.media = m; };
  function tint() { $('meta[name=theme-color]').content = retro() ? '#5a3019' : body.classList.contains('dark') ? '#1e1e1e' : '#f8f9f9'; }
  function design(d) {
    const held = scrollY > 300 && lines.find(l => l.el.getBoundingClientRect().top > 0), y = held && held.el.getBoundingClientRect().top; look = d;
    if (retro()) { $$('.face img[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); }); braid.src ||= 'wikimap/cord.webp'; }
    lay($('#cssRetro'), retro()); lay(base, !retro()); body.classList.toggle('design-retro', retro()); body.classList.toggle('design-classic', !retro());
    tint(); size(); if (held) scrollBy({ top: held.el.getBoundingClientRect().top - y, behavior: 'instant' }); if (now) plug(now);
  }
  const choose = d => { coming = false; design(d); store.set('wikimap-look', d); };
  const PHOTOS = 'black cord dial down front jack keys lamp0 lamp1 oak ring stile strip up'.split(' '), FONTS = ['strip', 'strip-b', 'plate'], kept = [];
  const link_ = (rel, href, more) => new Promise((ok, no) => { const l = Object.assign(mk('link'), { rel, href: 'wikimap/' + href, onload: ok, onerror: () => { l.remove(); no(); } }, more); document.head.append(l); });
  const photo = k => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = no; i.src = 'wikimap/' + k + '.webp'; kept.push(i); });
  async function ask() {
    if (retro()) return choose('classic'); if (coming) return; coming = true;
    const says = lookKey.querySelector('small'), put = q => lookKey.style.setProperty('--in', q); let n = 0, lost = false; says.style.minHeight = says.offsetHeight + 'px'; lookKey.setAttribute('aria-busy', 'true'); says.textContent = T('carico…', 'loading…');
    const all = [$('#cssRetro') ? Promise.resolve() : link_('stylesheet', 'retro.css', { id: 'cssRetro', media: 'not all' }), ...FONTS.map(f => link_('preload', f + '.woff2', { as: 'font', type: 'font/woff2', crossOrigin: '' })), ...PHOTOS.map(photo)];
    try { await Promise.all(all.map(p => p.then(() => { n++; if (lost) return; put(n / all.length * .8); says.textContent = T('carico… ', 'loading… ') + Math.round(n / all.length * 100) + '%'; }))); put(1); lookKey.classList.add('in'); await new Promise(r => setTimeout(r, calm ? 0 : 520)); if (coming) choose('retro'); }
    catch { lost = true; kept.length = 0; }
    coming = false; lookKey.removeAttribute('aria-busy'); lookKey.classList.remove('in'); put(0); says.style.minHeight = ''; says.innerHTML = lost ? T('Non è arrivato tutto. Tocca per riprovare.', 'Not everything arrived. Touch to try again.') : words;
  }
  lookKey.onclick = ask; design(look);
  function light(dark) { body.classList.toggle('dark', dark); lampKey.setAttribute('aria-pressed', !dark); tint(); draw(); }
  light(store.get('theme') === 'dark' || !store.get('theme') && matchMedia('(prefers-color-scheme:dark)').matches);
  const flip = () => { light(!body.classList.contains('dark')); store.set('theme', body.classList.contains('dark') ? 'dark' : 'light'); }; lampKey.onclick = flip;

  // the terminal
  const con = $('#console'), out = con.querySelector('.out'), cmd = con.querySelector('input'), shut = con.querySelector('.shut'), past = []; let k = 0;
  const hide = () => { out.hidden = shut.hidden = true; }, put = (...x) => { const d = mk('div'); d.append(...x); out.append(d); out.hidden = shut.hidden = false; out.scrollTop = out.scrollHeight; };
  const go = s => { hide(); cmd.blur(); $(s).scrollIntoView({ behavior: calm ? 'instant' : 'smooth' }); }, open = l => { if (!l) return T('nessuna linea aperta', 'no open line'); opened(l); window.open(url(l), '_blank', 'noopener'); };
  const show = r => { if (!r.length) return T('Nessun risultato', 'No result'); r.forEach(x => { const b = mk('button', 'hit', x.l.n + '  ' + x.name); b.type = 'button'; b.onclick = () => { hide(); halt(); call(x.l); }; put(b); }); };
  const cmds = {
    help: () => names().map(c => c.replace(/ /g, '\u00a0')).join('   '), find: (...w) => w.length ? show(hits(w.join(' '))) : T('cerca spin', 'find spin'),
    call: n => { const l = at(n); if (!l) return T('chiama 103', 'call 103'); hide(); cmd.blur(); halt(); call(l); }, open: n => open(n ? at(n) : now),
    module: n => /^[1-4]$/.test(n) ? go('#m' + n) : T('modulo 1-4', 'module 1-4'), notes: () => go('.descrizione'), 'back to top': () => { hide(); scrollTo(0, 0); },
    play: () => { hide(); cmd.blur(); run('play'); }, pause: () => run('pause'), rew: () => { if (!tape.length) return T('rew: il nastro è all\'inizio', 'rew: the tape is at its start'); hide(); cmd.blur(); run('rew'); },
    visited: () => seen.size + ' / ' + lines.length, 'reset visited': () => { seen.clear(); shutters(); return '0 / ' + lines.length; },
    links: x => { if (!/^(en|it)$/.test(x)) return 'links en, links it'; wire(x); return 'links ' + x; }, retro: () => { if (!retro()) { ask(); return T('il centralino arriva…', 'the switchboard is coming…'); } }, base: () => choose('classic'), light: flip,
    sound: () => { sound = !sound; play('rele'); return T('suono ', 'sound ') + (sound ? 'on' : 'off'); }, english: () => speak('en'), italiano: () => speak('it'),
    sheet: n => { if (!/^[12]$/.test(n)) return T('formulario 1-2', 'sheet 1-2'); location.href = `Formulario${n}_V7.1.html`; }, fdsdm: () => { location.href = '../index.html'; }, clear: () => { out.replaceChildren(); hide(); },
  };
  const IT = { find: 'cerca', call: 'chiama', open: 'apri', module: 'modulo', notes: 'note', visited: 'visti', 'reset visited': 'azzera visti', 'back to top': 'torna su', links: 'link', light: 'luce', sound: 'suono', sheet: 'formulario' }, all = { exit: 'fdsdm', hub: 'fdsdm', '?': 'help', rewind: 'rew', reset: 'reset visited', azzera: 'reset visited', raise: 'reset visited', rialza: 'reset visited', top: 'back to top' }; // the last ones are the words of before
  const names = () => Object.keys(cmds).filter(c => c !== T('italiano', 'english')).map(c => T(IT[c] || c, c)).sort(); Object.keys(cmds).forEach(c => { all[c] = c; if (IT[c]) all[IT[c]] = c; });
  con.addEventListener('submit', e => { e.preventDefault(); const v = cmd.value.trim(); cmd.value = ''; con.classList.remove('typed'); if (!v) return hide(); past.push(v); k = past.length; const whole = v.toLowerCase().replace(/\s+/g, ' '), two = Object.hasOwn(all, whole), [c, ...a] = two ? [whole] : v.replace(/^(sheet|formulario)(?=[12]$)/i, '$1 ').split(/\s+/), f = Object.hasOwn(all, c.toLowerCase()) && all[c.toLowerCase()]; put(mk('span', 'prompt', 'wikimap> '), v);
    let r; if (f) r = cmds[f](...a); else if (/^\d+$/.test(v)) r = at(v) ? cmds.call(v) : v + ': ' + T('non c\'è', 'no such line'); else r = hits(v).length ? show(hits(v)) : `wikimap: command not found: ${c}`; if (r) put(r); });
  cmd.addEventListener('input', () => con.classList.toggle('typed', !!cmd.value));
  cmd.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); k = Math.max(0, Math.min(past.length, k + (e.key === 'ArrowUp' ? -1 : 1))); cmd.value = past[k] || ''; } else if (e.key === 'Tab' && cmd.value) { const f = names().filter(c => c.startsWith(cmd.value.toLowerCase())); if (f.length) { e.preventDefault(); if (f.length === 1) cmd.value = f[0] + ' '; else put(f.join('   ')); } } });
  shut.onclick = hide; const v = window.visualViewport, lift = () => shelf.style.setProperty('--up', document.activeElement === cmd ? Math.max(0, innerHeight - v.height - v.offsetTop) + 'px' : '0px'); if (v) { ['resize', 'scroll'].forEach(x => v.addEventListener(x, lift)); ['focus', 'blur'].forEach(x => cmd.addEventListener(x, lift)); }
  addEventListener('keydown', e => { if (e.key === 'Escape') return hide(); if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || document.activeElement.matches('input')) return; cmd.focus({ preventScroll: true }); });
})();
