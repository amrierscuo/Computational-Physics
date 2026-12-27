// The sheet: formulas drawn a little at a time, red light for the oral exam, the tape and the line that blinks.
(() => {
  const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const quiet = matchMedia('(prefers-reduced-motion:reduce)').matches, narrow = matchMedia('(max-width:860px)');
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch { return null } };
  const content = $('#content'), cards = $$('.card'), name = c => $('h2', c).textContent.trim();
  // for the search: the words as they are written, before the formulas are drawn
  const pages = cards.map(c => ({ c, id: c.id, title: name(c), lesson: $('.lesson', c)?.textContent || '', text: (c.textContent + ' ' + c.id).toLowerCase() }));

  // ---------- formulas ----------
  const units = $$('.f,p,li,td,h2,h3', content).filter(e => /\\\(|\$/.test(e.textContent) && !e.querySelector('.f')), formulas = $$('.f');
  const rules = { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\(', right: '\\)', display: false }, { left: '$', right: '$', display: false }], throwOnError: false, preProcess: s => s.replace(/\\qquad/g, '\\allowbreak\\qquad ') };
  const lines = u => $$('.base>.allowbreak', u).forEach(s => s.parentNode.after(make('br'))); // where the author left a wide space a narrow page starts a new line
  // a full stop or a comma never starts a line by itself after a formula
  const stick = u => $$(':not(.katex-display)>.katex', u).forEach(k => {
    let n = k; while (n !== u && !n.nextSibling) n = n.parentNode; const t = n !== u && !k.closest('.unito') && n.nextSibling, m = t && t.nodeType === 3 && /^[.,;:!?)]+/.exec(t.data); if (!m) return;
    if (t.data.length > m[0].length) t.splitText(m[0].length); const s = make('span', 'unito'); n.before(s); s.append(n, t); $$('.katex-html>.base+.base', k).forEach(b => b.before(make('i', '', '\u200b')));
  });
  const block = units.map(u => cards.indexOf(u.closest('.card'))), todo = units.map((_, i) => i);
  const take = () => { const b = cards.indexOf(on); return units[todo.splice(todo.findIndex(i => block[i] >= b), 1)[0]] }; // first what is in front of the reader and after it, then what is before
  const widths = l => { // a formula wider than the page is drawn a little smaller, then goes on a second line, then slides
    const k = l.map(f => [f, $('.katex-display', f)]).filter(x => x[1]), size = l => l.map(([f, e]) => [f, e, f.clientWidth, f.scrollWidth]);
    k.forEach(([f, e]) => { e.style.fontSize = ''; f.classList.remove('va'); if (!red()) f.removeAttribute('tabindex') });
    const wide = size(k).filter(([, , c, s]) => s > c + 1); wide.forEach(([f, e, c, s]) => { if (c / s > .84) e.style.fontSize = c / s * .985 + 'em'; else f.classList.add('va') });
    size(wide).forEach(([f, , c, s]) => { if (s > c + 1) f.classList.add('va') });
    size(wide.filter(([f]) => f.classList.contains('va'))).forEach(([f, e, c, s]) => { if (s > c + 1) e.style.fontSize = Math.max(.66, c / s * .985) + 'em'; if (s * .66 > c) f.tabIndex = 0 });
  };
  const target = () => { try { return location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))) } catch { return null } };
  const first = () => $$('.capitolo,.card,.banco').find(e => e.getBoundingClientRect().bottom > 0);
  // the line being read stays where it is while formulas and letters arrive; whoever scrolls takes another line
  const high = e => e.getBoundingClientRect().top, low = e => e.getBoundingClientRect().bottom, spots = c => $$('.f,p,li,tr,h2,h3,summary', c).filter(e => !e.closest('.figure-panel-body'));
  function reading() { const l = innerHeight * .12; if (scrollY < 40 || high(cards[0]) > l) return null; const k = spots(cards.find(c => low(c) > l) || cards.at(-1)), i = k.findIndex(e => low(e) > l); return k[i] && high(k[i]) < innerHeight ? k[i] : k.at(i < 0 ? i : i - 1) }
  let held = null, want = 0, was = 0, mine = false, moving = false; const grip = (e, y) => { held = e; want = y; was = scrollY };
  function hold(same) { // same: nobody had the time to scroll since the last look, only the browser when the page became shorter
    if (!moving) return; const end = root.scrollHeight - root.clientHeight; if (held && (!held.getClientRects().length || !mine && same !== true && Math.abs(scrollY - was) > .1 && (was < end || scrollY < end - 1))) held = null;
    if (!held) { const e = reading(); if (e) grip(e, high(e)) } if (held) { const d = high(held) - want; if (Math.abs(d) >= 1) scrollBy({ top: d, behavior: 'instant' }) } was = scrollY;
  }
  // a reload, or Back, returns to that line and not to a number of pixels: the formulas have no height yet
  let key, kept = null; try { const id = history.state?.visita || Date.now().toString(36); key = 'formulario1-' + id; kept = JSON.parse(sessionStorage.getItem(key)); history.replaceState({ ...history.state, visita: id }, '') } catch { }
  const save = () => { const e = reading(), c = e && e.closest('.card'); try { sessionStorage.setItem(key, JSON.stringify(e ? [cards.indexOf(c), spots(c).indexOf(e), low(e) < 0 ? 14 : Math.round(high(e))] : 0)) } catch { } };
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save() });

  let most = 8, end = 0;
  function slice() {
    const t0 = performance.now(), now = []; if (end) most = Math.min(40, Math.max(8, t0 - end)); hold(); // as long as the last picture took: a slow phone makes fewer pictures
    while (todo.length && performance.now() - t0 < most) { const u = take(); if (u.dataset.stretto && innerWidth < 480) u.textContent = u.dataset.stretto; renderMathInElement(u, rules); u.classList.add('r'); if (u.classList.contains('f')) { lines(u); now.push(u) } else stick(u) }
    widths(now); hold(true); end = performance.now(); if (todo.length) return setTimeout(slice, 0);
    root.classList.remove('attesa'); if (red()) cover(); setTimeout(again, 1500);
  }
  if (window.renderMathInElement) {
    root.classList.add('attesa'); root.style.overflowAnchor = 'none'; moving = true; const e = kept ? spots(cards[kept[0]])[kept[1]] : kept === null && target(), free = () => { mine = false };
    if (e) { grip(e, kept ? kept[2] : 18); mine = true; if (kept) history.scrollRestoration = 'manual'; hold() } ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, free, { once: true, passive: true })); addEventListener('load', () => setTimeout(free, 200));
    addEventListener('click', e => { if (moving && content.contains(e.target)) grip(e.target, high(e.target)) }, true); document.fonts?.forEach(f => f.loaded.then(() => requestAnimationFrame(hold), () => { })); // what is touched stays under the finger
    setTimeout(slice, 0); for (const f of ['Main', 'Size1', 'Size2', 'Size3', 'Size4', 'Caligraphic']) document.fonts?.load(`1em KaTeX_${f}`); document.fonts?.load('italic 1em KaTeX_Math'); // all the letters at once, not one after the other
  }
  let w = innerWidth, wait; const again = () => { let i = 0; (function part() { hold(); widths(formulas.slice(i, i += 40)); hold(true); if (i < formulas.length) return setTimeout(part, 0); if (moving && !todo.length && document.fonts?.status !== 'loading') { moving = false; root.style.overflowAnchor = ''; if (kept) history.scrollRestoration = 'auto' } })() };
  document.fonts?.addEventListener('loadingdone', () => { clearTimeout(wait); wait = setTimeout(again, 120) }); // measured again with the real letters
  if ('IntersectionObserver' in window) { const near = new IntersectionObserver(l => { const k = l.filter(e => e.isIntersecting && e.target.scrollWidth > e.target.clientWidth + 1).map(e => e.target); if (k.length) widths(k) }, { rootMargin: '300px 0px' }); formulas.forEach(f => near.observe(f)) } // and once more when it comes near, if the letters arrived late
  addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(wait); wait = setTimeout(again, 250) });

  // ---------- the light: table, dark, red ----------
  const red = () => root.dataset.luce === 'rossa', lamp = $('#lanterna'), dark = $('#buio'); let seen = [];
  const develop = (e, on = !e.classList.contains('sviluppata')) => { e.classList.toggle('sviluppata', on); e.setAttribute('aria-pressed', on); e.setAttribute('aria-label', on ? 'Copri la formula' : 'Formula coperta: sviluppa'); seen = seen.filter(x => x !== e); if (on) seen.push(e) };
  function cover() { formulas.forEach(e => { e.tabIndex = 0; e.setAttribute('role', 'button'); develop(e, false) }) }
  function light(l) {
    const was = red(), turns = was !== (l === 'rossa'), e = turns && scrollY > 40 && $$('.f,p,li,tr,h2,h3,figure', content).find(e => e.getBoundingClientRect().bottom > innerHeight * .45), y = e && e.getBoundingClientRect().top; if (e) root.style.overflowAnchor = 'none'; root.dataset.luce = l; store('formulario1-luce', l === 'rossa' ? store('formulario1-luce') || 'tavolo' : l); lamp.setAttribute('aria-pressed', l === 'rossa'); dark.textContent = l === 'buio' ? 'Fondo chiaro' : 'Fondo scuro';
    stop(); if (l === 'rossa') cover(); else if (was) { formulas.forEach(e => { ['role', 'aria-pressed', 'aria-label', 'tabindex'].forEach(a => e.removeAttribute(a)); e.classList.remove('sviluppata') }); seen = []; again() }
    if (e) { scrollBy({ top: e.getBoundingClientRect().top - y, behavior: 'instant' }); setTimeout(() => { if (!moving) root.style.overflowAnchor = '' }, 60) } // covered formulas are taller: what is in the middle of the screen stays there
  }
  const back = () => store('formulario1-luce') || 'tavolo';
  lamp.addEventListener('click', () => light(red() ? back() : 'rossa')); dark.addEventListener('click', () => light(root.dataset.luce === 'buio' ? 'tavolo' : 'buio'));
  content.addEventListener('click', e => { const f = red() && e.target.closest('.f'); if (f) develop(f) });
  content.addEventListener('keydown', e => { if (red() && e.target.matches('.f') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); develop(e.target) } });

  // ---------- the tape: every jump is remembered, REW goes back over it ----------
  const word = $('#parola'), bar = $('#barra'); let past = [], next = [], run = 0, gone, playing = false;
  const say = t => { word.textContent = t; word.classList.add('su'); clearTimeout(gone); gone = setTimeout(() => word.classList.remove('su'), 900) };
  const place = () => { const c = first() || cards[0]; return { c, d: c.getBoundingClientRect().top } };
  function roll(goal, then) { // goal() may move while the formulas are being drawn
    cancelAnimationFrame(run); held = null; mine = false; const from = scrollY, t0 = performance.now(), T = quiet ? 0 : 650;
    (function step(now) { const k = T ? Math.min(1, Math.max(0, now - t0) / T) : 1, s = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; scrollTo({ top: from + (goal() - from) * s, behavior: 'instant' }); if (k < 1) run = requestAnimationFrame(step); else then?.() })(t0);
  }
  const top = e => () => scrollY + e.getBoundingClientRect().top - (e.matches('.capitolo,#toc') ? 0 : 14);
  function go(e, hash) { stop(); past.push(place()); next = []; roll(top(e), () => { if (hash && e.id) history.replaceState(history.state, '', '#' + e.id) }) }
  const revisit = p => roll(() => scrollY + p.c.getBoundingClientRect().top - p.d);
  const current = () => { let r = cards[0]; for (const c of cards) if (c.getBoundingClientRect().top < innerHeight * .35) r = c; else break; return r };
  let clock, last;
  function stop() { if (playing) say('PAUSE'); playing = false; clearTimeout(clock); cancelAnimationFrame(last); bar.classList.remove('gira') }
  const shut = () => formulas.find(e => !e.classList.contains('sviluppata') && e.getBoundingClientRect().top > 0);
  function show(e) { develop(e, true); const r = e.getBoundingClientRect(); if (r.bottom > innerHeight - 90 || r.top < 0) roll(() => scrollY + e.getBoundingClientRect().top - innerHeight * .4) }
  const does = {
    play() {
      if (playing) return stop(); playing = true; bar.classList.add('gira'); say('PLAY');
      if (red()) { (function one() { const e = shut(); if (!e) return stop(); show(e); clock = setTimeout(one, 5000) })(); return }
      let y = scrollY, t = performance.now(); (function step(now) { if (!playing) return; const d = Math.min(100, now - t); t = now; if (Math.abs(scrollY - y) > 3) y = scrollY; y += Math.max(0, d) * .034; scrollTo({ top: y, behavior: 'instant' }); if (scrollY + innerHeight >= root.scrollHeight - 2) return stop(); last = requestAnimationFrame(step) })(t);
    },
    rew() { stop(); say('REW'); if (red() && seen.length) { const e = seen.at(-1); develop(e, false); const r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight - 90) roll(() => scrollY + e.getBoundingClientRect().top - innerHeight * .4); return } const p = past.pop(); if (p) { next.push(place()); return revisit(p) } const c = current(), up = c.getBoundingClientRect().top < -30 ? c : cards[Math.max(0, cards.indexOf(c) - 1)]; roll(top(up)) },
    ff() { stop(); say('FF'); if (red()) { const e = shut(); if (e) $$('.f', e.closest('.card')).forEach(f => develop(f, true)); return } const p = next.pop(); if (p) { past.push(place()); return revisit(p) } const c = cards.find(c => c.getBoundingClientRect().top > 40); if (c) roll(top(c)) },
  };
  $$('[data-do]').forEach(b => b.addEventListener('click', () => does[b.dataset.do]()));
  addEventListener('wheel', () => { cancelAnimationFrame(run); if (playing && !red()) stop() }, { passive: true }); addEventListener('touchmove', () => { cancelAnimationFrame(run); if (playing && !red()) stop() }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() });

  const box = $('#toc'), lid = $('.scatola'), open = on => { box.classList.toggle('aperto', on); lid.setAttribute('aria-expanded', on); $('span', lid).textContent = on ? 'Chiudi la scatola' : 'Apri la scatola' };
  lid.addEventListener('click', () => open(!box.classList.contains('aperto')));
  const to = id => { if (id === 'top') { stop(); past.push(place()); next = []; return roll(() => 0) } if (id === 'bottom') { stop(); past.push(place()); next = []; return roll(() => root.scrollHeight - innerHeight) } if (id === 'toc') open(true); go(document.getElementById(id), id !== 'toc') };
  $$('[data-scroll-target]').forEach(b => b.addEventListener('click', () => to(b.dataset.scrollTarget)));
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; const id = a.getAttribute('href').slice(1); if (!document.getElementById(id)) return; e.preventDefault(); to(id) });
  addEventListener('hashchange', () => target() && go(target()));

  // where we are: in the line and in the index
  const here = $('.qui'), links = new Map($$('#indice a').map(a => [a.getAttribute('href').slice(1), a])); let on, tick;
  function where() { tick = 0; const c = current(); if (c === on) return; if (on) links.get(on.id)?.removeAttribute('aria-current'); on = c; const p = pages[cards.indexOf(c)]; here.textContent = p.title; const a = links.get(c.id); if (!a) return; a.setAttribute('aria-current', 'true'); if (!narrow.matches && scrollY > innerHeight * .5) box.scrollTop = a.offsetTop - box.clientHeight * .4 }
  addEventListener('scroll', () => { tick ||= setTimeout(where, 120) }, { passive: true }); where();

  // ---------- two columns ----------
  const toggle = $('#layoutToggle');
  const layout = m => { const multi = m === 'multi'; content.classList.toggle('multi', multi); toggle.textContent = multi ? 'Vista singola colonna' : 'Vista due colonne'; store('formulario1-layout', multi ? 'multi' : 'single') };
  layout(store('formulario1-layout')); toggle.addEventListener('click', () => { layout(content.classList.contains('multi') ? 'single' : 'multi'); again() });

  // ---------- figures ----------
  let mode = store('v71FigureMode') || 'ricreate', byKey, loading;
  const load = () => loading ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'formulario1/figure.js'; s.onload = () => { byKey = new Map(FIGURE_MANIFEST.map(x => [x.key, x])); ok() }; s.onerror = no; document.head.append(s) });
  function make(tag, cls, text) { return Object.assign(document.createElement(tag), cls && { className: cls }, text != null && { textContent: text }) }
  const path = it => mode === 'ricreate' ? `${FIGURE_ROOTS.ricreate}/${it.recreatedRel}` : `${FIGURE_ROOTS.originali}/${it.originalRel}`;
  const source = it => `${it.book} · ${it.type} ${it.number} · cap. ${it.chapter} · PDF p. ${it.pdfPage} · libro p. ${it.bookPage}`;
  const copy = (t, b) => { if (!navigator.clipboard || !isSecureContext) return prompt('Copia il percorso:', t); navigator.clipboard.writeText(t).then(() => { b.style.minWidth = b.offsetWidth + 'px'; b.textContent = 'Copiato'; clearTimeout(b.wait); b.wait = setTimeout(() => { b.textContent = 'Copia percorso'; b.style.minWidth = '' }, 1200) }) };
  function card(it) {
    const c = make('article', 'figure-card'); c.dataset.key = it.key; let photo = !!it.foto;
    const wrap = make('button', 'figure-img-wrap'), img = make('img'), h = make('h4', '', `${it.type === 'Table' ? 'Tabella' : 'Figura'} ${it.number} `), kind = make('em'), cap = make('p', 'fig-caption'), err = make('div', 'figure-error');
    wrap.type = 'button'; img.loading = 'lazy'; wrap.append(img); err.hidden = true; h.append(kind);
    const book = make('details'); book.append(make('summary', '', 'Didascalia del libro'), make('p', 'fig-caption-libro', it.caption));
    const act = make('div', 'fig-actions'), file = make('a', '', 'Apri file'), cp = make('button', '', 'Copia percorso'), swap = make('button'); file.target = '_blank'; file.rel = 'noopener'; cp.type = swap.type = 'button'; act.append(file, cp); if (it.foto) act.append(swap);
    c.paint = () => {
      const f = photo && mode === 'ricreate' && FOTO[it.foto], u = f ? `formulario1/${it.foto}.webp` : path(it); err.hidden = true; img.hidden = false; c.classList.toggle('foto', !!f);
      kind.textContent = f ? 'fotografia' : mode === 'originali' ? 'originale del libro' : it.type === 'Table' ? 'rifatta' : 'disegno'; cap.textContent = f ? `${f.testo} ${f.chi}.` : it.it; img.alt = f ? f.nome : `${it.type} ${it.number}: ${it.it}`; swap.textContent = photo ? 'Vedi il disegno' : 'Vedi la fotografia'; swap.hidden = mode !== 'ricreate'; img.src = u; file.href = u;
    };
    img.onerror = () => { img.hidden = true; err.textContent = 'Immagine non trovata: ' + path(it); err.hidden = false };
    swap.addEventListener('click', () => { photo = !photo; c.paint() }); cp.addEventListener('click', () => copy(path(it), cp)); wrap.addEventListener('click', () => { if (!img.hidden) enlarge(img.src, `${cap.textContent}  ${source(it)}`, c.classList.contains('foto')) });
    c.append(wrap, err, h, cap); if (it.controlla) c.append(make('p', 'fig-controlla', 'Da controllare sul libro: ' + it.controlla)); c.append(make('p', 'fig-meta', source(it)), ...(it.caption ? [book] : []), make('code', 'fig-path', it.originalRel), act); c.paint(); return c;
  }
  const fill = (g, l) => g.replaceChildren(...l.map(card)), selects = $$('[data-figure-mode]');
  selects.forEach(s => { s.value = mode; s.addEventListener('change', () => { mode = s.value; store('v71FigureMode', mode); selects.forEach(x => x.value = mode); $$('.figure-card').forEach(c => c.paint()) }) });
  $$('details[data-figure-keys]').forEach(d => d.addEventListener('toggle', async () => { const g = $('.figure-gallery', d); if (!d.open || g.children.length) return; try { await load() } catch { loading = null; return } fill(g, d.dataset.figureKeys.split('|').map(k => byKey.get(k))) }));
  const atlas = $('#v7-atlas-gallery'), find = $('#v7-atlas-search'), domain = $('#v7-atlas-domain'), chapter = $('#v7-atlas-chapter'), album = $('#v7-atlas-details');
  const flat = s => s.normalize('NFKC').toLowerCase().replace(/ħ/g, 'hbar').replace(/α/g, 'alpha').replace(/−/g, '-').replace(/\^/g, ''); // H2+, T^2, hbar find H₂⁺, T², ħ
  async function search() {
    await load(); const q = flat(find.value).trim(), l = FIGURE_MANIFEST.filter(i => (!domain.value || i.domain === domain.value) && (!chapter.value || i.chapter === chapter.value) && (!q || flat(`${i.type} ${i.number} ${i.caption || ''} ${i.it} ${i.book} ${i.originalRel}`).includes(q)));
    fill(atlas, l); $('#v7-atlas-status').textContent = `${l.length} elementi visualizzati su ${FIGURE_MANIFEST.length}`;
  }
  let typed; album.addEventListener('toggle', () => { if (album.open && !atlas.children.length) search() }); find.addEventListener('input', () => { clearTimeout(typed); typed = setTimeout(search, 160) }); [domain, chapter].forEach(s => s.addEventListener('change', search));

  // the plate on the whole screen, with the lens on it
  const modal = $('#v7-figure-modal'), glass = $('.vetro', modal), big = $('img', glass), lens = $('.lente'), eye = $('i', lens), Z = 2.6;
  function enlarge(src, text, photo) { stop(); big.src = src; big.alt = text; $('.figure-modal-caption').textContent = text; glass.classList.toggle('foto', photo); lens.hidden = true; if (photo) $('img', lens).src = 'formulario1/lente.webp'; modal.showModal() }
  function look(e) {
    if (!glass.classList.contains('foto')) return; const r = big.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; lens.hidden = x < 0 || y < 0 || x > r.width || y > r.height; if (lens.hidden) return;
    const g = glass.getBoundingClientRect(), s = eye.offsetWidth / 2; lens.style.transform = `translate(${e.clientX - g.left}px,${e.clientY - g.top}px)`; Object.assign(eye.style, { backgroundImage: `url("${big.src}")`, backgroundSize: `${r.width * Z}px ${r.height * Z}px`, backgroundPosition: `${s - x * Z}px ${s - y * Z}px` });
  }
  glass.addEventListener('pointermove', look); glass.addEventListener('pointerdown', look); glass.addEventListener('pointerleave', () => { lens.hidden = true });
  $('#v7-modal-close').addEventListener('click', () => modal.close()); modal.addEventListener('click', e => { if (e.target === modal) modal.close() });
  content.addEventListener('click', e => { const b = e.target.closest('.vedi'); if (b) enlarge($('img', b).src, b.parentNode.querySelector('figcaption').textContent, true) });

  // ---------- the terminal ----------
  const con = $('#console'), out = $('.out', con), cmd = $('input', con), line = $('#terminalLine'), typedBefore = []; let at = 0;
  const lift = () => { const v = visualViewport; if (v) con.style.setProperty('--su', Math.max(0, innerHeight - v.height - v.offsetTop) + 'px') }, hide = () => { con.hidden = true; cmd.blur() }, reveal = () => { con.hidden = false; lift(); cmd.focus({ preventScroll: true }) };
  ['resize', 'scroll'].forEach(e => window.visualViewport?.addEventListener(e, () => { if (!con.hidden) lift() }));
  const print = (t, asked) => { const d = make('div'); if (asked) d.append(make('span', 'prompt', 'fdsdm> '), t); else d.textContent = t; out.append(d); out.scrollTop = out.scrollHeight };
  const list = l => { l.forEach(p => { const b = make('button', '', p.title + (p.lesson ? '  ' + p.lesson : '')); b.type = 'button'; b.addEventListener('click', () => { hide(); go(p.c, true) }); out.append(b) }); out.scrollTop += [...$$('.prompt', out)].at(-1).getBoundingClientRect().top - out.getBoundingClientRect().top }; // the best match stays in sight
  const lessons = s => [...s.matchAll(/L(\d+)(?:-L?(\d+))?/g)].flatMap(([, a, b = a]) => Array.from({ length: b - a + 1 }, (_, i) => +a + i));
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const does2 = {
    help: () => ['vai 12        al blocco 12', 'vai A         anche per titolo', 'cerca zeeman  dove se ne parla', 'lezione 5     i blocchi di L5', 'rossa         copre le formule', '', 'indice   costanti   atlante', 'orale   su   giu', 'play   pausa   rew   ff', 'chiaro   scuro   colonne', 'formulario2   wikimap   hub', 'clear'].join('\n'),
    vai: (...a) => { const q = plain(a.join(' ')); if (!q) return 'vai: 1-86, A-D, o un titolo'; const p = pages.find(p => p.id === 'p' + q || p.id.toLowerCase() === 'op' + q || p.id === q || p.id === 'v6-' + q || p.id === 'v7-' + q) || pages.find(p => plain(p.title).includes(q)); if (!p) return `vai: ${q}: non c'è`; hide(); go(p.c, true) },
    cerca: (...a) => { const q = plain(a.join(' ')); if (!q) return 'cerca: quale parola?'; const l = pages.filter(p => plain(p.title).includes(q)), m = pages.filter(p => !l.includes(p) && plain(p.text).includes(q)); if (!l.length && !m.length) return `cerca: ${q}: 0`; print(`${l.length + m.length}`); list([...l, ...m]) },
    lezione: n => { n = +String(n || '').replace(/^l/i, ''); const l = pages.filter(p => lessons(p.lesson).includes(n)); if (!l.length) return `lezione ${n || '?'}: 0`; list(l) },
    indice: () => { hide(); to('toc') }, costanti: () => does2.vai('costanti'), atlante: () => { album.open = true; does2.vai('atlante') }, orale: () => does2.vai('orale'), su: () => { hide(); to('top') }, giu: () => { hide(); to('bottom') },
    play: () => { hide(); if (!playing) does.play() }, pausa: () => { stop(); hide() }, rew: () => { hide(); does.rew() }, ff: () => { hide(); does.ff() },
    rossa: () => { hide(); light(red() ? back() : 'rossa') }, chiaro: () => { light('tavolo') }, scuro: () => { light('buio') }, colonne: () => { toggle.click() },
    formulario2: () => { location.href = 'Formulario2_V7.1.html' }, wikimap: () => { location.href = 'Struttura_WikiMap.html' }, hub: () => { location.href = '../index.html#formulari' }, clear: () => { out.replaceChildren() },
  }, also = { '?': 'help', go: 'vai', goto: 'vai', find: 'cerca', search: 'cerca', lesson: 'lezione', index: 'indice', constants: 'costanti', atlas: 'atlante', top: 'su', bottom: 'giu', 'giù': 'giu', pause: 'pausa', red: 'rossa', luce: 'rossa', light: 'chiaro', dark: 'scuro', exit: 'hub', back: 'hub', fdsdm: 'hub', sheet2: 'formulario2', sheet1: 'su', formulario1: 'su', wiki: 'wikimap', columns: 'colonne' };
  con.addEventListener('submit', e => {
    e.preventDefault(); const v = cmd.value.trim(); cmd.value = ''; if (!v) return hide(); typedBefore.push(v); at = typedBefore.length; print(v, true); let [c, ...a] = v.replace(/^(sheet|formulario)\s+(?=[12]$)/i, '$1').split(/\s+/), k = c.toLowerCase();
    if (/^(\d+|[a-d])$/.test(k) && !a.length) { a = [k]; k = 'vai' } else if (/^l\d+$/.test(k)) { a = [k]; k = 'lezione' } if (Object.hasOwn(also, k)) k = also[k];
    const r = Object.hasOwn(does2, k) ? does2[k](...a) : pages.some(p => plain(p.text).includes(plain(v))) ? does2.cerca(v) : `fdsdm: command not found: ${c}`; if (r) print(r); // a bare word is looked for
  });
  cmd.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); at = Math.max(0, Math.min(typedBefore.length, at + (e.key === 'ArrowUp' ? -1 : 1))); cmd.value = typedBefore[at] || '' }
    else if (e.key === 'Tab' && cmd.value) { const f = Object.keys(does2).filter(k => k.startsWith(cmd.value.toLowerCase())); if (f.length) { e.preventDefault(); if (f.length === 1) cmd.value = f[0] + ' '; else print(f.join('   ')) } }
  });
  line.addEventListener('click', reveal); $('form>button', document).addEventListener('click', hide);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !con.hidden) return hide(); if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || modal.open || document.activeElement.matches('input,textarea,select')) return; reveal() });
  if (root.dataset.luce !== 'tavolo') light(root.dataset.luce);
})();
