// the desk of formula sheet 2: search and places, the slide rule, the plate of 1891, the checklist
(() => {
  const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mem = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch { } } };
  // ---- language: only the words of the desk; the sheet itself is in Italian, as it was written
  let lang = mem.get('cp-language-v1') || new URLSearchParams(location.search).get('lang') || 'en'; if (lang !== 'it') lang = 'en'; window.CP_LANGUAGE = lang;
  const T = (en, it) => lang === 'it' ? it : en;
  if (lang === 'en') $$('[data-en]').forEach(e => { e.textContent = e.dataset.en; e.lang = 'en' }); else { $$('[data-aria]').forEach(e => e.setAttribute('aria-label', e.dataset.aria)); $$('[data-ph]').forEach(e => { e.placeholder = e.dataset.ph }) }
  if (innerWidth < 480) $('#cmd').placeholder = T('search or help', 'cerca o help'); // the long one does not fit beside rew and index
  $$('[data-language]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.language === lang); b.onclick = () => { if (b.dataset.language === lang) return mem.set('cp-language-v1', lang); try { localStorage.setItem('cp-language-v1', b.dataset.language); location.reload() } catch { location.search = 'lang=' + b.dataset.language } } });
  addEventListener('pageshow', e => { if (e.persisted && (mem.get('cp-language-v1') || lang) !== lang) location.reload() }); // back with the browser's button: the language may have changed elsewhere

  // ---- search index, taken before the formulas are drawn
  const main = $('main'), nav = $('#indice'), secs = $$('main>section'), entries = [];
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const greek = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'varepsilon', λ: 'lambda', μ: 'mu', µ: 'mu', ν: 'nu', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', ω: 'omega', ψ: 'psi', φ: 'phi', θ: 'theta', ħ: 'hbar', ℏ: 'hbar', Δ: 'delta', Σ: 'sum' };
  const words = s => plain([...s].map(c => greek[c] ? ' ' + greek[c] + ' ' : c).join('')).replace(/\\(mathrm|text|rm|left|right|frac|,|!|quad|qquad|;)/g, ' ').replace(/[\\{}$^_()[\]]/g, ' ').replace(/\s+/g, ' ');
  for (const s of secs) { let h3 = ''; const h2 = $('h2', s).textContent; entries.push({ e: s, s, h2, h3: '', t: words(h2 + ' ' + ($('.meta', s)?.textContent || '')), n: 3 });
    for (const e of $$('h3,.formula,li,.warning,p', s)) { if (e.closest('details,figure,.conto')) continue; if (e.tagName === 'H3') { h3 = e.textContent; entries.push({ e, s, h2, h3, t: words(h3), n: 2 }); continue } entries.push({ e, s, h2, h3, t: words(e.textContent), n: 1 }) } }
  for (const e of entries) e.all = ' ' + e.t + ' ' + words(e.h3 + ' ' + e.h2);
  const same = { constants: 'costanti', solids: 'solidi', molecular: 'molecolare', atomic: 'atomica', bands: 'bande', phonons: 'fononi', electrons: 'elettroni', metals: 'metalli', speed: 'velocita', gap: 'gap', boltzmann: 'k b', bohr: 'a 0', mass: 'mass', wavelength: 'lambda', frequency: 'frequenza', heat: 'calore', laser: 'n 2 n 1', magneton: 'mu b' };
  // topics whose formulas do not carry the name in words: names @ pieces of the formulas, as they are written in the sheet
  const flat = s => s.replace(/\\(mathrm|text|rm|left|right|quad|qquad|[,!;])|[{}\s]/g, ''), topics = String.raw`
bragg|diffrazione|diffraction|raggi x|x-ray|x ray @ 2d_{hkl}\sin\theta @ d_{hkl}=\frac @ 2k\sin\theta=G @ a_{\rm cubico}
wiedemann franz|wiedemann-franz|lorenz number|numero di lorenz @ \frac{\kappa}{\sigma T} @ \kappa=L_0
bose einstein|bose-einstein|bosoni|bosons @ \langle n\rangle=\frac @ Bosoni:
fermi dirac|fermi-dirac @ f(E)=\frac
selection rules|regole di selezione @ \Delta l=\pm1, @ \Delta r=\pm1 @ \Delta J=0 @ E1: @ M1: @ E2:
density of states|densita degli stati|densita di stati @ g(E)\propto @ g_{1D}(E) @ \frac{G(\omega)}{L} @ G(\omega)=\frac{L}{\pi}
effective mass|massa efficace @ \frac1{m^*} @ m_e^*= @ m^*=\frac
heat capacity|specific heat|calore specifico|capacita termica @ C_V
fine structure @ \Delta E_{fine} @ H_{SO}= @ \xi(r)=\frac
photoelectric|photoelectric effect|work function|effetto fotoelettrico|lavoro di estrazione @ K_{\max}=h\nu-\Phi
bond order|ordine di legame @ BO=\frac
reduced mass|massa ridotta @ \mu=\frac{m_eM} @ omonucleare:
density|densita @ \rho=\frac @ \rho(T)\simeq @ \rho=Nm/V
thermal conductivity|conducibilita termica|conduttivita termica @ \frac{\kappa}{\sigma T} @ \kappa
conductivity|electrical conductivity|conducibilita|conducibilita elettrica|conduttivita @ \sigma=\frac{ne^2 @ \sigma_{\rm el} @ \kappa
mean free path|cammino medio|libero cammino medio @ \ell=v_F\tau @ \kappa\simeq @ libero cammino medio
de broglie|neutroni|neutrons @ \lambda_n=
polarizability|polarizzabilita @ \alpha_{pol}^{(1s)} @ \alpha_{pol}
lifetime|life time|vita media|tempo di vita @ \tau=\frac1{A_{21}} @ \tau_i^{-1} @ \Delta\nu_N
linewidth|line width|natural width|larghezza di riga|larghezza naturale @ \Delta\nu_N @ \Delta\nu_D @ I(\omega)\propto @ \Delta\nu\sim
doppler|doppler width|larghezza doppler @ \Delta\nu_D
rotational|rotations|rotational energy|rotor|rotatore @ E_r=\frac @ \Delta E_{r\to r+1} @ r_{\max}\simeq
vibrational|vibrations|vibrational energy @ E_v=\hbar\omega @ \omega=\sqrt{\frac{k}{\mu}}
diatomic chain @ \omega_\pm^2 @ \omega_{ac}(0) @ v_s=a\sqrt{\frac{\gamma\zeta}
monatomic chain|phonon dispersion @ \omega(q)
fermi energy|energia di fermi @ E_F=\frac
fermi velocity|velocita di fermi @ v_F=\frac @ v_F\sim
fermi temperature|temperatura di fermi @ T_F=\frac
debye velocity|velocita di debye @ \frac1{v_D^3}
bohr radius|raggio di bohr @ a_0=5.29
bohr magneton|magnetone di bohr @ \mu_B=9.27
nuclear magneton|magnetone nucleare @ \mu_N=
speed of light|velocita della luce @ c=2.99792458
sound velocity|speed of sound|velocita del suono @ v_s=a @ v_s\sim
group velocity|velocita di gruppo @ v_g(q)= @ v_g=\frac1\hbar @ \vec v_g= @ v_g(\omega)=
reciprocal lattice|reticolo reciproco @ \vec b_j=2\pi @ \vec b_1=2\pi @ \vec G=h @ FCC e BCC sono
structure factor|fattore di struttura|extinctions|estinzioni @ \(h+k+l\) @ \(h,k,l\)
diamond @ N_{conv}=8 @ \vec\tau_1 @ Diamante:
semiconductor|semiconductors|semiconduttore @ n=p @ E_C-E_D @ E_A-E_V @ E_{CB}(k)=\frac
chemical potential @ \mu_{2D}(T) @ \mu_{3D}(T) @ \mu_{\rm chim}
population|population inversion|popolazione|inversione di popolazione @ \frac{N_2}{N_1} @ N_r\propto
quantum defect|alkali|alkali atoms @ n^*=n-\delta_l @ \delta_l\simeq @ Z^*(r)=1
black body|blackbody|black-body radiation|planck @ \rho(\nu,T)= @ P=\varepsilon\sigma @ \lambda_{\max}T
planck|planck constant|costante di planck @ h=6.626 @ \hbar=1.05
dipole|dipole moment|momento di dipolo @ A_{21}=\frac{\omega @ |\vec d_{21}| @ \vec d=-e @ \mu_z=eR
harmonic oscillator|oscillator|oscillatore|oscillatore armonico @ E_v=\hbar\omega @ E_n=\hbar\omega @ V(R)\simeq
partition function|funzione di partizione @ Z_1=1
electron mass|massa dell'elettrone|massa elettrone @ m_e=9.1
proton mass|massa del protone|massa protone @ m_p=1.67
boltzmann constant|costante di boltzmann @ k_B=1.38
avogadro|avogadro number|numero di avogadro @ N_A=6.02
rydberg|rydberg energy @ R_y=13.6
plasma frequency|frequenza di plasma @ \omega_p=\sqrt
band gap|energy gap|gap @ E_g= @ 2|V_G|
bandwidth|larghezza di banda @ W=4| @ W_{VB}
lattice parameter|lattice constant|parametro reticolare|passo reticolare @ a=(\frac{N @ a_{\rm cubico}
conversions|units @ Conversioni che`.trim().split('\n').map(l => { const [n, ...f] = l.split(' @ '); return { n: n.split('|'), f: f.map(flat) } }); for (const e of entries) e.r = flat(e.e.textContent);
  const topic = q => { const w = plain(q).trim().replace(/\s+/g, ' '), pick = l => l.flatMap(t => t.f.flatMap(f => entries.filter(e => (e.n === 1 || f === 'Conversioniche') && e.r.includes(f)))), x = topics.filter(t => t.n.includes(w)); return x.length ? [pick(x), []] : [[], w.length > 3 ? pick(topics.filter(t => t.n.some(n => n.startsWith(w)))) : []] };
  window.Temi = { topics, entries };
  const find = q => { const [a, b] = topic(q); return [...new Set([...a, ...byWord(q), ...b])].slice(0, 40) }, byWord = q => { const w = words(q).split(' ').filter(Boolean); if (!w.length) return []; return entries.map(e => { let p = 0; for (const x of w) { const y = same[x], own = e.t.includes(x) || y && (' ' + e.t).includes(y), all = own || e.all.includes(x) || y && e.all.includes(y); if (!all) return null; p += own ? (new RegExp('(^| )' + x.replace(/[^a-z0-9]/g, '.')).test(e.t) ? 3 : 2) : .5 } return { e, p: p + (e.n > 1 && p >= w.length * 2 ? e.n : 0) } }).filter(Boolean).sort((a, b) => b.p - a.p).slice(0, 40).map(x => x.e) };

  // ---- formulas: drawn a few at a time, the page never waits for them
  const add = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s) }), K = 'katex/';
  const opt = { fleqn: true, delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false };
  // a full stop or a comma never starts a line by itself after a formula
  const stick = u => $$(':not(.katex-display)>.katex', u).forEach(k => {
    let n = k; while (n !== u && !n.nextSibling) n = n.parentNode; const t = n !== u && !k.closest('.unito') && n.nextSibling, m = t && t.nodeType === 3 && /^[.,;:!?)]+/.exec(t.data); if (!m) return;
    if (t.data.length > m[0].length) t.splitText(m[0].length); const s = document.createElement('span'); s.className = 'unito'; n.before(s); s.append(n, t); $$('.katex-html>.base+.base', k).forEach(b => { const i = document.createElement('i'); i.textContent = '\u200b'; b.before(i) }) });
  // a formula wider than the phone is set again so that it can turn the line after = and after the commas
  const tex = new Map, breathe = () => new Promise(r => { const c = new MessageChannel; c.port1.onmessage = r; c.port2.postMessage(0) }), few = async (l, f) => { let t = performance.now(); hold(); for (const e of l) { f(e); if (performance.now() - t > 14) { hold(true); await breathe(); hold(); t = performance.now() } } hold(true) };
  const pieces = s => { if (/\\begin/.test(s)) return [s]; const o = []; let d = 0, a = 0; for (let i = 0; i < s.length; i++) { if (s[i] === '\\') { const m = /^\\(left|right|qquad|quad)(?![a-zA-Z])/.exec(s.slice(i, i + 8)); if (m?.[1] === 'left') d++; else if (m?.[1] === 'right') d--; else if (m && !d) { o.push(s.slice(a, i)); a = i + m[0].length } i += m ? m[0].length - 1 : 1 } else if (s[i] === '{') d++; else if (s[i] === '}') d-- } o.push(s.slice(a)); return o.map(x => x.trim()).filter(Boolean) };
  const wrap = async l => { l = l.filter(e => tex.has(e) && e.clientWidth && e.scrollWidth > e.clientWidth + 1); await few(l, e => { e.classList.add('piega'); e.replaceChildren(...pieces(tex.get(e)).map(p => { const s = document.createElement('span'); katex.render('\\displaystyle ' + p, s, { throwOnError: false }); return s })) }); await few(l, shrink) };
  let lap = 0; const fold = async () => { const id = ++lap; await few([...tex.keys()].filter(e => e.classList.contains('piega')), e => { e.classList.remove('piega'); e.style.fontSize = ''; katex.render(tex.get(e), e, { displayMode: true, fleqn: true, throwOnError: false }) }); if (id === lap) await wrap([...tex.keys()]) };
  // what still does not fit becomes a little smaller, never under two thirds
  const shrink = e => { let z = 1; while (z > .66 && e.scrollWidth > e.clientWidth + 1) e.style.fontSize = (z = +(z - .04).toFixed(2)) + 'em' };
  let wide = innerWidth; addEventListener('resize', () => { if (innerWidth === wide || !window.katex) return; wide = innerWidth; fold() });
  let touched = false; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, () => { touched = true }, { passive: true, once: true }));
  // the line being read stays where it is while formulas and letters arrive; whoever scrolls takes another line
  const root = document.documentElement, high = e => e.getBoundingClientRect().top, low = e => e.getBoundingClientRect().bottom, spots = s => $$('.formula,li,.warning,h2,h3,p,summary', s).filter(e => !e.closest('.figure-panel-body'));
  const reading = () => { const l = innerHeight * .12; if (scrollY < 40 || high(secs[0]) > l) return null; const k = spots(secs.find(s => low(s) > l) || secs.at(-1)), i = k.findIndex(e => low(e) > l); return k[i] && high(k[i]) < innerHeight ? k[i] : k.at(i < 0 ? i : i - 1) };
  let held = null, want = 0, was = 0, mine = false, moving = false; const grip = (e, y) => { held = e; want = y; was = scrollY }, hold = same => { // same: nobody had the time to scroll since the last look, only the browser when the page became shorter
    if (!moving) return; const end = root.scrollHeight - root.clientHeight; if (held && (!held.getClientRects().length || !mine && same !== true && Math.abs(scrollY - was) > .1 && (was < end || scrollY < end - 1))) held = null;
    if (!held) { const e = reading(); if (e) grip(e, high(e)) } if (held) { const d = high(held) - want; if (Math.abs(d) >= 1) scrollBy({ top: d, behavior: 'instant' }) } was = scrollY };
  // a reload, or Back, returns to that line and not to a number of pixels: the formulas have no height yet
  let key, kept = null; try { const id = history.state?.visita || Date.now().toString(36); key = 'formulario2-' + id; kept = JSON.parse(sessionStorage.getItem(key)); history.replaceState({ ...history.state, visita: id }, '') } catch { }
  const save = () => { const e = reading(), s = e && e.closest('section'); try { sessionStorage.setItem(key, JSON.stringify(e ? [s.id, spots(s).indexOf(e), low(e) < 0 ? 14 : Math.round(high(e))] : 0)) } catch { } };
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save() });
  { let e = null; try { e = kept ? spots(document.getElementById(kept[0]))[kept[1]] : kept === null && location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))) } catch { } const free = () => { mine = false }; moving = true; root.style.overflowAnchor = 'none';
    if (e) { grip(e, kept ? kept[2] : 18); mine = true; if (kept) history.scrollRestoration = 'manual'; hold() } ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, free, { once: true, passive: true })); addEventListener('load', () => setTimeout(free, 200));
    addEventListener('click', e => { if (moving && main.contains(e.target)) grip(e.target, high(e.target)) }, true); document.fonts?.forEach(f => f.loaded.then(() => requestAnimationFrame(hold), () => { })) } // what is touched stays under the finger
  const rest = () => { hold(); moving = false; root.style.overflowAnchor = ''; if (kept) history.scrollRestoration = 'auto' };
  const draw = add(K + 'katex.min.js').then(() => add(K + 'auto-render.min.js')).then(() => new Promise(ok => { const list = $$('.formula,li:not(#check li),#check li>div,.warning,.meta,h2,h3,main p').filter(e => /\\[[(]|\$\$/.test(e.textContent)); const near = e => Math.abs(e.getBoundingClientRect().top); const first = list.map(e => [near(e), e]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    (async () => { // first what is near the screen; the rest is set outside the page and put in, and its long lines turned, one section at a time
      const one = e => { if (e.classList.contains('formula')) tex.set(e, e.textContent.trim().replace(/^\\\[|\\\]$/g, '')); const c = e.cloneNode(true); renderMathInElement(c, opt); stick(c); return [...c.childNodes] }; for (const f of ['Main', 'Size1', 'Size2', 'Size3', 'Size4', 'Caligraphic']) document.fonts?.load(`1em KaTeX_${f}`); document.fonts?.load('italic 1em KaTeX_Math'); // all the letters at once, not one after the other
      const a = first.splice(0, 24); await few(a, e => e.replaceChildren(...one(e))); await wrap(a); document.fonts?.ready.then(() => wrap(a));
      // the opening movement of the glass goes first, unless somebody is already at work
      for (const t = performance.now(); alone && !touched && performance.now() - t < 2500;) await new Promise(r => setTimeout(r, 80));
      const by = new Map; for (const e of first) { const s = e.closest('section') || main; if (!by.has(s)) by.set(s, []); by.get(s).push(e) } for (const l of by.values()) { const n = []; await few(l, e => n.push(one(e))); l.forEach((e, i) => e.replaceChildren(...n[i])); hold(true); await wrap(l); await breathe() } await document.fonts?.ready; await wrap([...tex.keys()]); rest(); document.documentElement.dataset.math = 'ready'; if (!out.hidden && $('.hit', out)) list(hits); ok() })() })).catch(e => { rest(); document.documentElement.dataset.math = 'none'; if (window.katex) console.error(e) });

  // ---- places: every jump remembers where you were
  const back = [], fwd = [], rewB = $('#indietro'), osd = $('#osd'), out = $('#fuori'), cmd = $('#cmd'), open = $('#apri'); let osdT;
  const say = t => { osd.textContent = t; osd.hidden = false; clearTimeout(osdT); osdT = setTimeout(() => { osd.hidden = true }, 1100) };
  const slide = y => scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' }), shut = () => { out.hidden = true; nav.classList.remove('su2'); open.setAttribute('aria-expanded', 'false') };
  const jump = (e, block = 'start') => { back.push(scrollY); fwd.length = 0; rewB.hidden = false; shut(); cmd.blur(); e.scrollIntoView({ block, behavior: 'instant' }); if (e.tagName !== 'SECTION') { e.classList.remove('qui'); void e.offsetWidth; e.classList.add('qui') } };
  const rewind = () => { if (!back.length) return T('rew: start of the tape', 'rew: inizio del nastro'); fwd.push(scrollY); say('◀◀ rew'); slide(back.pop()); rewB.hidden = !back.length; shut(); cmd.blur() };
  const forward = () => { if (!fwd.length) return T('play: end of the tape', 'play: fine del nastro'); back.push(scrollY); say('▶ play'); slide(fwd.pop()); rewB.hidden = false; shut(); cmd.blur() };
  rewB.onclick = rewind;
  document.addEventListener('click', ev => { const a = ev.target.closest('a[href^="#"]'); if (!a) return; const e = document.getElementById(a.getAttribute('href').slice(1)); if (e) { ev.preventDefault(); jump(e); history.replaceState(history.state, '', a.getAttribute('href')) } });
  $$('[data-scroll-target]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.scrollTarget; back.push(scrollY); fwd.length = 0; rewB.hidden = false; slide(id === 'top' ? 0 : document.documentElement.scrollHeight) }));
  open.onclick = () => { const on = !nav.classList.contains('su2'); shut(); nav.classList.toggle('su2', on); open.setAttribute('aria-expanded', on); if (on) $('[aria-current]', nav)?.scrollIntoView({ block: 'center' }) };
  const links = new Map($$('a', nav).map(a => [a.getAttribute('href').slice(1), a])), pencil = $('.matita');
  const mark = id => { $('[aria-current]', nav)?.removeAttribute('aria-current'); const a = links.get(id); if (!a) return; a.setAttribute('aria-current', 'true'); const r = document.createRange(); r.selectNodeContents(a); const b = r.getClientRects(), n = nav.getBoundingClientRect(), l = b[b.length - 1]; if (!l || innerWidth < 1001) return; pencil.style.transform = `translate(${l.right - n.left + 6}px,${l.top - n.top + nav.scrollTop + l.height / 2 - 22}px)`; const at = a.offsetTop; if (at < nav.scrollTop + 30 || at > nav.scrollTop + nav.clientHeight - 60) nav.scrollTop = at - nav.clientHeight / 2 };
  let now; const see = () => { let c = secs[0]; for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * .35) c = s; if (c.id !== now) { now = c.id; mark(now) } }; let tick; addEventListener('scroll', () => { tick ||= requestAnimationFrame(() => { tick = 0; see() }) }, { passive: true }); addEventListener('resize', () => { now = ''; see() }); document.fonts?.ready.then(() => { now = ''; see() }); see();

  // ---- the line that blinks
  const riga = $('#riga'); let hits = [], at = 0, past = [], pi = 0;
  const show = n => { out.replaceChildren(...n); out.hidden = false; out.scrollTop = 0; nav.classList.remove('su2') }, text = t => show(t.split('\n').map(l => { const p = document.createElement('pre'), c = l.split('\t'); if (c.length < 2) p.textContent = l; else { p.className = 'due'; p.append(...c.map(x => Object.assign(document.createElement('span'), { textContent: x }))) } return p }));
  const list = f => { hits = f; at = 0; if (!f.length) return text(T('nothing here with that word', 'qui non c’è niente con questa parola')); show(f.map((h, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'hit ' + h.s.classList[0] + (i ? '' : ' on'); const k = document.createElement('i'), s = document.createElement('small'); s.textContent = h.h2 + (h.h3 && h.n < 2 ? ' · ' + h.h3 : ''); b.append(k); if (h.n === 3) b.append(h.h2); else { b.append(s); const c = h.e.cloneNode(true); c.classList.remove('qui'); c.removeAttribute('id'); $$('[id],input', c).forEach(x => x.tagName === 'INPUT' ? x.remove() : x.removeAttribute('id')); const d = document.createElement('div'); d.className = h.n === 1 && h.e.classList.contains('formula') ? h.e.className.replace('qui', '') : ''; d.style.fontSize = h.e.style.fontSize; d.append(...c.childNodes); b.append(d) } b.onclick = () => jump(h.e, h.n === 1 ? 'center' : 'start'); return b })); $$('.formula', out).forEach(shrink) };
  const place = q => { const w = plain(q).replace(/^v7(\.1)?\s*/, ''); return secs.find(s => s.id === w) || $$('a', nav).filter(a => w.split(/[\s-]+/).every(x => plain(a.textContent).includes(x))).map(a => document.getElementById(a.getAttribute('href').slice(1)))[0] };
  const NAMES = { go: 'vai', find: 'cerca', convert: 'converti', check: 'controlli', patterns: 'pattern', atlas: 'atlante', constants: 'costanti', index: 'indice', top: 'su', end: 'fine', hub: 'hub', sheet1: 'formulario1' };
  const run = {
    help: () => T('words\tsearch the sheet: debye, landé, k_B, λ\ngo fononi\tgo to a place\nconvert 500 nm\tthe slide rule does it; also convert 2 eV K\nrew, play\tback to where you were, and on again\nconstants, patterns, check, atlas, index, top, end, sheet1, hub', 'parole\tcerca nel formulario: debye, landé, k_B, λ\nvai fononi\tva in un punto\nconverti 500 nm\tlo fa il regolo; anche converti 2 eV K\nrew, play\ttorna dove eri, e di nuovo avanti\ncostanti, pattern, controlli, atlante, indice, su, fine, formulario1, hub'),
    go: (...a) => { const e = a.length && place(a.join(' ')); if (!e) return T('go where? ', 'dove? ') + secs.map(s => s.id).join('  '); jump(e) }, find: (...a) => { list(find(a.join(' '))) },
    convert: (...a) => { if (!rule.ask(...a)) return T('units: ', 'unità: ') + rule.units(); jump($('#regolo')) },
    rew: rewind, play: forward, pause: () => { scrollTo(0, scrollY); say('❚❚ pause'); shut() }, constants: () => jump($('#costanti')), patterns: () => jump($('#pattern')), check: () => jump($('#check')), atlas: () => { jump($('#v7-atlante')); $('#v7-atlas-details').open = true },
    index: () => { if (innerWidth < 1001) { cmd.blur(); open.click() } else return $$('a', nav).map(a => a.textContent).join('\n') }, top: () => jump(document.body), end: () => jump($('#bottom')), hub: () => { location.href = '../index.html#formulari' }, sheet1: () => { location.href = 'Formulario1_V7.1.html' }, wikimap: () => { location.href = 'Struttura_WikiMap.html' }, clear: () => { shut() }
  }, all = { '?': 'help', pulisci: 'clear', exit: 'hub', fdsdm: 'hub', wiki: 'wikimap', sheet2: 'top', formulario2: 'top', ff: 'play', conv: 'convert', aiuto: 'help' }; for (const k in run) all[k] = k; for (const k in NAMES) all[NAMES[k]] ||= k;
  const does = v => { const w = v.trim().toLowerCase().replace(/^(sheet|formulario)\s+(?=[12]$)/, '$1').split(/\s+/), c = w[0]; return Object.hasOwn(all, c) && (w.length === 1 || /^(go|find|convert|clear)$/.test(all[c])) ? all[c] : null };
  cmd.addEventListener('focus', () => cmd.select());
  let wait; cmd.addEventListener('input', () => { clearTimeout(wait); const v = cmd.value; if (!v.trim() || does(v)) return shut(); wait = setTimeout(() => { const f = find(v); f.length || !amount(v) ? list(f) : shut() }, 90) }); const amount = v => /^\s*-?[\d.,]/.test(v);
  riga.addEventListener('submit', async ev => { ev.preventDefault(); clearTimeout(wait); const v = cmd.value.trim(); if (!v) return shut(); past.push(v); pi = past.length; const k = does(v); if (k) { cmd.value = ''; const r = run[k](...v.split(/\s+/).slice(1)); if (typeof r === 'string') text(r); return } if (out.hidden || !hits.length || !$('.hit', out)) { const f = find(v); if (!f.length && amount(v) && rule.ask(...v.split(/\s+/))) { cmd.value = ''; return jump($('#regolo')) } list(f) } else { const h = hits[at]; jump(h.e, h.n === 1 ? 'center' : 'start') } });
  cmd.addEventListener('keydown', ev => { if (ev.key === 'Escape') { cmd.value = ''; shut(); cmd.blur() } if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return; ev.preventDefault(); const d = ev.key === 'ArrowDown' ? 1 : -1, b = $$('.hit', out); if (b.length && !out.hidden) { b[at]?.classList.remove('on'); at = Math.max(0, Math.min(b.length - 1, at + d)); b[at].classList.add('on'); b[at].scrollIntoView({ block: 'nearest' }) } else { pi = Math.max(0, Math.min(past.length, pi + d)); cmd.value = past[pi] || '' } });
  addEventListener('keydown', ev => { if (ev.key === 'Escape') return shut(); if (ev.key.length !== 1 || ev.key === ' ' || ev.ctrlKey || ev.metaKey || ev.altKey || ev.defaultPrevented || $('.figure-modal.open') || document.activeElement.matches('input,textarea,select,.cursore')) return; cmd.focus() });
  document.addEventListener('pointerdown', ev => { if (!ev.target.closest('.riga,nav')) shut() });
  const vv = window.visualViewport, lift = () => { const up = Math.max(0, innerHeight - vv.height - vv.offsetTop); document.documentElement.style.setProperty('--up', (up > 90 ? up : 0) + 'px'); document.documentElement.style.setProperty('--vh', vv.height + 'px') }; if (vv) ['resize', 'scroll'].forEach(e => vv.addEventListener(e, lift));

  // ---- two columns, as before
  const tog = $('#layoutToggle2'), lay = m => { main.classList.toggle('multi', m === 'multi'); tog.textContent = m === 'multi' ? T('One column', 'Vista singola colonna') : T('Two columns', 'Vista due colonne'); mem.set('formulario2-layout', m); if (tex.size) fold() }; lay(mem.get('formulario2-layout') === 'multi' ? 'multi' : 'single'); tog.onclick = () => lay(main.classList.contains('multi') ? 'single' : 'multi');

  // ---- the slide rule. Factors: the lines of "Conversioni che evitano passaggi SI inutili"; / = the unknown is under the line
  const X1 = 222, LOG = 2000, W = 2430, CUR = 378, HAIR = .4955 * CUR, C = [['nm', 'eV', 1239.842, '/', 'E = hc/λ'], ['eV', 'K', 11604.5], ['eV', 'J', 1.602176634e-19], ['eV', 'kJ/mol', 96.485], ['K', 'meV', .0861733], ['THz', 'meV', 4.135668], ['THz', 'cm⁻¹', 33.3564], ['cm⁻¹', 'meV', .123984], ['cm⁻¹', 'GHz', 29.9792], ['10¹² s⁻¹ (ω)', 'meV', .658212], ['T', 'µeV (µB·B)', 57.88382], ['Å', 'm', 1e-10], ['u', 'kg', 1.660539e-27], ['D', 'C m', 3.33564e-30], ['eÅ', 'D', 4.8032], ['eV/Å', 'N', 1.60218e-9], ['eV/Å²', 'N/m', 16.0218], ['g/cm³', 'kg/m³', 1e3]];
  const kinds = []; for (const [a, b, k, d] of C) { kinds.push({ a, b, k, d: d === '/' }); if (d === '/') kinds.push({ a: b, b: a, k, d: true }); else kinds.push({ a: b, b: a, k, d: true, inv: true }) } kinds.push({ free: true, k: 2 });
  // back from b to a is a division a = x / k: on the rule k on C stands over x on D
  const sel = $('#k'), A = $('#a'), Fk = $('#f'), res = $('#res'), read = $('#lettura'), tongue = $('#lingua'), pan = $('#pan'), box = $('#stecca'), cur = $('#cursore');
  kinds.forEach((k, i) => sel.add(new Option(k.free ? T('× a number', '× un numero') : `${k.a} in ${k.b}`, i)));
  const st = { v: 500, i: 0, f: 2 }, tape = []; let pos = -1, t0 = 0, c0 = 0, p0 = 0, anim = 0, auto = 0, alone = false;
  const num = s => { const x = parseFloat(String(s).replace(/\s/g, '').replace(',', '.').replace(/[×x]\s*10\^?/, 'e')); return Number.isFinite(x) ? x : null }, sig = (x, n = 6) => { if (!x) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); if (e < -4 || e > 5) { const [m, p] = x.toExponential(n - 1).split('e'); return `${+m === 1 ? '' : +m + '·'}10${[...String(+p)].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] || '⁻').join('')}` } return String(+x.toPrecision(n)) };
  const mant = x => { const l = Math.log10(Math.abs(x)); return l - Math.floor(l + 1e-12) };
  // where the parts stand, in units of the printed scale (0 = its 1, 1 = its last 1): t = the 1 of C on D, h = the hairline on D
  function stand(s = st) { const k = kinds[s.i], v = s.v; let r, t, h, num1, den; if (k.free) { r = v * s.f; t = mant(s.f); h = t + mant(v); if (h > 1 + 1e-9) { t -= 1; h -= 1 } } else if (!k.d) { r = v * k.k; t = mant(k.k); h = t + mant(v); if (h > 1 + 1e-9) { t -= 1; h -= 1 } } else { num1 = k.inv ? v : k.k; den = k.inv ? k.k : v; r = num1 / den; t = mant(num1) - mant(den); h = t < -1e-9 ? t + 1 : Math.max(0, t) } return { r, t, h, num1, den, k, end: t < -1e-9 } }
  const paint = () => { const u = pan.offsetWidth / W; tongue.style.transform = `translateX(${t0 * LOG * u}px)`; cur.style.transform = `translateX(${(X1 + c0 * LOG - HAIR) * u}px)`; pan.style.transform = `translateX(${p0}px)` };
  const look = () => { const w = box.clientWidth, full = pan.offsetWidth; return full <= w + 1 ? 0 : Math.min(0, Math.max(w - full, w / 2 - (X1 + c0 * LOG) * full / W)) };
  function move(t, h, quick, hold) { cancelAnimationFrame(anim); const a = t0, b = c0, s = performance.now(), d = quick || still ? 1 : 520, P = p0; (function go(n) { const z = Math.min(1, (n - s) / d), e = 1 - (1 - z) ** 3; t0 = a + (t - a) * e; c0 = b + (h - b) * e; if (!hold) { const g = (() => { const c = c0; c0 = h; const y = look(); c0 = c; return y })(); p0 = P + (g - P) * e } paint(); if (z < 1) anim = requestAnimationFrame(go) })(quick || still ? s + 1 : s) }
  const reel = (el, x, n) => { el.replaceChildren(...String(x).padStart(n, '0').slice(-n).split('').map(c => Object.assign(document.createElement('span'), { textContent: c }))) }, digits = (x, n) => x ? Math.round(10 ** (mant(x) + n - 1)) : 0; let turn = 0;
  const crank = way => { const v = $('#vev'); if (still || document.hidden) return; const s = performance.now(), id = ++turn; (function go(n) { const z = Math.min(1, (n - s) / 620); v.style.transform = `scaleY(${Math.cos(way * z * 2 * Math.PI).toFixed(3)})`; if (z < 1 && id === turn) requestAnimationFrame(go); else v.style.transform = '' })(s) };
  function update({ from, quick, hold, silent } = {}) { const p = stand(), k = p.k, ok = st.v && p.r && Number.isFinite(p.r); if (from !== A) A.value = String(+(+st.v).toPrecision(6)); if (from !== Fk) Fk.value = String(+(+st.f).toPrecision(5)); sel.value = st.i; $('#libero').hidden = !k.free; res.value = ok ? `= ${sig(p.r)} ${k.free ? '' : k.b}` : '='; if (!ok) { read.textContent = T('The rule needs a number that is not zero.', 'Al regolo serve un numero diverso da zero.'); return }
    move(p.t, p.h, quick, hold); const m = (10 ** p.h).toFixed(p.h > .3 ? 2 : 3), f = x => sig(10 ** mant(x), 4), c = k.free ? st.f : k.k, one = u => (/^\d/.test(u) ? '' : '1 ') + u, [x, y, z] = p.num1 ? [f(p.den), f(p.num1), 1] : [1, f(c), f(st.v)];
    // first the sum, the one in the windows of the machine; then where it stands: on the scales C and D, the two lowest
    read.textContent = (k.free ? '' : k.inv ? `${one(k.b)} = ${sig(c)} ${k.a}: ` : k.d ? (k.a === 'nm' ? 'E = hc/λ = ' : 'λ = hc/E = ') : `${one(k.a)} = ${sig(c)} ${k.b}: `) + (p.num1 ? `${sig(p.num1)}/${sig(p.den).replace(/^.*·.*$/, '($&)')}` : `${sig(st.v)} × ${sig(c)}`) + T(`. Lowest scales: ${x} over ${y}; at the line, ${z} over ${m}.`, `. Scale in basso: ${x} sopra ${y}; sulla linea, ${z} sopra ${m}.`);
    cur.setAttribute('aria-valuenow', (10 ** p.h).toFixed(3)); cur.setAttribute('aria-valuetext', `${sig(st.v)} ${k.free ? '×' : k.a} ${res.value}`);
    // the registers as on the machine: setting, counter, product; a division leaves the quotient in the counter
    if (p.num1) { reel($('.r1'), digits(p.num1, 6), 11); reel($('.r3'), digits(p.den, 6), 10); reel($('.r2'), digits(p.r, 6), 7) } else { reel($('.r1'), digits(p.r, 6), 11); reel($('.r3'), digits(st.v, 6), 10); reel($('.r2'), digits(k.free ? st.f : k.k, 6), 7) }
    if (!silent) { clearTimeout(update.t); update.t = setTimeout(keep, 700) } }
  // ---- the tape of the calculations
  const bR = $('#rew'), bP = $('#pausa'), bF = $('#play'), giri = $('#giri');
  const counter = () => { bR.disabled = pos < 1; bF.disabled = pos >= tape.length - 1; bP.disabled = !auto; giri.textContent = tape.length ? T(`result ${pos + 1} of ${tape.length}`, `conto ${pos + 1} di ${tape.length}`) : '' };
  function keep() { if (!st.v) return; const l = tape[pos]; if (l && l.v === st.v && l.i === st.i && l.f === st.f) return; tape.length = pos + 1; tape.push({ ...st }); if (tape.length > 60) tape.shift(); pos = tape.length - 1; crank(1); counter() }
  const halt = () => { clearTimeout(auto); auto = 0; if (alone) { alone = false; read.setAttribute('aria-live', 'polite') } counter() }, step = d => { clearTimeout(update.t); if (pos + d < 0 || pos + d >= tape.length) return halt(); pos += d; Object.assign(st, tape[pos]); update({ silent: true }); crank(d); auto = (d < 0 ? pos > 0 : pos < tape.length - 1) ? setTimeout(() => step(d), 1100) : 0; counter() };
  bR.onclick = () => { clearTimeout(update.t); keep(); halt(); step(-1) }; bF.onclick = () => { halt(); step(1) }; bP.onclick = halt;
  A.addEventListener('input', () => { halt(); const x = num(A.value); st.v = x ?? 0; update({ from: A }) }); Fk.addEventListener('input', () => { halt(); const x = num(Fk.value); if (x) { st.f = x; update({ from: Fk }) } }); sel.addEventListener('change', () => { halt(); st.i = +sel.value; update() });
  $('#conv').addEventListener('submit', ev => { ev.preventDefault(); document.activeElement.blur() }); A.addEventListener('focus', () => A.select());
  $('#giro').onclick = () => { halt(); const p = stand(), k = p.k; if (k.free) { st.v = p.r; st.f = 1 / st.f } else { st.i = kinds.findIndex(x => x.a === k.b && x.b === k.a); st.v = p.r } st.v = +st.v.toPrecision(12); update() };
  // by hand: the hairline changes the number, the tongue changes the factor
  let drag = null; box.addEventListener('pointerdown', ev => { if (ev.button) return; halt(); const r = tongue.parentElement.getBoundingClientRect(), c = cur.getBoundingClientRect(), onCur = ev.clientX > c.left - 8 && ev.clientX < c.right + 8, onT = !onCur && ev.clientY > r.top && ev.clientY < r.bottom; cancelAnimationFrame(anim); const p = stand(); drag = { x: ev.clientX, y: ev.clientY, t: p.t, h: p.h, onT, id: ev.pointerId, k: p.k, v: st.v, f: p.k.free ? st.f : p.k.k }; t0 = p.t; c0 = p.h });
  box.addEventListener('pointermove', ev => { if (!drag || ev.pointerId !== drag.id) return; if (!drag.on) { if (Math.abs(ev.clientX - drag.x) < 4) return; drag.on = true; box.setPointerCapture(drag.id) } slideBy((ev.clientX - drag.x) / (pan.offsetWidth / W * LOG)) });
  function slideBy(d) { const k = drag.k, r3 = x => +x.toPrecision(3); if (k.d) { const h = Math.max(0, Math.min(.99999, drag.h + d)), p = { ...stand({ ...st, v: drag.v }) }, e = Math.floor(Math.log10(Math.abs(p.r)) + 1e-9), R = 10 ** (h + e); st.v = r3(k.inv ? R * k.k : k.k / R); return update({ quick: true, hold: true }) }
    if (drag.onT) { const t = Math.max(-.999, Math.min(.999, drag.t + d)), e = Math.floor(Math.log10(Math.abs(drag.f)) + 1e-9); if (!k.free) { st.i = kinds.length - 1 } st.f = r3(10 ** ((t < 0 ? t + 1 : t) + e)); return update({ quick: true, hold: true }) }
    const m = Math.max(0, Math.min(.99999, drag.h - drag.t + d)), e = Math.floor(Math.log10(Math.abs(drag.v)) + 1e-9); st.v = Math.sign(drag.v) * r3(10 ** (m + e)); update({ quick: true, hold: true }) }
  const drop = () => { if (!drag) return; const on = drag.on; drag = null; if (on) update(); }; box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  cur.addEventListener('keydown', ev => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key]; if (!d) return; ev.preventDefault(); halt(); const p = stand(); drag = { t: p.t, h: p.h, k: p.k, v: st.v, f: st.f }; slideBy(d * (ev.shiftKey ? .05 : .005)); drag = null; update({ quick: true }) });
  new ResizeObserver(() => { if (!drag) { p0 = look(); paint() } }).observe(box);
  const short = s => s.replace(/10¹² s⁻¹( \(ω\))?/g, 'ω').replace(/ \(µB·B\)/g, ''), bare = s => plain(short(s)).replace(/[µμ]/g, 'u').replace(/ω/g, 'omega').replace('⁻¹', '-1').replace(/[²]/g, '2').replace(/[³]/g, '3').replace(/å/g, 'a');
  const rule = { st, stand, kinds, units: () => [...new Set(kinds.filter(k => !k.free).map(k => k.a))].join('  '), ask(...a) { let [v, ...r] = short(a.join(' ')).split(' '), j = -1; const m = v.match(/^([-\d.,e]+?)([a-zµμÅω].*)?$/i); if (m?.[2]) { v = m[1]; r.unshift(m[2]) } const x = num(v), f = (b, u, w) => k => !k.free && (b ? short(k.a) === u : bare(k.a) === bare(u)) && (!w || (b ? short(k.b) === w : bare(k.b) === bare(w)));
      for (const n of [2, 1]) { const u = r.slice(0, n).join(' '), o = r.slice(n); if (/^(in|to|a|=)$/i.test(o[0])) o.shift(); for (const w of [o.join(' '), o[0]]) for (const b of [true, false]) if (j < 0 && u) j = kinds.findIndex(f(b, u, w)) } // "C m" is one unit in two words
      if (x == null || j < 0) return false; halt(); st.v = x; st.i = j; update(); return true } };
  window.Regolo = rule; tape.push({ ...st }); pos = 0; counter();
  // once, by itself: the glass slides from 1200 nm to 500 and the number follows; any gesture stops it
  { const k = kinds[0].k, end = st.v, h0 = Math.log10(k / 1200), h1 = stand().h, at = z => { st.v = z < 1 ? +(k / 10 ** (h0 + (h1 - h0) * z)).toPrecision(3) : end; update({ quick: true, silent: true }) }; alone = !still && !held && location.hash.length < 2; at(alone ? 0 : 1);
    if (alone) { read.setAttribute('aria-live', 'off'); Promise.all($$('img', box).map(i => i.decode().catch(() => 0))).then(() => setTimeout(() => { const s = performance.now(); (function go(n) { if (!alone) return; const z = Math.min(1, Math.max(0, n - s) / 1500); at(z * z * (3 - 2 * z)); if (z < 1) requestAnimationFrame(go); else halt() })(s) }, 700)) } }
  // a tap on the machine: the crank turns, and the hand goes to the number
  $('.facit').onclick = () => { crank(1); A.focus() };

  // ---- the plate: z³ + nz² + pz + q = 0. A point of the plate at z on the curve n: share 1/(1+z) of the way from p to q, height -(z³+nz²)/(1+z)
  { const G = { px: .1361, qx: .8601, top: .0502, bot: .9316 }, svg = $('.lastra svg'), N = $('#abacoN'), S = { p: -5, q: 2 }, VW = 1300, VH = 2100, y = v => (G.top + (10 - v) / 20 * (G.bot - G.top)) * VH, x = z => (G.px + (G.qx - G.px) / (1 + z)) * VW; svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`); window.Abaco = { G, S };
    const h = { p: $('.presa.p'), q: $('.presa.q') }, go = () => { const n = +N.value, fz = z => ((z + n) * z + S.p) * z + S.q; let d = ''; for (let i = 0; i <= 400; i++) { const z = 10 ** (-2.3 + 3.35 * i / 400), v = -(z ** 3 + n * z * z) / (1 + z); if (v < 10 && v > -10) d += (d && !d.endsWith(' ') ? 'L' : 'M') + x(z).toFixed(1) + ',' + y(v).toFixed(1); else if (d && !d.endsWith(' ')) d += ' ' } $('.cur', svg).setAttribute('d', d.trim()); const l = $('.filo', svg); l.setAttribute('x1', G.px * VW); l.setAttribute('x2', G.qx * VW); l.setAttribute('y1', y(S.p)); l.setAttribute('y2', y(S.q));
      const zs = []; let a = 1e-6; for (let i = 1; i <= 4000; i++) { const b = i * .004; if (fz(a) === 0 || fz(a) * fz(b) < 0) { let u = a, w = b; for (let j = 0; j < 50; j++) { const m = (u + w) / 2; fz(u) * fz(m) <= 0 ? w = m : u = m } zs.push(u) } a = b } window.Abaco.z = zs;
      $('g', svg).innerHTML = zs.map(z => { const v = -(z ** 3 + n * z * z) / (1 + z); return Math.abs(v) <= 10 ? `<circle cx="${x(z)}" cy="${y(v)}" r="13"/>` : '' }).join(''); const s = v => (v < 0 ? '− ' : '+ ') + +Math.abs(v).toFixed(1); $('#abacoEq').textContent = `z³ ${n ? s(n) + 'z² ' : ''}${S.p ? s(S.p) + 'z ' : ''}${S.q ? s(S.q) + ' ' : ''}= 0`; $('#abacoZ').textContent = zs.length ? 'z = ' + zs.map(z => z.toFixed(2)).join(T(' and ', ' e ')) : T('no positive root', 'nessuna radice positiva');
      for (const k of ['p', 'q']) { h[k].style.left = G[k + 'x'] * 100 + '%'; h[k].style.top = y(S[k]) / VH * 100 + '%'; h[k].setAttribute('aria-valuenow', S[k]) } };
    for (const k of ['p', 'q']) { const e = h[k], set = v => { S[k] = Math.round(Math.max(-10, Math.min(10, v)) * 10) / 10; go() }; e.addEventListener('pointerdown', ev => { e.setPointerCapture(ev.pointerId); e.d = true }); e.addEventListener('pointermove', ev => { if (!e.d) return; const r = svg.getBoundingClientRect(); set(10 - ((ev.clientY - r.top) / r.height - G.top) / (G.bot - G.top) * 20) }); ['pointerup', 'pointercancel'].forEach(t => e.addEventListener(t, () => { e.d = false })); e.addEventListener('keydown', ev => { const d = { ArrowUp: .1, ArrowRight: .1, ArrowDown: -.1, ArrowLeft: -.1, PageUp: 1, PageDown: -1 }[ev.key]; if (d) { ev.preventDefault(); set(S[k] + d) } }) } N.addEventListener('input', go); go() }

  // ---- checklist: a stamp for each control, remembered here
  { const KEY = 'formulario2-check', hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36) }, li = $$('#check li'), stamp = $('.timbro'); let done; try { done = JSON.parse(mem.get(KEY)) || [] } catch { done = [] } const items = [];
    const save = () => { mem.set(KEY, JSON.stringify(done)); $('#visti').textContent = `${items.filter(i => i.checked).length} / ${items.length}`; $('#togli').disabled = !done.length; $('#togli').style.opacity = done.length ? 1 : .45 };
    li.forEach((l, i) => { const id = hash(l.textContent), d = document.createElement('div'), c = document.createElement('input'), lab = 'c' + id; c.type = 'checkbox'; c.id = 'visto-' + id; c.dataset.id = id; c.style.setProperty('--g', (-14 + (i * 7) % 19) + 'deg'); d.id = lab; d.append(...l.childNodes); c.setAttribute('aria-labelledby', lab); c.checked = done.includes(id); l.append(c, d); items.push(c); d.addEventListener('click', () => { if (!getSelection().toString()) c.click() });
      c.addEventListener('change', () => { done = done.filter(x => x !== id); if (c.checked) { done.push(id); press(c) } save() }) });
    done = done.filter(x => items.some(i => i.dataset.id === x)); save();
    function press(c) { if (still || !stamp.animate) return; const s = stamp.getBoundingClientRect(), r = c.getBoundingClientRect(), x = r.left + r.width / 2 - s.left - s.width / 2, y = r.top + r.height / 2 - s.bottom + 4; c.style.opacity = 0; stamp.animate([{ transform: 'none' }, { transform: `translate(${x}px,${y - 46}px)`, offset: .45, easing: 'ease-in' }, { transform: `translate(${x}px,${y}px)`, offset: .6 }, { transform: `translate(${x}px,${y - 30}px)`, offset: .72 }, { transform: 'none' }], { duration: 640, easing: 'ease-out' }); setTimeout(() => { c.style.opacity = '' }, 380) }
    $('#togli').onclick = () => { const id = done.pop(), c = items.find(i => i.dataset.id === id); if (c) { c.checked = false; c.closest('li').scrollIntoView({ block: 'nearest' }) } save() } }
})();
