// Every word of the place, in English and Italian. The language is the one of the whole site: 'cp-language-v1', English if missing.
// Where there are two versions the first is for a mouse, the second for fingers.
const KEY = 'cp-language-v1', fingers = matchMedia('(pointer: coarse)').matches, el = id => document.getElementById(id), body = document.body.classList;

const TEXT = {
  en: {
    title: 'DEMOL - Lorenz-96 inside a clock', place: 'The inside of a tall clock, at night', language: 'Language', words: 'What one can do here',
    map: 'map', tour: 'tour', sound: 'sound', pause: 'pause', fly: 'fly', back: 'back', level: 'How much is loaded', light: 'light', full: 'full', reload: 'Reload the page',
    moment: 'One moment.', slow: 'It is taking long.', enter: ['Click, and time begins.', 'Touch, and time begins.'], again: ['Click to go on.', 'Touch to go on.'],
    blue: 'Blue is the truth. The others try to follow it.', walk: ['W A S D or the arrows to walk, the mouse to look.', 'The left thumb walks, the right one looks.'], bob: 'Take the weight and raise it: the clock goes faster.',
    still: ['Time stands still. P lets it run.', 'Time stands still. Touch pause to let it run.'],
    toFull: kb => kb ? `Full: ${kb} KB more to load.` : 'Full: everything is already here.', toLight: kb => `Light: ${kb} KB less, next time.`,
    beat: 'With every beat five days go by.', forty: 'Forty numbers in a ring, one for each tooth.', loses: time => `This network loses the truth after ${time}.`, holds: time => `This one follows it for ${time}.`,
    hands: 'Each hand stops when its network loses the truth.', ground: time => `Here time is the ground, and a step is ${time}.`, free: 'Only the butterfly does not keep time.',
    neighbours: 'Two neighbours start together. Where the wire is red, they part.',
    starts: 'two starts, a millionth apart', far: 'how far apart', each: 'in 5 days', away: 'runs away', daysOf: 'days', power: 'power spectrum', waves: 'days for one wave', noPower: 'MLP next has none: it runs away',
    order: 'leaderboard', butterfly: 'butterfly', starts2: 'two starts', first: 'In order of error, until they lose the truth. Then they keep their place.', both: 'Two starts a millionth apart: the same for a month, then two different stories.',
    closer: 'closer', apart: 'apart', mean: 'average', here: 'here', error: 'error now', lostOn: d => `lost, day ${d}`,
    truth: 'truth', network: { mlp_next: 'explodes', cnn_tendency: 'holds' }, day: n => `day ${n}`, hours: n => `${n} hours`, days: n => `${n} days`,
    flat: 'This browser cannot draw in three dimensions. This is the plan of the place.', library: 'The 3D library did not arrive. Check the connection.', numbers: 'The numbers did not arrive. Check the connection.', lost: 'Something did not arrive. Check the connection.', broken: 'The place did not open.', deaf: 'The sound did not arrive.', side: 'The other side did not arrive. Check the connection.',
    card: 'The graphics card has let go. Waiting for it.', gone: 'The graphics card has not come back.',
    about: n => `DEMOL is the inside of a tall clock at night: oak walls that go up into the dark, a slate floor, one lamp. A pendulum of ${n.length} metres beats once every ${n.seconds} seconds, and with every beat five days go by in Lorenz-96, a small model of the weather: forty numbers on a ring. Each number is an upright tooth on a brass wheel: the higher the number, the taller the tooth. On the first wheel is the truth, the equations, in blue. On the other two a neural network tries to follow it: the orange one leaves the truth after ${n.mlp_next} days and then explodes, the violet one leaves it after ${n.cnn_tendency} days and stays within bounds.${n.cnn_next ? ` Two more networks, which have no wheel, leave it after ${n.mlp_tendency} and ${n.cnn_next} days.` : ''} The ${n.end} days of the truth are also a landscape one can walk on, ${n.plates} plates in a row, one for each instant. High above hangs the butterfly of Lorenz-63: one closed wire, thirteen turns round each wing, and a small light that runs along it, the only thing that does not keep time.${n.ring ? ' A brass ring stands on the slate: through it one walks into a white room full of daylight, behind the dial of the clock. There every run has a hand of coloured glass. They start together, and each one stops when its network leaves the truth; only the blue one goes all the way round. In the same room the four networks stand in order of their error at this instant; before a round glass hangs another butterfly of Lorenz-63, whose wire is redder where neighbours part faster, and on it two paths start one unit apart, run together and open like a fan, with an arrow between them that measures their distance: on average it grows as e to the 0.906 t. Two sheets on the walls show two starts a millionth apart, for the truth and for each network, and the power of every wave.' : ''}`,
  },
  it: {
    title: 'DEMOL - Lorenz-96 dentro un orologio', place: 'L\'interno di un grande orologio, di notte', language: 'Lingua', words: 'Che cosa si può fare qui',
    map: 'mappa', tour: 'visita', sound: 'suono', pause: 'pausa', fly: 'volo', back: 'indietro', level: 'Quanto si carica', light: 'leggera', full: 'piena', reload: 'Ricarica la pagina',
    moment: 'Un momento.', slow: 'Ci sta mettendo molto.', enter: ['Un clic, e il tempo comincia.', 'Un tocco, e il tempo comincia.'], again: ['Un clic per continuare.', 'Un tocco per continuare.'],
    blue: 'Il blu è la verità. Gli altri cercano di seguirla.', walk: ['W A S D o le frecce per camminare, il mouse per guardare.', 'Il pollice sinistro cammina, il destro guarda.'], bob: 'Prendi il peso e alzalo: l\'orologio va più svelto.',
    still: ['Il tempo è fermo. P lo fa ripartire.', 'Il tempo è fermo. Tocca pausa per farlo ripartire.'],
    toFull: kb => kb ? `Piena: altri ${kb} KB da caricare.` : 'Piena: è già tutto qui.', toLight: kb => `Leggera: ${kb} KB in meno, la prossima volta.`,
    beat: 'A ogni battito passano cinque giorni.', forty: 'Quaranta numeri in cerchio, uno per ogni dente.', loses: time => `Questa rete perde la verità dopo ${time}.`, holds: time => `Questa la segue per ${time}.`,
    hands: 'Ogni lancetta si ferma quando la sua rete perde la verità.', ground: time => `Qui il tempo è il terreno, e un passo sono ${time}.`, free: 'Solo la farfalla non va a tempo.',
    neighbours: 'Due vicini partono insieme. Dove il filo è rosso, si lasciano.',
    starts: 'due partenze a un milionesimo', far: 'quanto distano', each: 'in 5 giorni', away: 'scappa', daysOf: 'giorni', power: 'spettro di potenza', waves: 'giorni per un\'onda', noPower: 'MLP next non ce l\'ha: scappa',
    order: 'classifica', butterfly: 'farfalla', starts2: 'due partenze', first: 'In ordine di errore, finché non perdono la verità. Poi tengono il posto.', both: 'Due partenze a un milionesimo: uguali per un mese, poi due storie diverse.',
    closer: 'vicini', apart: 'lontani', mean: 'in media', here: 'qui', error: 'errore adesso', lostOn: d => `persa, giorno ${d}`,
    truth: 'verità', network: { mlp_next: 'esplode', cnn_tendency: 'regge' }, day: n => `giorno ${n}`, hours: n => `${n} ore`, days: n => `${n} giorni`,
    flat: 'Questo browser non sa disegnare in tre dimensioni. Questa è la pianta del posto.', library: 'La libreria 3D non è arrivata. Controlla la connessione.', numbers: 'I numeri non sono arrivati. Controlla la connessione.', lost: 'Qualcosa non è arrivato. Controlla la connessione.', broken: 'Il posto non si è aperto.', deaf: 'Il suono non è arrivato.', side: 'L\'altro lato non è arrivato. Controlla la connessione.',
    card: 'La scheda grafica ha mollato. Aspetto che torni.', gone: 'La scheda grafica non è tornata.',
    about: n => `DEMOL è l'interno di un grande orologio, di notte: pareti di rovere che salgono nel buio, un pavimento di ardesia, una lampada sola. Un pendolo di ${n.length} metri batte ogni ${n.seconds} secondi, e a ogni battito passano cinque giorni in Lorenz-96, un piccolo modello del tempo atmosferico: quaranta numeri su un anello. Ogni numero è un dente in piedi su una ruota d'ottone: più il numero è alto, più è alto il dente. Sulla prima ruota c'è la verità, cioè le equazioni, in blu. Sulle altre due una rete neurale cerca di seguirla: quella arancione lascia la verità dopo ${n.mlp_next} giorni e poi esplode, quella viola la lascia dopo ${n.cnn_tendency} giorni e resta nei limiti.${n.cnn_next ? ` Altre due reti, che non hanno una ruota, la lasciano dopo ${n.mlp_tendency} e ${n.cnn_next} giorni.` : ''} I ${n.end} giorni della verità sono anche un paesaggio su cui si cammina, ${n.plates} lamine in fila, una per istante. In alto è appesa la farfalla di Lorenz-63: un filo solo, chiuso, tredici giri attorno a ogni ala, e una piccola luce che ci corre sopra, l'unica cosa che non va a tempo.${n.ring ? ' Sull\'ardesia sta in piedi un anello di ottone: da lì si passa in una stanza bianca piena di giorno, dietro il quadrante dell\'orologio. Lì ogni corsa ha una lancetta di vetro colorato. Partono insieme, e ognuna si ferma quando la sua rete lascia la verità; solo quella blu fa tutto il giro. Nella stessa stanza le quattro reti stanno in ordine di errore in questo istante; davanti a un vetro tondo è appesa un\'altra farfalla di Lorenz-63, col filo più rosso dove i vicini si lasciano più in fretta, e sopra due strade partono a una unità di distanza, corrono insieme e si aprono a ventaglio, con una freccia in mezzo che misura quanto distano: in media cresce come e alla 0,906 t. Due fogli sulle pareti mostrano due partenze a un milionesimo, per la verità e per ogni rete, e la potenza di ogni onda.' : ''}`,
  },
};

const wanted = () => { let l = /[?&]lang=it\b/.test(location.search) ? 'it' : 'en'; try { l = localStorage.getItem(KEY) || l; } catch { } return l === 'it' ? 'it' : 'en'; };
export let language = wanted();
export const word = (key, ...v) => { const t = TEXT[language][key]; return typeof t === 'function' ? t(...v) : Array.isArray(t) ? t[+fingers] : t ?? key; };
export const number = x => String(+x.toFixed(1)).replace('.', language === 'it' ? ',' : '.');
// a time of the model in the measure one would use: 0.0856 units are 10 hours, 2.21 are 11 days
export const span = days => days < 1 ? word('hours', Math.round(days * 24)) : word('days', Math.round(days));

// the line at the bottom; a line can hold numbers: say('holds', () => span(11.07)). Nothing said: it fades, and is then really empty. Where there is no room for all of it, it breaks after a comma or a stop.
let said = ['moment'], wipe = 0; // the page is born with it (index.html)
const write = text => el('say').replaceChildren(...text.replace(/([.:,]) /g, '$1\n').split('\n').flatMap((t, i) => { const s = document.createElement('span'); s.textContent = t; return i ? [' ', s] : [s]; }));
export function say(key = '', ...v) {
  said = [key, ...v]; clearTimeout(wipe); body.toggle('silent', !key); const text = key && word(key, ...v.map(x => typeof x === 'function' ? x() : x));
  if (!key) wipe = setTimeout(() => el('say').replaceChildren(), 600); else if (el('say').textContent !== text) write(text);
}
export const saying = () => said[0];

// who wants to know when the language changes
export const listeners = new Set();
export function speak(l) {
  language = l; document.documentElement.lang = l; document.title = word('title');
  for (const e of document.querySelectorAll('[data-word]')) e.textContent = word(e.dataset.word);
  for (const e of document.querySelectorAll('[data-label]')) e.setAttribute('aria-label', word(e.dataset.label));
  for (const b of document.querySelectorAll('[data-language]')) b.setAttribute('aria-pressed', b.dataset.language === l);
  if (said[0]) say(...said); for (const f of listeners) f();
}
for (const b of document.querySelectorAll('[data-language]')) b.onclick = () => { try { localStorage.setItem(KEY, b.dataset.language); } catch { } speak(b.dataset.language); };
addEventListener('pageshow', e => { if (e.persisted && wanted() !== language) speak(wanted()); }); // the Back button may bring this page back as it was left
const from = document.referrer && new URL(document.referrer), site = location.pathname.split('Args/')[0];
if (from && from.origin === location.origin && from.pathname.startsWith(site) && from.pathname !== location.pathname && !from.pathname.endsWith('/Lorenz96/index.html')) { el('back').href = from.href; el('back').dataset.word = 'back'; }
speak(language);

// The door. The place takes a moment to arrive: who clicks before is answered at once, and goes in as soon as it is there.
export const door = {
  asked: false, waiting: true,
  shut(key) { door.waiting = false; say(key); body.add('shut'); body.remove('waiting'); }, // something is missing: the reason, and a way to try again
};
const came = performance.now(), knock = e => { if (!door.waiting || e.target.closest?.('a, button') || e.type === 'keydown' && /^(Tab|Shift|Control|Alt|Meta|F\d+|Escape)/.test(e.key)) return; door.asked = true; body.remove('waiting'); say('moment'); };
for (const kind of ['pointerdown', 'keydown']) addEventListener(kind, knock);
const watch = setInterval(() => { if (!door.waiting) return clearInterval(watch); const s = (performance.now() - came) / 1000; if (s > 20) { say('slow'); body.add('shut'); } }, 250);
addEventListener('nolibrary', () => door.shut('library')); el('reload').onclick = () => location.reload();
