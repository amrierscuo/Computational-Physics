// The board: two needles, a knife switch, six fuses, a rheostat with one turn for each sheet
(() => {
  const R = document.documentElement, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const prendi = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v } catch { return v } };
  const metti = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)) } catch {} };
  const fogli = $$('article[id]'), numero = a => a.id.slice(1).replace('_', '.'), intero = a => parseInt(a.id.slice(1), 10);
  const titolo = a => $(`h2 [lang=${R.lang}]`, a)?.textContent || $('h2', a).textContent;

  /* sounds: only when a hand touches something */
  let audio; const suoni = {};
  async function suona(n, vol = .5) {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume();
      const [b, da, forte] = await (suoni[n] ||= fetch('quadro/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((si, no) => audio.decodeAudioData(b, si, no))).then(b => { /* from the first beat, all equally loud */
        const x = b.getChannelData(0); let m = .01; for (const v of x) if (Math.abs(v) > m) m = Math.abs(v); return [b, Math.max(0, x.findIndex(v => Math.abs(v) > .06 * m) / b.sampleRate - .004), m] }));
      const s = audio.createBufferSource(), g = audio.createGain(), t = audio.currentTime, d = b.duration - da; s.buffer = b; g.gain.setValueAtTime(vol / forte, t); g.gain.setValueAtTime(vol / forte, t + Math.max(0, d - .05)); g.gain.linearRampToValueAtTime(0, t + d); s.connect(g).connect(audio.destination); s.start(0, da);
    } catch {}
  }
  addEventListener('click', e => { if (e.target.closest('.fusibile')) suona('porcellana', .35) });

  /* language */
  const NOMI = ['placeholder', 'aria-label', 'title', 'alt'];
  function lingua(l) {
    if (R.lang !== l) R.lang = l; document.title = l === 'it' ? 'Fisica II' : 'Physics II';
    for (const e of $$('[data-it]')) { const a = NOMI.find(n => e.getAttribute(n)); if (!a) continue; e._en ??= e.getAttribute(a); e.setAttribute(a, l === 'it' ? e.dataset.it : e._en) }
    if (chiamata) scriviVoce(); chiudi();
    for (const e of $$('.carta')) $('img', e).alt = e.getAttribute('aria-label');
    if (elenco.childElementCount) { elenco.replaceChildren(); perFoglio() } if (cerca.value) trova();
  }

  /* needles */
  const angolo = (p, v) => { v = Math.max(p[0][0], Math.min(p.at(-1)[0], v)); for (let i = 1; i < p.length; i++) if (v <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (v - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p.at(-1)[1] };
  const segna = (q, v) => { q._p ??= JSON.parse(q.dataset.punti); $('.ago', q).style.transform = `rotate(${(angolo(q._p, v) - q.dataset.riposo).toFixed(2)}deg)` };
  const ampere = $$('.amp .quadrante,.piccolo .quadrante'), volt = $('.volt .quadrante');

  /* the two station clocks tell the visitor's hour */
  const ora = () => { const t = new Date(); for (const o of $$('.oro')) { o.style.setProperty('--o', (t.getHours() % 12 * 30 + t.getMinutes() / 2).toFixed(1) + 'deg'); o.style.setProperty('--m', (t.getMinutes() * 6 + t.getSeconds() / 10).toFixed(1) + 'deg') } };
  ora(); setInterval(ora, 5000);

  /* what has been read: a sheet counts after a few seconds under the eyes */
  const letti = new Set(prendi('fii-read-v1', [])), sotto = {};
  function corso() {
    const q = letti.size / fogli.length * 100; ampere.forEach(a => segna(a, q));
    for (const f of $$('.fusibile')) { const s = fogli.filter(a => intero(a) >= +f.dataset.da && intero(a) <= +f.dataset.a); f.style.setProperty('--f', (s.filter(a => letti.has(a.id)).length / s.length).toFixed(3)) }
  }
  let mosso = Date.now();
  setInterval(() => {
    if (document.hidden || !qui || parte > 1 || Date.now() - mosso > 9e4 || $('dialog[open]')) return;
    sotto[qui.id] = (sotto[qui.id] || 0) + 1; if (sotto[qui.id] === 5 && !letti.has(qui.id)) { letti.add(qui.id); metti('fii-read-v1', [...letti]); corso() }
  }, 1000);

  /* day and night: the knife switch */
  const lama = $('#coltello'), buio = m => m ? 0 : 110;
  function notte(si) { R.classList.toggle('notte', si); lama.setAttribute('aria-checked', String(!si)); segna(volt, buio(si)); metti('fii-night-v1', si ? '1' : '0'); $('meta[name=theme-color]').content = si ? '#353c41' : '#cccfd1' }
  lama.addEventListener('click', () => { const si = !R.classList.contains('notte'); suona(si ? 'coltello_apri' : 'coltello_chiudi', .45); lama.classList.add('mossa'); notte(si) });

  /* where we are: the sheet under the line at 40% of the window */
  const lastre = $$('.lastra'), bottone = $('#apri'), reo = $('#reostato'), segno = $('.cartellino'), pomo = $('.pomello'); let qui = null, parte = 0, attesa = false, alto = 0, salva = 0;
  const segnalibro = a => { for (const s of $$('.da')) { const l = s.closest('a'), [en, it] = s.children; if (l.hash === '#' + a.id && l.vista) continue; l.vista = true; l.hash = a.id; en.textContent = 'go on from'; it.textContent = 'riprendi da'; s.lastChild.textContent = ' ' + numero(a) } };
  function posto() {
    attesa = false; const y = innerHeight * .4; let a = 0, b = fogli.length - 1;
    while (a < b) { const m = (a + b + 1) >> 1; if (fogli[m].getBoundingClientRect().top <= y) a = m; else b = m - 1 }
    const r = fogli[a].getBoundingClientRect(), f = (y - r.top) / r.height; qui = f < 0 || f > 1 && a === fogli.length - 1 ? null : fogli[a]; parte = f;
    const v = ((a + Math.min(1, Math.max(0, f))) / fogli.length).toFixed(5); pomo.style.setProperty('--qui', v); segno.style.setProperty('--qui', v);
    reo.setAttribute('aria-valuenow', intero(fogli[a])); reo.setAttribute('aria-valuetext', numero(fogli[a]) + ' ' + titolo(fogli[a]));
    R.classList.toggle('oltre', scrollY > innerHeight * .7);
    for (const [e, p] of [[bottone, 74], [reo, innerHeight / 2], [$('.piccolo'), innerHeight - 110]]) e.classList.toggle('buia', lastre.some(l => { const q = l.getBoundingClientRect(); return q.top <= p && q.bottom > p }));
    R.classList.toggle('fuori', !qui || f > 1); if (qui && f <= 1) { const id = qui.id; clearTimeout(salva); salva = setTimeout(() => metti('fii-place-v1', id), 800); segnalibro(qui) }
  }
  const poi = () => { mosso = Date.now(); if (!attesa) { attesa = true; requestAnimationFrame(posto) } };
  addEventListener('scroll', poi, { passive: true });
  const forma = () => innerWidth + ' ' + $('.linea').offsetHeight; addEventListener('resize', () => { const h = forma(); if (h !== alto) { alto = h; if (qui) { const r = qui.getBoundingClientRect(); scrollBy(0, r.top + r.height * parte - innerHeight * .4) } } poi() });
  const ripresa = prendi('fii-place-v1', null) || (() => { try { return localStorage.getItem('fii-place-v1') } catch { return null } })();
  if (ripresa && document.getElementById(ripresa)) segnalibro(document.getElementById(ripresa));

  /* a formula wider than its place (Safari spaces them more) gets its true width */
  const formule = (E, volte = 4) => { const m = E.filter(e => e.scrollWidth > e.clientWidth + 1).flatMap(e => { const q = e.getBoundingClientRect(); return [...e.querySelectorAll('math')].map(f => [f, Math.max(...[...f.querySelectorAll('*')].map(x => x.getBoundingClientRect().right)) - q.left, q.width]) }); for (const [f, l, p] of m) if (l > p) f.style.setProperty('--w', l / parseFloat(getComputedStyle(f).fontSize) * 1.01); if (m.length && volte > 1) formule(E, volte - 1) };
  const vicine = new IntersectionObserver(l => { for (const { target: c, isIntersecting: si } of l) if (si) { const E = $$('.eq', c); vicine.unobserve(c); if (E[0]?.clientWidth === 0) vicine.observe(c); /* not drawn yet */ else formule(E) } }, { rootMargin: '50%' }), misura = () => CSS.supports('overflow-clip-margin', '8px') ? $$('.coda').forEach(e => vicine.observe(e)) : formule($$('.eq'));
  document.fonts.load('1em Mate').then(misura, misura); let largo = innerWidth, dopo = 0; addEventListener('resize', () => { if (innerWidth !== largo) { largo = innerWidth; clearTimeout(dopo); dopo = setTimeout(misura, 200) } });
  /* the slide: a knob taken off its centre keeps that distance; at the upper end there is the board. The browser must not carry the picture away */
  addEventListener('dragstart', e => { if (e.target.closest?.('#reostato,.vetro')) e.preventDefault() });
  const vai = a => { a === fogli[0] ? scrollTo(0, a.offsetTop) : a.scrollIntoView(); poi() };
  function dito(e) {
    const r = reo.getBoundingClientRect(), m = matchMedia('(max-width:900px)').matches ? 18 : 34, p = Math.min(.99999, Math.max(0, (e.clientY - scarto - r.top - m) / (r.height - 2 * m))), i = Math.floor(p * fogli.length), a = fogli[i], b = a.getBoundingClientRect();
    if (p) scrollBy(0, b.top + b.height * (p * fogli.length - i) - innerHeight * .4); else scrollTo(0, 0);
    segno.textContent = p ? numero(a) + ' · ' + titolo(a) : R.lang === 'it' ? 'il quadro' : 'the board'; segno.classList.add('si'); clearTimeout(segno._t);
  }
  let preso = null, inizio = null, scarto = null; const lascia = () => { preso = inizio = null };
  reo.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary) return; preso = e.pointerId; reo.setPointerCapture(preso); const k = pomo.getBoundingClientRect(), d = e.clientY - k.top - k.height / 2; scarto = Math.abs(d) < k.height / 2 ? d : null; if (e.pointerType !== 'mouse') inizio = e; else if (scarto === null) dito(e) });
  reo.addEventListener('pointermove', e => { if (e.pointerId !== preso) return; if (inizio) { const y = Math.abs(e.clientY - inizio.clientY); if (y < 8 || y < Math.abs(e.clientX - inizio.clientX)) return; inizio = null } dito(e) });
  reo.addEventListener('pointerup', e => { if (inizio && scarto === null && Math.hypot(e.clientX - inizio.clientX, e.clientY - inizio.clientY) < 8) dito(e); lascia() });
  reo.addEventListener('pointercancel', lascia); addEventListener('pointerdown', e => { if (!e.isPrimary) lascia() }, true);
  reo.addEventListener('lostpointercapture', () => { lascia(); segno._t = setTimeout(() => segno.classList.remove('si'), 800) });
  const passo = n => { let i = qui ? fogli.indexOf(qui) : -1; if (i < 0) { if (scrollY > fogli.at(-1).offsetTop) { if (n > 0) return; i = fogli.length } else if (n < 0) i = 0 } vai(fogli[Math.max(0, Math.min(fogli.length - 1, i + n))]) };
  reo.addEventListener('keydown', e => { const n = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 10, PageUp: -10 }[e.key]; if (n) { e.preventDefault(); passo(n) } if (e.key === 'Home') { e.preventDefault(); vai(fogli[0]) } if (e.key === 'End') { e.preventDefault(); vai(fogli.at(-1)) } });
  $('.tacche').innerHTML = $$('.lezione').map(l => { const a = l.closest('article'), i = fogli.indexOf(a), y = parseFloat(a.style.getPropertyValue('--y')) || 0; return `<i class="${l.className.split(' ')[1]}" style="top:calc(34px + (100% - 68px)*${((i + (l.parentNode.localName === 'aside' ? y : 0)) / fogli.length).toFixed(4)})"></i>` }).join('')
    + $$('.linea').map((s, i) => { let a = s.nextElementSibling; if (a && a.localName !== 'article') a = $('article', a); return `<a href="#${s.id}" tabindex="-1" style="top:calc(34px + (100% - 68px)*${(fogli.indexOf(a) / fogli.length).toFixed(4)})">${i + 1}</a>` }).join('');

  /* index: by day, by sheet, and through every written word */
  const ind = $('#indice'), cerca = $('#tocSearch'), stato = $('#tocStatus'), giorni = $('#giorni'), elenco = $('#fogli'), trovati = $('#trovati'); let testi = null;
  const leggi = () => testi ||= fetch('testi.json').then(r => r.json()).then(t => { const o = {}; for (const p in t) o['p' + p] = [t[p], liscio(t[p])]; return o }).catch(() => { testi = null; return {} });
  const liscio = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), pulisci = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const voce = (a, t = '') => `<li><a href="#${a.id}"><b>${numero(a)}</b><span>${pulisci(titolo(a))}${t}</span></a></li>`;
  const perFoglio = () => { elenco.innerHTML = fogli.map(a => voce(a)).join('') };
  function chiave(k) { for (const b of $$('.chiavi [role=tab]')) b.setAttribute('aria-selected', String(b.dataset.chiave === k)); if (k === 'foglio' && !elenco.childElementCount) perFoglio(); if (k === 'domanda') { ind.close(); $('#oral-questions').scrollIntoView(); chiave('giorno'); return } giorni.hidden = k !== 'giorno'; elenco.hidden = k !== 'foglio'; trovati.hidden = true }
  $('.chiavi').addEventListener('click', e => { const b = e.target.closest('[data-chiave]'); if (b) { cerca.value = ''; stato.textContent = ''; chiave(b.dataset.chiave) } });
  async function trova() {
    const q = liscio(cerca.value.trim()), k = $('.chiavi [aria-selected=true]').dataset.chiave; if (!q) { stato.textContent = ''; chiave(k); return }
    const testi = await leggi();
    if (q !== liscio(cerca.value.trim())) return;
    const g = /^(\d{1,2})[/.](\d{1,2})$/.exec(q), dì = g && +g[1] + '/' + +g[2], L = $$('li', giorni), j = L.findIndex(x => $('b', x).textContent === dì);
    if (j >= 0) { const di = x => fogli.indexOf($('#p' + x.dataset.p) || $('#p' + x.dataset.p + '_1')), da = di(L[j]), fino = L[j + 1] ? di(L[j + 1]) : fogli.length; return mostra(fogli.slice(da, Math.max(da + 1, fino)).map(a => [0, a, ''])) }
    const parole = q.split(/\s+/), n = /^\d{1,3}(\.\d)?$/.test(q) ? q : null, out = [];
    for (const a of fogli) {
      a._t ??= liscio([$('.testa', a), $('.coda', a)].map(e => [...e.querySelectorAll('h2,.s,.g,.t')].map(x => x.textContent).join(' ')).join(' ') + ' ' + $$(':scope>aside>.lezione', a).map(x => x.textContent).join(' '));
      const [t, l] = testi[a.id] || ['', '']; if (n) { if (parseFloat(numero(a)) === parseFloat(n) || String(intero(a)) === n) out.push([0, a, '']); continue }
      const su = liscio(titolo(a)), dove = parole.map(p => su.includes(p) ? 3 : a._t.includes(p) ? 2 : l.includes(p) ? 1 : 0); if (dove.includes(0)) continue;
      let pezzo = ''; const i = l.length === t.length ? l.indexOf(q) >= 0 ? l.indexOf(q) : l.indexOf(parole[0]) : -1;
      if (i >= 0) { const d = l.indexOf(q) >= 0 ? q.length : parole[0].length; pezzo = `<p lang="it" class="sempre">${i > 60 ? '…' : ''}${pulisci(t.slice(Math.max(0, i - 60), i))}<mark>${pulisci(t.slice(i, i + d))}</mark>${pulisci(t.slice(i + d, i + d + 90))}…</p>` }
      out.push([-dove.reduce((x, y) => x + y, 0), a, pezzo]);
    }
    mostra(out);
  }
  function mostra(out) {
    out.sort((x, y) => x[0] - y[0]); trovati.innerHTML = out.map(o => voce(o[1], o[2])).join(''); giorni.hidden = elenco.hidden = true; trovati.hidden = false;
    stato.textContent = R.lang === 'it' ? (out.length === 1 ? '1 foglio' : out.length + ' fogli') : (out.length === 1 ? '1 sheet' : out.length + ' sheets');
  }
  cerca.addEventListener('input', trova);
  cerca.addEventListener('keydown', e => { if (e.key === 'Escape' && cerca.value) { e.preventDefault(); cerca.value = ''; trova() } if (e.key === 'Enter') { e.preventDefault(); const a = $('a', trovati.hidden ? null : trovati); if (a) a.click() } });
  const apri = scrivi => { if (ind.open) return; suona('pulsante', .3); ind.showModal(); ind.scrollTop = 0; if (qui) { const l = $$('li', giorni).filter(x => fogli.indexOf($('#p' + x.dataset.p)) <= fogli.indexOf(qui)).pop(); $$('.qui', giorni).forEach(x => x.classList.remove('qui')); l?.classList.add('qui') } scrivi ? cerca.focus() : ind.focus() };
  addEventListener('click', e => { const b = e.target.closest('[data-apri]'); if (b) { e.preventDefault(); apri(matchMedia('(hover:hover)').matches) } const a = e.target.closest('dialog a[href^="#"]'); if (a) a.closest('dialog').close() });

  /* typed text: E_0R, e^(ikx) of the readers become true subscripts and exponents; what is in square brackets is not on the sheet */
  function dotto(t) {
    t = pulisci(t).replace(/_(∞|ℓ|[A-Za-z0-9\u0370-\u03ff∥⊥]+)/g, '<sub>$1</sub>'); let o = '', i = 0;
    while (i < t.length) { if (/[_^][({]/.test(t.slice(i, i + 2))) { const a = t[i + 1], z = a === '(' ? ')' : '}', q = t[i] === '^' ? 'sup>' : 'sub>'; let d = 1, j = i + 2; while (j < t.length && d) { if (t[j] === a) d++; if (t[j] === z) d--; j++ } o += '<' + q + t.slice(i + 2, j - 1).replace(/\^\(([^)]*)\)/g, '$1') + '</' + q; i = j } else if (t[i] === '^' && /[A-Za-z0-9\u0370-\u03ff∞½−+-]/.test(t[i + 1] || '')) { const m = /^[−+-]?([A-Za-z0-9]+|[\u0370-\u03ff]+|[∞½])/.exec(t.slice(i + 1)); o += m ? '<sup>' + m[0] + '</sup>' : '^'; i += 1 + (m ? m[0].length : 0) } else o += t[i++] }
    return o.replace(/\[([^\]]*)\]/g, '<i>[$1]</i>');
  }

  /* the lens */
  const lente = $('#lente'), vetro = $('.vetro'); let sotto_lente = null, aperta_su = null, scritto = false;
  async function guarda(a, fx = .5, fy = 0) {
    sotto_lente = a; $('.barra span').textContent = numero(a); lente.classList.toggle('scura', !!a.closest('.lastra')); lente.classList.toggle('chiara', a.classList.contains('foto')); $('.scritto').setAttribute('aria-pressed', String(scritto));
    if (scritto) { const testi = await leggi(); if (sotto_lente !== a || !scritto) return; const d = document.createElement('div'); d.className = 'testo sempre'; d.lang = 'it'; d.innerHTML = dotto(testi[a.id]?.[0] || (R.lang === 'it' ? 'Testo non disponibile adesso.' : 'The text is not available now.')); vetro.replaceChildren(d); vetro.scrollTop = 0; return }
    const v = $('.carta img', a), i = new Image(v.width, v.height), w = Math.max(innerWidth * 1.02, Math.min(+v.getAttribute('width') * 1.25, innerWidth < 900 ? innerWidth * 2.4 : 1900)); i.src = v.src; i.alt = v.alt; i.style.width = w + 'px'; i.style.height = 'auto'; vetro.replaceChildren(i);
    vetro.scrollTo(w * fx - innerWidth / 2, 66 + w * v.getAttribute('height') / v.getAttribute('width') * fy - innerHeight / 2);
  }
  $('main').addEventListener('click', e => { const c = e.target.closest('.carta'); if (!c || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); const r = c.getBoundingClientRect(); scritto = false; lente.showModal(); aperta_su = c.closest('article'); guarda(aperta_su, e.clientX ? (e.clientX - r.left) / r.width : .5, e.clientX ? (e.clientY - r.top) / r.height : 0) });
  $('.barra').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.va) { const a = fogli[fogli.indexOf(sotto_lente) + +b.dataset.va]; if (a) guarda(a) } else { scritto = !scritto; guarda(sotto_lente) } });
  lente.addEventListener('close', () => { if (sotto_lente && sotto_lente !== aperta_su) vai(sotto_lente) });
  { let g = null; vetro.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || scritto) return; g = [e.clientX, e.clientY, vetro.scrollLeft, vetro.scrollTop]; vetro.setPointerCapture(e.pointerId); vetro.classList.add('preso') }); vetro.addEventListener('pointermove', e => { if (g) vetro.scrollTo(g[2] - e.clientX + g[0], g[3] - e.clientY + g[1]) }); const fine = () => { g = null; vetro.classList.remove('preso') }; vetro.addEventListener('pointerup', fine); vetro.addEventListener('pointercancel', fine) }

  /* the oral part: the ticks keep the numbers they always had */
  const righe = new Map($$('.zona.dom').map(z => [z.dataset.d, z])), QUADRANTE = '-ABCDEFGHJKLMNOPRSTUVXY123', tel = $('#telegrafo'), fogliazzo = $('#risposta'); let chiamata = null, giri = 0, ultime = [];
  const detta = k => { const z = righe.get(k); return { z, parte: k[0], l: k.slice(1), testo: z.title, fogli: z.dataset.f.split(' ').filter(Boolean), n: z.dataset.n.split(' ') } }, saputa = k => detta(k).n.every(n => fatte[n]);
  const corpo = k => { const q = detta(k), it = R.lang === 'it'; return `<p class="sigla">${'I'.repeat(q.parte)} · ${q.l}</p><p class="testo">${pulisci(q.testo)}</p><p class="dove">${q.fogli.length ? (it ? q.fogli.length > 1 ? 'fogli' : 'foglio' : q.fogli.length > 1 ? 'sheets' : 'sheet') + ' ' : ''}${q.fogli.map(f => `<a href="#p${f === '113' ? '113_1' : f}">${f}</a>`).join(' ')} <i>·</i> <a class="riga" href="#scheda${q.parte}" data-riga="${k}">${it ? 'sulla scheda' : 'on the oral sheet'}</a></p><label class="so"><input type="checkbox" data-so="${k}"${saputa(k) ? ' checked' : ''}><span>${it ? 'la so' : 'I know it'}</span></label>` };
  function scriviVoce() { const v = $('#voce'); v.innerHTML = chiamata.length > 1 ? corpo(chiamata) : `<p>${R.lang === 'it' ? 'Il quadrante è svedese: gli mancano I, Q, W e Z, e sotto Å, Ä e Ö non ci sono domande.' : 'The dial is Swedish: I, Q, W and Z are missing, and there are no questions under Å, Ä and Ö.'}</p>` }
  /* the handle always goes on clockwise, like the real one; a letter that is not on the dial leaves it at the top */
  function gira(i, dritto) { const o = ((giri % 26) + 26) % 26; let d = i - o; if (dritto) d = ((d + 39) % 26) - 13; else if (d < 0) d += 26; const da = giri; giri += d; tel.style.setProperty('--l', giri); tel.setAttribute('aria-valuenow', i); tel.setAttribute('aria-valuetext', i > 22 ? 'ÅÄÖ'[i - 23] : i ? QUADRANTE[i] : '–'); return Math.abs(giri - da) }
  function chiama(k, campanello) {
    chiamata = k; const q = k.length > 1 ? detta(k) : null, a = $('#chiama'), f = $$('.finestra', a); if (q) { const i = QUADRANTE.indexOf(q.l[0]); gira(i > 0 ? i : 0) }
    a.classList.toggle('risponde', !!q); f.forEach(x => x.classList.remove('giu')); clearTimeout(a._t);
    if (campanello) { suona('campanello', .3); a.classList.remove('suona'); void a.offsetWidth; a.classList.add('suona') }
    if (q) a._t = setTimeout(() => { f[0].firstChild.textContent = 'I'.repeat(q.parte); f[1].firstChild.textContent = q.l; f.forEach(x => x.classList.add('giu')); suona('levetta', .25) }, campanello ? 520 : 160); scriviVoce();
  }
  $('#chiama').addEventListener('click', () => { const K = [...righe.keys()]; let v = K.filter(k => !saputa(k) && !ultime.includes(k)); if (!v.length) v = K.filter(k => k !== chiamata); const k = v[Math.floor(Math.random() * v.length)]; ultime = [k, ...ultime].slice(0, 8); chiama(k, true) });
  const sotto_mano = i => { const l = QUADRANTE[i]; if (!i || i > 22) return chiama('-'); const k = chiamata === '1' + l ? '2' + l : '1' + l; chiama(righe.has(k) ? k : '1' + l) };
  const lettera = e => { const r = tel.getBoundingClientRect(), s = getComputedStyle(tel), x = e.clientX - r.left - r.width * parseFloat(s.getPropertyValue('--cx')) / 100, y = e.clientY - r.top - r.height * parseFloat(s.getPropertyValue('--cy')) / 100; return [((Math.round(Math.atan2(x, -y) / Math.PI * 13) % 26) + 26) % 26, Math.hypot(x, y) / r.width] };
  { let mano = false, i = 0; const asta = $('.gira');
    asta.addEventListener('pointerdown', e => { if (e.button) return; mano = true; i = ((giri % 26) + 26) % 26; asta.setPointerCapture(e.pointerId); tel.classList.add('presa'); e.preventDefault(); tel.focus({ preventScroll: true }) });
    asta.addEventListener('pointermove', e => { if (!mano) return; const [n] = lettera(e); if (n !== i) { i = n; gira(n, true); suona('passo', .16) } });
    const fine = () => { if (!mano) return; mano = false; tel.classList.remove('presa'); sotto_mano(i) }; asta.addEventListener('pointerup', fine); asta.addEventListener('pointercancel', fine);
    asta.addEventListener('click', e => e.stopPropagation()); tel.addEventListener('click', e => { const [n, d] = lettera(e); if (d > .4) return; gira(n); suona('passo', .2); sotto_mano(n) });
    tel.addEventListener('keydown', e => { const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: 25, ArrowDown: 25 }[e.key], o = ((giri % 26) + 26) % 26; if (n) { e.preventDefault(); gira((o + n) % 26, true); suona('passo', .16); sotto_mano((o + n) % 26) } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sotto_mano(o) } }) }
  /* a lettered line of the two sheets answers on a small slate beside it */
  function chiudi(torna) { if (fogliazzo.hidden) return; const z = $('.zona.ora'); if (torna === true && z && fogliazzo.contains(document.activeElement)) z.focus({ preventScroll: true }); fogliazzo.hidden = true; $$('.zona.ora').forEach(z => z.classList.remove('ora')) }
  $('.schede').addEventListener('click', e => { const z = e.target.closest('.dom'); if (!z) return; e.stopPropagation(); $$('.zona.ora').forEach(x => x.classList.remove('ora')); z.classList.add('ora'); fogliazzo.innerHTML = corpo(z.dataset.d); fogliazzo.hidden = false; suona('levetta', .25);
    const r = z.getBoundingClientRect(), w = fogliazzo.offsetWidth, h = fogliazzo.offsetHeight; fogliazzo.style.left = Math.max(10, Math.min(innerWidth - w - 130, r.left + 40)) + 'px'; fogliazzo.style.top = (r.bottom + h + 14 < innerHeight ? r.bottom + 8 : Math.max(10, r.top - h - 8)) + 'px'; if (!e.detail) fogliazzo.focus({ preventScroll: true }) });
  addEventListener('click', e => { if (!e.target.closest('#risposta') || e.target.closest('a')) chiudi(); const a = e.target.closest('[data-riga]'); if (!a) return; e.preventDefault(); chiudi(); const z = righe.get(a.dataset.riga); $$('.zona.ora').forEach(x => x.classList.remove('ora')); z.classList.add('ora'); z.scrollIntoView({ block: 'center', inline: 'nearest' }) });
  addEventListener('scroll', () => { if (!fogliazzo.hidden && innerWidth > 900 && !fogliazzo.matches(':focus-within')) chiudi() }, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') chiudi(true) });
  addEventListener('change', e => { const c = e.target, k = c.dataset?.so; if (!k) return; for (const n of detta(k).n) { fatte[n] = c.checked; const s = $(`[data-q="${n}"]`); if (s) s.checked = c.checked } metti('fii-oral-review-v1', fatte); suona('levetta', .3); conta(); $$('[data-so]').forEach(x => x.checked = saputa(x.dataset.so)) });
  const fatte = prendi('fii-oral-review-v1', {}) || {}, spunte = $$('[data-q]');
  function conta() { $('#oralProgress').textContent = `${spunte.filter(c => c.checked).length} / ${spunte.length}`; for (const s of $$('.conto')) { const c = $$('[data-q]', s.closest('details')); s.textContent = `${c.filter(x => x.checked).length} / ${c.length}` } }
  for (const c of spunte) c.checked = fatte[c.dataset.q] === true;
  $('.domande').addEventListener('change', e => { const c = e.target; if (!c.dataset.q) return; fatte[c.dataset.q] = c.checked; metti('fii-oral-review-v1', fatte); suona('levetta', .3); conta(); $$('[data-so]').forEach(x => x.checked = saputa(x.dataset.so)) });
  const svela = () => { const t = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null, d = t?.closest('details'); if (d) { d.open = true; t.scrollIntoView() } };
  addEventListener('hashchange', svela);

  /* Safari does not keep the reader's place by itself when the words above grow or shrink */
  const fermo = f => { const y = innerHeight * .4, e = CSS.supports('overflow-clip-margin', '8px') ? null : $$('article,.linea,section.orale>*,footer').find(e => e.getBoundingClientRect().bottom > y), r = e?.getBoundingClientRect(); f(); if (e && r.top < y) { const q = e.getBoundingClientRect(); scrollBy(0, q.top + q.height * (y - r.top) / r.height - y) } };
  addEventListener('click', e => { const b = e.target.closest('[data-lingua]'); if (!b) return; const l = b.dataset.lingua || (R.lang === 'en' ? 'it' : 'en'); if (l === R.lang) return metti('cp-language-v1', l); suona('interruttore', .4); metti('cp-language-v1', l); fermo(() => lingua(l)); poi() });
  addEventListener('pageshow', e => { let l; try { l = e.persisted && localStorage.getItem('cp-language-v1') } catch {} if (l && l !== R.lang) { lingua(l === 'it' ? 'it' : 'en'); poi() } }); // back with the browser's button: the language may have changed elsewhere
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || e.target.closest?.('[role=slider]')) return;
    if (lente.open) { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { const a = fogli[fogli.indexOf(sotto_lente) + n]; if (a) guarda(a) } return }
    if (e.key === '/') { e.preventDefault(); apri(true) } if (ind.open) return;
    if (e.key === 'ArrowRight') passo(1); if (e.key === 'ArrowLeft') passo(-1);
  });
  lingua(R.lang === 'it' ? 'it' : 'en'); conta(); posto(); svela();
  removeEventListener('click', R.presto, true); R.premuto?.click(); /* pressed while the page was still arriving */
  requestAnimationFrame(() => setTimeout(() => { corso(); notte(R.classList.contains('notte')); alto = forma() }, 250));
})();
