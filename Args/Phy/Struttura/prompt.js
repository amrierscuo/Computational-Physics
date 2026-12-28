// The line that blinks at the bottom of the page is a real terminal: type anywhere. Loaded after tape.js.
(() => {
  const EN = window.CP_LANGUAGE === 'en', T = (it, en) => EN ? en : it, R = window.Recorder;
  const box = document.createElement('form'); box.className = 'panel console'; box.hidden = true;
  box.innerHTML = `<div class="out" role="log" aria-live="polite"></div><label><span class="prompt">fdsdm&gt;</span><input autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="help" aria-label="${T('Comando: scrivi help', 'Command: type help')}"></label><button type="button" aria-label="${T('Chiudi il terminale', 'Close the terminal')}">×</button>`;
  document.body.append(box);
  const out = box.querySelector('.out'), cmd = box.querySelector('input'), past = []; let at = 0;
  const line = terminalLine.closest('.panel'), show = () => { box.hidden = false; line.classList.add('away'); lift(); cmd.focus({ preventScroll: true }); }, hide = () => { box.hidden = true; line.classList.remove('away'); cmd.blur(); };
  // as wide as the line it takes the place of, and over the keyboard of the phone
  function lift() { const v = window.visualViewport, r = line.getBoundingClientRect(); box.style.left = r.left + 'px'; box.style.width = r.width + 'px'; if (v) box.style.setProperty('--up', Math.max(0, innerHeight - v.height - v.offsetTop) + 'px'); }
  ['resize', 'scroll'].forEach(e => window.visualViewport?.addEventListener(e, () => { if (!box.hidden) lift(); })); addEventListener('resize', () => { if (!box.hidden) lift(); });
  function print(text, asked) { const d = document.createElement('div'); if (asked != null) { const u = document.createElement('span'); u.className = 'prompt'; u.textContent = 'fdsdm> '; d.append(u, asked); } else d.textContent = text; out.append(d); out.scrollTop = out.scrollHeight; }
  const to = s => { hide(); const e = document.querySelector(s); (e.closest('.panel') || e).scrollIntoView({ block: s === '.deck' ? 'end' : 'start' }); }; // the recorder with its screen above
  const page = (c, n, s) => { if (!n) return to(s); const i = c.track.querySelectorAll('img')[n - 1]; if (!i) return `${n}: ${T('pagina non trovata', 'no such page')}`; hide(); openLightboxFromImg(i); };
  const row = l => `L${String(l.n).padStart(2, '0')}  ${l.day}/${String(l.month).padStart(2, '0')}  ${l.hours}  p. ${l.pages[0][0]}  ${l.topic}`;
  const run = {
    help: () => { const c = Object.keys(names), w = Math.max(...c.map(k => k.length)) + 3, n = Math.max(2, Math.min(6, Math.floor(out.clientWidth / 9 / w))), h = Math.ceil(c.length / n); return Array.from({ length: h }, (_, i) => Array.from({ length: n }, (_, j) => (c[i + j * h] || '').padEnd(w)).join('').trimEnd()).join('\n'); },
    ls: () => 'exercises   formulary   game   index.html   notes   pdf   programma.txt',
    cat: async (f = '') => /^(programma\.txt|index\.html)$/.test(f) ? (await (await fetch(f)).text()).trim() : `cat: ${f}: ${/^(exercises|formulary|game|notes|pdf)\/?$/.test(f) ? 'Is a directory' : 'No such file or directory'}`,
    index: () => { hide(); document.getElementById('apriIndice').click(); }, wikimap: () => to('.wikimap-card'), sheets: () => to('#formulari'), demo: () => to('#gameDemoBtn'), secret: () => { to('a[href*="Lorenz96/sala"]'); },
    notes: n => page(notesController, n, '#notesCarouselWindow'), exercises: n => page(exerciseController, n, '#exerciseCarouselWindow'),
    lesson: n => { const l = R.lesson(n); if (!l) return `${T('lezione', 'lesson')} 1-36`; print(row(l)); R.notes.go(l.pages[0][0]); R.notes.want = l.n; R.notes.paint(); to('.deck'); },
    find: (...a) => { const plain = s => EN ? s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s.toLowerCase(), w = plain(a.join(' ')); const f = w ? Array.from({ length: 36 }, (_, i) => R.lesson(i + 1)).filter(l => l && plain(`${l.topic}\n${l.own}`).includes(w)) : []; return f.length ? f.map(row).join('\n') : `${T('cerca', 'find')}: ${w || '?'}: 0`; },
    magenta: () => applyTheme('magenta', true), green: () => applyTheme('green', true), cyan: () => applyTheme('cyan', true), scanlines: () => scanBtn.click(),
    subjects: () => { location.href = '../../../index.html'; }, top: () => { hide(); scrollTo(0, 0); }, clear: () => { out.replaceChildren(); },
  };
  for (const k of ['play', 'pause', 'rew', 'ff', 'slow', 'rec', 'retry']) run[k] = () => { if (k === 'retry' && !R.notes.mark) return T('retry: nessuna pagina segnata, prima rec', 'retry: no page marked, rec first'); if (k === 'pause' || k === 'play') R.notes.set(k); else if (R.notes.mode !== k) R.say(k); to('.deck'); };
  // each command by its name in the language of the page; the other one works too
  const IT = { index: 'indice', sheets: 'formulari', notes: 'appunti', exercises: 'esercizi', lesson: 'lezione', find: 'cerca', green: 'verde', cyan: 'ciano', subjects: 'materie' }, names = {}, all = { exit: 'subjects', '?': 'help', programma: 'cat' };
  Object.keys(run).sort((a, b) => (EN ? a : IT[a] || a).localeCompare(EN ? b : IT[b] || b)).forEach(k => { names[EN ? k : IT[k] || k] = k; all[k] = k; if (IT[k]) all[IT[k]] = k; });
  box.addEventListener('submit', async e => {
    e.preventDefault(); const v = cmd.value.trim(); cmd.value = ''; if (!v) return hide(); past.push(v); at = past.length; audio.click();
    const [c, ...a] = v.split(/\s+/), k = Object.hasOwn(all, c.toLowerCase()) && all[c.toLowerCase()]; print('', v);
    let r; try { r = k ? await run[k](...(c.toLowerCase() === 'programma' ? ['programma.txt'] : a)) : `fdsdm: command not found: ${c}`; } catch { r = `${c}: ${T('errore', 'error')}`; }
    if (r) print(r);
  });
  cmd.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1))); cmd.value = past[at] || ''; }
    else if (e.key === 'Tab') { const f = Object.keys(names).filter(k => k.startsWith(cmd.value.toLowerCase())); if (cmd.value && f.length) { e.preventDefault(); if (f.length === 1) cmd.value = f[0] + ' '; else print(f.join('   ')); } }
  });
  box.querySelector('button').addEventListener('click', hide); terminalLine.addEventListener('click', show);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) return hide(); if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || indiceDialog.open || lightbox.classList.contains('open') || document.activeElement.matches('input:not([type=range]),textarea,select')) return; show(); });
})();
