'use strict';

const say = (en, it) => window.CP_LANGUAGE === 'it' ? it : en;
const $ = (id) => document.getElementById(id);
const number = (value) => value.toLocaleString(say('en-GB', 'it-IT'));
const LAST = [1, 3, 7, 9];
const BLOCKS = { 1: '1', 3: '2 + 1', 7: '5 + 2', 9: '5 + 2 + 2' };
let primes = [];

function countEverything() {
  const count = { 1: 0, 3: 0, 7: 0, 9: 0 }, pairs = {}, decades = [0, 0, 0, 0, 0], known = new Set(primes);
  for (const a of LAST) for (const b of LAST) pairs[`${a}${b}`] = 0;
  primes.forEach((prime, k) => {
    count[prime % 10] += 1;
    if (k) pairs[`${primes[k - 1] % 10}${prime % 10}`] += 1;
  });
  for (let ten = 10; ten + 1 <= primes.at(-1); ten += 10) decades[LAST.filter((digit) => known.has(ten + digit)).length] += 1;
  return { count, pairs, decades };
}

function tables({ count, pairs, decades }) {
  const row = (cells) => `<tr>${cells.join('')}</tr>`, head = (text) => `<th scope="col">${text}</th>`, side = (text) => `<th scope="row">${text}</th>`;
  $('digits').innerHTML = row([side(say('Ends in', 'Finisce con')), ...LAST.map(head)])
    + row([side(say('Primes', 'Primi')), ...LAST.map((d) => `<td>${number(count[d])}</td>`)])
    + row([side(say('Share', 'Quota')), ...LAST.map((d) => `<td>${(count[d] / primes.length * 100).toFixed(2)}%</td>`)]);
  const share = (a, b) => pairs[`${a}${b}`] / LAST.reduce((sum, d) => sum + pairs[`${a}${d}`], 0);
  $('pairs').innerHTML = row([side(say('Then', 'Poi')), ...LAST.map(head)])
    + LAST.map((a) => row([side(`${say('After', 'Dopo')} ${a}`), ...LAST.map((b) => `<td${a === b ? ' class="same"' : ''}>${(share(a, b) * 100).toFixed(1)}%</td>`)])).join('');
  $('decades').innerHTML = row([side(say('Primes in the ten', 'Primi nella decina')), ...decades.map((_, k) => head(k))])
    + row([side(say('How many tens', 'Quante decine')), ...decades.map((value) => `<td>${number(value)}</td>`)]);
}

// Counts for the first hundred million primes, from the table in the paper by Lemke Oliver and Soundararajan.
const PAPER = [4623042, 7429438, 7504612, 5442345, 6010982, 4442562, 7043695, 7502896, 6373981, 6755195, 4439355, 7431870, 7991431, 6372941, 6012739, 4622916];

function comparison({ pairs }) {
  const x = primes.at(-1), slope = Math.log(Math.log(x)) / Math.log(x), all = PAPER.reduce((sum, value) => sum + value, 0);
  const { c, X, box } = Ink.axes($('model'), { x: [3, 9], y: [0, 16], yTicks: [], xText: (v) => `${v}%`, xName: say('share of all the pairs', 'quota su tutte le coppie'), left: 77 });
  const row = (box.b - box.t) / 16;
  Ink.curve(c, [[X(6.25), box.t], [X(6.25), box.b]], Ink.ink, 1, [5, 5]);
  LAST.flatMap((a) => LAST.map((b) => [a, b])).forEach(([a, b], k) => {
    const y = box.t + row * (k + 0.5), here = pairs[`${a}${b}`] / (primes.length - 1) * 100, theory = (1 + (a === b ? -1.5 : 0.5) * slope) * 6.25, paper = PAPER[k] / all * 100;
    c.textAlign = 'right';
    c.fillStyle = Ink.ink;
    c.fillText(`${a} → ${b}`, box.l - 14, y + 5);
    Ink.curve(c, [[X(6.25), y], [X(here), y]], Ink.ink, 1);
    c.beginPath(); c.arc(X(here), y, 5, 0, 7); c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = Ink.red;
    c.beginPath(); c.moveTo(X(theory) - 5, y - 5); c.lineTo(X(theory) + 5, y + 5); c.moveTo(X(theory) + 5, y - 5); c.lineTo(X(theory) - 5, y + 5); c.stroke();
    c.strokeStyle = Ink.ink;
    c.fillStyle = '#fffefa';
    c.beginPath(); c.arc(X(paper), y, 4.5, 0, 7); c.fill(); c.stroke();
  });
}

// --- the drawing: a wheel with ten places and a circle on the squares ---------

const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
let chosen = 0, step = 0, moving = !quiet, last = 0;
const list = () => chosen ? primes.filter((prime) => prime % 10 === chosen) : primes;
let shown = [];

function squaresOf(prime) { // Fermat: only the primes that leave 1 when divided by 4 are a sum of two squares
  if (prime % 4 !== 1) return null;
  for (let a = 1; ; a += 1) {
    const b = Math.round(Math.sqrt(prime - a * a));
    if (a * a + b * b === prime) return [a, b];
  }
}

function drawPrime() {
  const { c, w, h } = Ink.sheet($('wheel')), prime = shown[step], before = shown[step - 1], tall = w < 700;
  const size = tall ? Math.min(w, h / 2) : Math.min(w / 2, h), R = size * 0.36;
  const [ax, ay, bx, by] = tall ? [w / 2, h / 4, w / 2, h * 3 / 4] : [w / 4 + 14, h / 2, w * 3 / 4 - 14, h / 2];
  const at = (digit, r = R) => { const angle = digit / 10 * 2 * Math.PI; return [ax + r * Math.sin(angle), ay - r * Math.cos(angle)]; };
  c.beginPath(); c.arc(ax, ay, R, 0, 7); c.stroke();
  c.textAlign = 'center';
  for (let digit = 0; digit < 10; digit += 1) {
    const [x, y] = at(digit, R + 20), can = LAST.includes(digit);
    c.font = `${can ? 'bold ' : ''}17px "Times New Roman", Times, serif`;
    c.globalAlpha = can ? 1 : 0.5;
    c.fillText(digit, x, y + 6);
    Ink.curve(c, [at(digit, R - 5), at(digit, R + 5)]);
    c.globalAlpha = 1;
  }
  for (let k = Math.max(1, step - 14); k <= step; k += 1) { // the last jumps, older ones fainter
    c.globalAlpha = 1 - (step - k) / 16;
    Ink.curve(c, [at(shown[k - 1] % 10), at(shown[k] % 10)], k === step ? Ink.red : Ink.ink, k === step ? 2 : 1);
  }
  c.globalAlpha = 1;
  c.fillStyle = Ink.red;
  c.beginPath(); c.arc(...at(prime % 10), 6, 0, 7); c.fill();

  const root = Math.sqrt(prime), unit = R / root, legs = squaresOf(prime);
  c.fillStyle = Ink.ink;
  c.beginPath(); c.arc(bx, by, R, 0, 7); c.stroke();
  Ink.curve(c, [[bx - R - 14, by], [bx + R + 14, by]], Ink.ink, 0.8);
  Ink.curve(c, [[bx, by + R + 14], [bx, by - R - 14]], Ink.ink, 0.8);
  if (unit > 5) for (let i = -Math.floor(root); i <= root; i += 1) for (let j = -Math.floor(root); j <= root; j += 1) if (i * i + j * j <= prime) c.fillRect(bx + i * unit - 0.8, by + j * unit - 0.8, 1.6, 1.6);
  if (legs) {
    c.fillStyle = 'rgba(140,29,22,.12)';
    const [x, y] = [bx + legs[1] * unit, by - legs[0] * unit];
    c.beginPath(); c.moveTo(bx, by); c.lineTo(x, by); c.lineTo(x, y); c.closePath(); c.fill();
    Ink.curve(c, [[bx, by], [x, by], [x, y], [bx, by]], Ink.red, 1.6);
    c.fillStyle = Ink.red;
    c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill();
  } else {
    Ink.curve(c, [[bx, by], [bx + R * Math.SQRT1_2, by - R * Math.SQRT1_2]], Ink.ink, 1.4);
  }
  const ten = prime - prime % 10;
  $('now').textContent = `${prime} = ${ten ? `${ten} + ` : ''}${BLOCKS[prime % 10]}${before ? '' : ''}. ${legs
    ? `${say('It is a sum of two squares', 'È somma di due quadrati')}: ${legs[0]}² + ${legs[1]}².`
    : say('It is not a sum of two squares: the circle touches no crossing.', 'Non è somma di due quadrati: il cerchio non tocca nessun incrocio.')}`;
}

function play(time) {
  requestAnimationFrame(play);
  if (!moving || document.hidden || time - last < 2600 / Number($('speed').value)) return;
  last = time;
  step = (step + 1) % shown.length;
  drawPrime();
}

$('play').addEventListener('click', () => { moving = !moving; $('play').textContent = moving ? say('Stop', 'Ferma') : say('Go on', 'Riprendi'); });
$('next').addEventListener('click', () => { step = (step + 1) % shown.length; drawPrime(); });
$('only').addEventListener('change', () => { chosen = Number($('only').value); shown = list(); step = 0; drawPrime(); });

PrimeArchive.open().then((archive) => {
  primes = archive.primes;
  shown = list();
  step = 2;
  const totals = countEverything(), draw = () => { comparison(totals); drawPrime(); };
  $('total').textContent = `${number(primes.length)} ${say('primes, from', 'primi, da')} ${primes[0]} ${say('to', 'a')} ${primes.at(-1)}.`;
  tables(totals);
  draw();
  squares();
  addEventListener('resize', draw);
  if (quiet) $('play').textContent = say('Go on', 'Riprendi');
  requestAnimationFrame(play);
}).catch(() => { $('total').textContent = say('The list of primes could not load.', 'L\'elenco dei primi non si è caricato.'); });
