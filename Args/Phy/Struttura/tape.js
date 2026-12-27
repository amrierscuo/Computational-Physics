// The notebook as a tape. One recorder drives the cover, the strip of the notes and, on its own, the strip of the exercises.
// Loaded after the script of the page, whose names it uses: coverFrame, notesController, exerciseController, leggiIndice, audio, setTerminal, tempo…
(() => {
  const EN = window.CP_LANGUAGE === 'en', T = (it, en) => EN ? en : it, words = JSON.parse(document.getElementById('cp-i18n-data').textContent).texts;
  const make = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const write = window.Metal?.write || ((e, text) => { if (e.textContent !== text) e.textContent = text; }), MONTH = ['', 'GEN', 'FEB', 'MAR', 'APR', T('MAG', 'MAY'), T('GIU', 'JUN')];
  const PAGES = 12, CELL = [132, 176]; // tape.webp: the pages of the notebook, small, twelve in a row

  // the word of the moment; after a while it leaves the page free to read
  function say(e, t) { write(e, t.mode === 'auto' ? '' : t.word); const tag = t.mode + t.word; if (e.tag === tag) return; e.tag = tag; clearTimeout(e.wait); e.classList.remove('gone'); if (!t.fast() && t.mode !== 'seek') e.wait = setTimeout(() => e.classList.add('gone'), 3600); }

  // ---------- the lessons, from the author's own index ----------
  let lessons = [];
  const on = n => lessons.filter(l => l.pages.some(([a, b = a]) => n >= a && n <= b));
  const about = t => { const all = on(t.page()), l = all.find(x => x.n === t.want) || all[all.length - 1]; return [l, all.filter(x => x !== l)]; }; // the lesson asked for in the terminal, or the last one of the page

  // ---------- the tape: where it is and how fast it runs ----------
  const PACE = { play: 2.8, slow: 9 }, FAST = 9; // seconds for a page; pages in a second
  const SAY = { play: 'PLAY >', pause: 'PAUSE |', seek: 'PAUSE |', slow: 'SLOW |>', ff: 'FF >>', rew: 'REW <<' };
  const tapes = [];
  function Tape(total) {
    const t = { total, p: 1, mode: 'auto', word: '', mark: 0, told: 0, views: [], wait: 0, goal: 0, speed: FAST };
    t.page = () => Math.max(1, Math.min(total, Math.round(t.p)));
    t.fast = () => t.mode === 'ff' || t.mode === 'rew';
    t.paint = () => t.views.forEach(v => v(t));
    t.set = (mode, goal = 0, then = 'pause', word = SAY[mode] || '') => {
      Object.assign(t, { mode, goal, then, word, wait: 0, told: 0, speed: goal ? Math.max(FAST, Math.abs(goal - t.p) / .9) : FAST });
      if (!t.fast()) t.p = t.page();
      t.paint(); t.changed?.(); wake(true);
    };
    t.go = (n, then = 'pause', word) => n === t.page() ? t.set(then) : t.set(n > t.p ? 'ff' : 'rew', n, then, word && word + (n > t.p ? ' >>' : ' <<'));
    t.step = dt => {
      if (t.held()) return; // a page is open in front, or a hand holds the strip: the tape waits
      if (PACE[t.mode]) { t.wait += dt; if (t.wait < PACE[t.mode]) return; t.wait = 0; if (t.p >= total) return t.set('pause'); t.p++; t.paint(); return; }
      if (!t.fast()) return;
      const way = t.mode === 'ff' ? 1 : -1, end = t.goal || (way > 0 ? total : 1);
      t.p += way * t.speed * dt;
      if ((end - t.p) * way <= 0) { t.p = end; return t.set(t.goal ? t.then : way > 0 ? 'pause' : 'auto'); }
      t.paint();
    };
    t.press = what => {
      t.want = 0;
      if (what === 'play') return t.set(t.mode === 'play' ? 'pause' : 'play');
      if (what === 'rec') { t.mark = t.page(); try { localStorage.setItem('fdsdm-rec', t.mark); } catch {} if (t.mode === 'auto') t.set('pause'); t.word = 'REC *'; t.told = performance.now() + 4000; setTimeout(t.paint, 4050); t.paint(); setTimeout(() => { if (t.word === 'REC *') { t.word = SAY[t.mode] || ''; t.paint(); } }, 1600); return t.changed?.(); }
      if (what === 'retry') return t.mark && t.go(t.mark, 'pause', 'RETRY');
      t.set(t.mode === what ? 'play' : what); // rew, ff, slow: once more and the tape plays
    };
    tapes.push(t); return t;
  }
  let last = 0, running = false, nap = 0, slack = .25;
  function frame(now) {
    const dt = Math.min(slack, (now - last) / 1000); last = now; slack = .25; tapes.forEach(t => t.step(dt)); if (!notes.held()) screen(now);
    running = tapes.some(t => t.mode !== 'auto' && t.mode !== 'pause') || notes.mode === 'pause' && seen && (!sharp || !clean || !reduceMotion);
    if (!running) return;
    // a page that stands still has nothing to draw until it turns, a paused one only a little noise thirteen times a second: until shortly before that the tape sleeps, then it goes on frame by frame
    const held = notes.held(), calm = (notes.mode === 'auto' || !seen || held || sharp && now > flash && (clean || notes.mode === 'pause')) && !tapes.some(t => (t.fast() || t.mode === 'seek') && !t.held()),
      rest = calm ? Math.min(notes.mode === 'pause' && !held ? 40 - (now - beat) : 200, ...tapes.map(t => PACE[t.mode] && !t.held() ? (PACE[t.mode] - t.wait) * 1000 - 100 : 200)) : 0;
    if (rest < 5) return requestAnimationFrame(frame);
    slack = 1.5; /* a late alarm is still time that has passed */ nap = setTimeout(() => { nap = 0; requestAnimationFrame(frame); }, rest);
  }
  function wake(fresh) { if (nap) { clearTimeout(nap); nap = 0; if (fresh) last = performance.now(); requestAnimationFrame(frame); } else if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  const notes = Tape(notesController.total), works = Tape(exerciseController.total);
  try { notes.mark = Math.min(notes.total, +localStorage.getItem('fdsdm-rec') || 0); } catch {}

  // ---------- keys and groove, for the recorder and for the strips ----------
  const SIGN = { rew: 'M9 0v10L1 5zM17 0v10L9 5z', play: 'M5 0l9 5-9 5z', pause: 'M4.500 0h3v10h-3zM10.500 0h3v10h-3z', ff: 'M1 0l8 5-8 5zM9 0l8 5-8 5z', slow: 'M3 0h2.600v10H3zM8 0l8 5-8 5z', rec: 'M9 .3a4.700 4.700 0 1 0 .010 0z', retry: 'M9.200 .4a4.600 4.600 0 1 0 4.500 5.600h-1.900a2.800 2.800 0 1 1-2.600-3.800c.7 0 1.300 .25 1.800 .65L9.400 4.500h4.700V-.2l-1.700 1.700A4.600 4.600 0 0 0 9.200 .4z' };
  const PAINT = { rew: 'orange', play: 'yellow', ff: 'orange', slow: 'steel', rec: 'red', retry: 'steel' };
  const TIP = { rew: T('Riavvolgi', 'Rewind'), play: T('Riproduci o pausa', 'Play or pause'), ff: T('Avanti veloce', 'Fast forward'), slow: T('Rallenta', 'Slow motion'), rec: T('Segna questa pagina', 'Mark this page'), retry: T('Torna alla pagina segnata', 'Back to the marked page') };
  const key = k => `<button type="button" data-do="${k}" data-key="${PAINT[k]}" data-round="7" aria-label="${TIP[k]}" title="${TIP[k]}"><svg viewBox="0 0 18 10" aria-hidden="true"><path d="${SIGN[k]}"/></svg><span>${k.toUpperCase()}</span></button>`;
  const groove = (total, label) => `<label class="groove" data-cut data-round="5"><input class="tape" type="range" min="1" max="${total}" value="1" aria-label="${label}"></label>`;
  function wire(box, t, metal) { // the same behaviour for every group of keys
    const range = box.querySelector('.tape'), play = box.querySelector('[data-do=play]'); let finger = null, key = false;
    box.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) t.press(b.dataset.do); });
    const seek = () => { if (t.mode !== 'seek') t.kept = t.mode === 'play' || t.mode === 'slow' ? t.mode : 'pause'; t.p = +range.value; t.want = t.told = 0; t.mode = 'seek'; t.word = SAY.seek; t.paint(); wake(); };
    const end = () => { if (t.mode === 'seek' && !key) t.set(t.kept); };
    // a finger that starts here to scroll the page must not move the tape: it counts when it goes sideways, or when it lets go
    range.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch' ? { x: e.clientX } : null; });
    range.addEventListener('pointermove', e => { if (finger && !finger.far && Math.abs(e.clientX - finger.x) > 7) { finger.far = true; if (finger.moved) seek(); } });
    range.addEventListener('input', () => { if (finger && !finger.far) finger.moved = true; else seek(); });
    // "change" comes only if the last value is a new one, and at every step of an arrow key held down
    range.addEventListener('change', end); range.addEventListener('keydown', () => { key = true; });
    ['keyup', 'blur'].forEach(e => range.addEventListener(e, () => { key = false; end(); }));
    addEventListener('pointerup', () => { const f = finger; finger = null; if (f && f.moved && !f.far) seek(); end(); });
    addEventListener('pointercancel', () => { if (!finger) return; finger = null; range.value = t.page(); end(); });
    t.views.push(() => {
      const n = t.page(), state = [...box.querySelectorAll('[data-do]')].map(b => { const k = b.dataset.do, down = t.mode === k || k === 'rec' && t.mark === n && t.mode !== 'auto'; b.classList.toggle('down', down); b.setAttribute('aria-pressed', down); if (k === 'retry') b.disabled = !t.mark; return down; }).join();
      range.value = n; range.style.setProperty('--at', (n - 1) / (t.total - 1));
      const now = t.mode === 'play' ? 'pause' : 'play';
      if (play.dataset.now !== now) { play.dataset.now = now; play.querySelector('path').setAttribute('d', SIGN[now]); play.querySelector('span').textContent = now.toUpperCase(); }
      if (box.dataset.state !== state) { box.dataset.state = state; metal?.draw(); }
    });
  }
  const accent = () => { const c = getComputedStyle(root).getPropertyValue('--accent').trim(); return [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2); };
  const paint = (host, o) => window.Metal?.(host, { ...o, light: accent }); // without metal.js the plain colours stay

  // ---------- the recorder under the title ----------
  const deck = make('section', 'deck', `<span class="plate" data-plate="orange" data-round="3"></span>
<button type="button" class="glass" data-cut data-round="6"><span class="vfd left"></span><span class="vfd right"></span><span class="topic"></span></button>
${groove(notes.total, T('Pagina del quaderno', 'Page of the notebook'))}<div class="parts"></div>
<div class="keys">${['rew', 'play', 'ff', 'slow', 'rec', 'retry'].map(key).join('')}</div>`);
  deck.setAttribute('aria-label', T('Registratore: il quaderno come un nastro', 'Recorder: the notebook as a tape')); coverFrame.closest('.cover-card').after(deck);
  const [plate, glass, topic] = ['.plate', '.glass', '.topic'].map(s => deck.querySelector(s)), [left, right] = deck.querySelectorAll('.vfd'), tick = deck.querySelector('.groove').appendChild(make('i', 'mark')), body = paint(deck, { frame: 16 });
  wire(deck, notes, body);
  const three = n => String(n).padStart(3, '0'), open = n => openLightboxFromImg(notesController.track.querySelectorAll('img')[n - 1]);
  glass.addEventListener('click', () => notes.mode === 'auto' ? openLesson() : open(notes.page()));
  const openLesson = () => document.getElementById('apriIndice').click();
  notes.views.push(t => {
    const n = t.page(), [l, others] = about(t), pct = Math.round((n - 1) / (t.total - 1) * 100);
    plate.textContent = `${T('Percorso', 'Path')} ${pct}%`; tick.hidden = !t.mark; tick.style.setProperty('--mark', (t.mark - 1) / (t.total - 1));
    if (t.mode === 'auto') { write(left, T('36 LEZIONI', '36 LESSONS')); write(right, T('120 PAGINE', '120 PAGES')); topic.textContent = T('PLAY sfoglia le pagine, lezione per lezione.\n3 marzo – 29 maggio 2026 · apri l’indice', 'PLAY turns the pages, lesson by lesson.\n3 March – 29 May 2026 · open the index'); glass.removeAttribute('aria-label'); return; }
    write(left, l ? `L${String(l.n).padStart(2, '0')} ${l.day}/${String(l.month).padStart(2, '0')} ${l.hours.replace(/:00/g, '')}` : n === 1 ? 'FDSDM' : lessons.length ? 'T' : ''); write(right, `${three(n)}/${t.total}`);
    const also = others.map(x => 'L' + x.n).join(', ');
    const what = l ? l.topic + (also ? ` · ${T('anche', 'also')} ${also}` : '') : n === 1 ? T('Il programma del corso, copiato il primo giorno', 'The programme of the course, copied on the first day') : lessons.length ? T('Tutoraggio: esercizi tra una lezione e l’altra', 'Tutorial: exercises between one lesson and the next') : '';
    const told = performance.now() < t.told; topic.textContent = told ? T(`Pagina ${t.mark} segnata: RETRY torna qui.`, `Page ${t.mark} marked: RETRY comes back here.`) : what;
    let said = what; if (EN && !told && what.includes('; ') && topic.scrollHeight > topic.clientHeight + 1) topic.textContent = said = what.replace(/; [^·]*(?= ·|$)/, ''); // lesson 6 on a small glass: without what was added
    if (t.mode === 'pause' && what && !told) { // the glass opens the page: when the tape stands still it says so, if there is room
      topic.textContent = `${said} · ${T('apri\u00a0la\u00a0pagina', 'open\u00a0the\u00a0page')}`; if (topic.scrollHeight > topic.clientHeight + 1) topic.textContent = said;
    }
    glass.setAttribute('aria-label', T(`Pagina ${n} di ${t.total}. ${what}. Apri la pagina`, `Page ${n} of ${t.total}. ${what}. Open the page`));
  });

  // ---------- the screen: the frame of the cover ----------
  const tv = coverFrame.appendChild(make('div', 'tv', '<img alt=""><img alt=""><canvas width="264" height="352"></canvas><span class="osd word"></span><span class="osd count"></span><span class="osd date"></span><span class="osd rec"></span>'));
  const pics = tv.querySelectorAll('img'), pen = tv.querySelector('canvas').getContext('2d'), [word, count, date, rec] = tv.querySelectorAll('.osd'), sheet = new Image();
  let shown = 0, sharp = false, flash = 0, beat = 0, clean = true, seen = true;
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen) wake(); }).observe(tv); // a paused picture out of sight costs nothing
  const load = () => { if (!sheet.src) sheet.src = 'notes/tape.webp'; };
  ['pointerenter', 'focusin', 'touchstart'].forEach(e => deck.addEventListener(e, load, { once: true, passive: true }));
  function still(n) { // the real page, sharp
    if (shown === n) return; shown = n; sharp = false; const next = pics[pics[0].classList.contains('on') ? 1 : 0], old = pics[pics[0] === next ? 1 : 0];
    next.src = `notes/${n}.webp`;
    next.decode().catch(() => {}).then(() => { if (shown !== n) return; sharp = next.naturalWidth > 0; next.classList.toggle('on', sharp); old.classList.remove('on'); /* a photo that does not arrive leaves the small page */ flash = reduceMotion ? 0 : performance.now() + 170; wake(); });
  }
  notes.views.push(t => {
    const n = t.page(), run = t.mode !== 'auto'; coverFrame.classList.toggle('taped', run); tv.dataset.time = t.mode; say(word, t);
    if (!run) { shown = 0; sharp = false; pics.forEach(i => i.classList.remove('on')); coverFrame.setAttribute('aria-pressed', String(coverPaused)); return; }
    load(); if (t.fast() || t.mode === 'seek') { shown = 0; sharp = false; } else still(n);
    const [l] = about(t); write(count, `${three(n)}/${t.total}`); write(date, l ? `${l.day} ${MONTH[l.month]} 2026` : ''); write(rec, t.mark === n ? 'REC *' : '');
    coverFrame.setAttribute('aria-pressed', String(t.mode === 'pause'));
  });
  function screen(now) {
    const m = notes.mode; if (m === 'auto') return;
    const loose = notes.fast() || !sharp; if (!loose && now > flash && (m !== 'pause' || reduceMotion)) { if (!clean) { pen.clearRect(0, 0, 264, 352); clean = true; } return; }
    if (now - beat < (loose ? 30 : 75)) return; beat = now; clean = false;
    const R = Math.random, way = m === 'rew' ? -1 : 1, k = notes.fast() ? 1 : .22, band = (now / 1100 * way % 1 + 1) % 1;
    pen.globalCompositeOperation = 'source-over';
    if (!loose) { pen.clearRect(0, 0, 264, 352); snow(now > flash ? 324 : R() * 300, now > flash ? 16 : 90, now > flash ? 34 : 60); return; } // a paused tape is never quite still
    const n = notes.page() - 1, sx = n % PAGES * CELL[0], sy = Math.floor(n / PAGES) * CELL[1]; pen.fillStyle = '#05060f'; pen.fillRect(0, 0, 264, 352);
    if (sheet.complete && sheet.naturalWidth) for (let y = 0; y < 352; y += 4) {
      const v = y / 352, d = Math.abs((v - band + 1.5) % 1 - .5), e = Math.abs((v - band + 1.02) % 1 - .5), tear = Math.max(0, 1 - d * 8) + .6 * Math.max(0, 1 - e * 12);
      pen.drawImage(sheet, sx, sy + y / 2, 132, 2, reduceMotion ? 0 : k * (tear * 30 * way * (.55 + R() * .45) + Math.sin(v * 8 + now / 80) * 1.500), y, 264, 4.500);
    }
    pen.globalCompositeOperation = 'multiply'; pen.fillStyle = notes.fast() ? '#ccd6ff' : '#e9edff'; pen.fillRect(0, 0, 264, 352); pen.globalCompositeOperation = 'source-over';
    if (!reduceMotion) { snow(band * 352, 34 * k + 6, 90 * k + 12); if (k === 1) snow((band + .48) % 1 * 352, 16, 40); }
  }
  function snow(y, high, many) { for (let i = 0; i < many; i++) { const a = Math.random(); pen.fillStyle = a > .25 ? `rgba(255,255,255,${.25 + a * .6})` : 'rgba(5,6,20,.7)'; pen.fillRect(Math.random() * 280 - 20, y + (Math.random() - .5) * 2 * high * Math.random(), 3 + a * a * 46, 1 + (a > .8)); } }
  // a press on the picture: play and pause, as it always was for the two covers
  window.pressCover = () => { if (notes.mode === 'auto') return false; notes.press('play'); audio.click(); return true; };

  // ---------- the two strips, each with its own small deck ----------
  function strip(c, t, label) {
    const bar = make('div', 'rail', ['rew', 'play', 'ff'].map(key).join('') + groove(t.total, label)), over = c.win.appendChild(make('span', 'osd word')); // the word over the strip
    c.win.after(bar); wire(bar, t, paint(bar, { frame: 12 }));
    const cards = () => c.track.style.setProperty('--tape', `url(${c.folder}/tape.webp)`);
    new IntersectionObserver((e, me) => { if (e[0].isIntersecting) { cards(); me.disconnect(); } }, { rootMargin: '300px' }).observe(c.win);
    t.views.push(() => {
      const run = t.mode !== 'auto', quick = t.fast() || t.mode === 'seek'; c.state.held = run; c.win.dataset.time = t.mode; c.track.classList.toggle('fast', quick); if (run) cards();
      say(over, t); if (run) { c.state.index = t.p - 1; c.render(); }
    });
    c.state.moved = (byHand, by) => { // by: a page forwards or backwards; at the end of the strip the tape still has pages to turn
      if (t.mode === 'auto') { const n = Math.round(c.state.index) + 1; if (n !== t.page()) { t.p = n; t.paint(); } }
      else if (byHand && by) { t.p = Math.max(1, Math.min(t.total, t.page() + by)); t.want = 0; t.set('pause'); }
    };
    t.held = () => c.drag.active || indiceDialog.open || lightbox.classList.contains('open');
  }
  strip(notesController, notes, T('Pagina degli appunti', 'Page of the notes')); strip(exerciseController, works, T('Pagina degli esercizi', 'Page of the exercises'));
  let later = 0; addEventListener('resize', () => { clearTimeout(later); later = setTimeout(() => tapes.forEach(t => t.paint()), 220); }); // the strips stop at their last full view: after a change of size they go back to the page of the tape

  // ---------- the time of the whole page follows the recorder ----------
  const BEAT = { auto: 1, play: 1, seek: 0, pause: 0, slow: .25, ff: 4, rew: -3 };
  notes.changed = () => {
    if (tempo !== BEAT[notes.mode]) {
      tempo = BEAT[notes.mode]; root.dataset.time = notes.mode;
      // backwards, an endless animation would stop for good at its first instant: it gets a hundred thousand turns of margin
      document.getAnimations?.().forEach(a => { const { iterations, duration } = a.effect.getTiming(); if (!a.animationName || iterations !== Infinity) return; if (tempo < 0) a.currentTime += 1e5 * duration; a.updatePlaybackRate(tempo); });
    }
    root.dataset.time = notes.mode; if (notes.mode === 'ff' || notes.mode === 'rew') audio.scan();
    setTerminal(`<span class="prompt">[ready]</span> tape=${notes.mode}${notes.mode === 'auto' ? '' : ` · page=${notes.goal || notes.page()}`} · palette=${currentTheme}`);
  };
  window.addEventListener('palette', () => { body?.draw(); });

  // ---------- marks on the grooves: where every lesson begins ----------
  leggiIndice('ascii').then(rows => {
    lessons = rows.map(r => /^(\d+)\s+(\d\d)\/(\d\d)\s+(\S+)\s+(.*?)\s{2,}(\d.*)$/.exec(r)).filter(Boolean).map(([, n, day, month, hours, about, pages]) => ({ n: +n, day, month: +month, hours, topic: EN && words[about] || about, own: about, pages: pages.replace(/\[.*/, '').split(';').map(s => s.trim().split('-').map(Number)) }));
    const at = n => ((n - 1) / (notes.total - 1) * 100).toFixed(2), cells = [], world = n => n < 14 ? '#48b9ff' : n < 21 ? '#34ffd4' : '#8f7bff'; let from = 0;
    lessons.forEach((l, i) => { const a = Math.max(from, +at(l.pages[0][0])), next = lessons[i + 1], b = next ? Math.max(a, +at(next.pages[0][0])) : 100; from = b; if (b > a) cells.push(`#0a1230 ${a}% calc(${a}% + 1.500px)`, `${world(l.n)} calc(${a}% + 1.500px) ${b}%`); });
    if (cells.length) document.querySelectorAll('.deck .tape,#notesCarouselWindow+.rail .tape').forEach(e => e.style.setProperty('--cells', `linear-gradient(90deg,#33406e 0 ${at(lessons[0].pages[0][0])}%,${cells.join(',')})`));
    deck.querySelector('.parts').innerHTML = [[1, T('atomi', 'atoms')], [14, T('molecole', 'molecules')], [21, T('solidi', 'solids')]].map(([n, name]) => `<span style="left:${at(lessons[n - 1].pages[0][0])}%">${name}</span>`).join(''); // the names of the three colours
    notes.paint();
  }).catch(() => {});
  notes.paint(); works.paint();

  // for the prompt and for the index: the page is shown on the screen or opened
  window.Recorder = { notes, works, open, lesson: n => lessons[n - 1], say: k => notes.press(k) };
})();
