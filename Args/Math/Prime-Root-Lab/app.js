'use strict';

const say = (en, it) => window.CP_LANGUAGE === 'it' ? it : en;
const $ = (id) => document.getElementById(id);
const MIN_DECIMALS = 3;

// --- the calculation ---------------------------------------------------

function isPrime(value) {
  if (value < 2) return false;
  if (value % 2 === 0) return value === 2;
  for (let divisor = 3; divisor * divisor <= value; divisor += 2) {
    if (value % divisor === 0) return false;
  }
  return true;
}

function nextPrime(value) {
  let candidate = value + 1;
  while (!isPrime(candidate)) candidate += 1;
  return candidate;
}

function decomposeDigit(digit, place, leading) {
  const standard = {
    0: [], 1: [1], 2: [2], 3: [2, 1], 4: [2, 2],
    5: [5], 6: [5, 1], 7: [5, 2], 8: [5, 2, 1], 9: [5, 2, 2]
  };
  const blocks = digit === 2 && leading ? [1, 1] : standard[digit];
  return blocks.map((block) => BigInt(block) * place);
}

function decomposeInteger(integerText) {
  const digits = [...integerText].map(Number);
  const leadingIndex = digits.findIndex((digit) => digit !== 0);
  return digits.flatMap((digit, index) => {
    const power = digits.length - index - 1;
    return decomposeDigit(digit, 10n ** BigInt(power), index === leadingIndex);
  });
}

function scaledToDecimal(integer, decimals) {
  if (decimals === 0) return integer.toString();
  const padded = integer.toString().padStart(decimals + 1, '0');
  return `${padded.slice(0, -decimals)}.${padded.slice(-decimals)}`;
}

function squareCandidate(value, prime) {
  const [whole, fraction = ''] = value.split('.');
  const scaledInteger = BigInt(`${whole}${fraction}`);
  const blocks = decomposeInteger(scaledInteger.toString());
  const products = blocks.map((block) => scaledInteger * block);
  const squareScaled = scaledInteger * scaledInteger;
  const scale = 10n ** BigInt(fraction.length * 2);
  const target = BigInt(prime) * scale;

  return {
    value,
    scaledInteger: scaledInteger.toString(),
    decimals: fraction.length,
    blocks: blocks.map(String),
    products: products.map(String),
    squareScaled: squareScaled.toString(),
    square: scaledToDecimal(squareScaled, fraction.length * 2),
    relation: squareScaled < target ? '<' : squareScaled > target ? '>' : '='
  };
}

// Exact integer arithmetic: a double holds only 15 to 17 significant digits.
function integerSquareRoot(value) {
  let root = 1n << BigInt(Math.ceil(value.toString(2).length / 2));
  while (true) {
    const next = (root + value / root) / 2n;
    if (next >= root) return root;
    root = next;
  }
}

function scaledRoot(prime, decimals) {
  return integerSquareRoot(BigInt(prime) * 10n ** BigInt(2 * decimals));
}

function stoppingRule(prime) {
  const checks = [];
  let keep = MIN_DECIMALS;

  while (true) {
    const next = Number(scaledRoot(prime, keep + 1) % 10n);
    const decision = next < 5 ? 'stop' : 'continue';
    checks.push({ value: scaledToDecimal(scaledRoot(prime, keep), keep), next, decision });
    if (decision === 'stop') break;
    keep += 1;
  }

  const places = keep + 20;
  const remainder = scaledRoot(prime, places) - scaledRoot(prime, keep) * 10n ** 20n;
  const { value: approximation, next: nextDigit } = checks.at(-1);
  return {
    sqrt: scaledToDecimal((scaledRoot(prime, 16) + 5n) / 10n, 15),
    approximation,
    error: Number(scaledToDecimal(remainder, places)),
    nextDigit,
    checks
  };
}

function buildRecord(prime, version, discoveredAt = new Date().toISOString()) {
  const root = Math.sqrt(prime);
  const integerLow = Math.floor(root);
  const tenthLow = (Math.floor(root * 10) / 10).toFixed(1);
  const tenthHigh = (Number(tenthLow) + 0.1).toFixed(1);
  const stop = stoppingRule(prime);

  return {
    schema: 1,
    version,
    prime,
    status: 'generated',
    discoveredAt,
    metrics: {
      sqrt: stop.sqrt,
      approximation: stop.approximation,
      decimals: stop.approximation.split('.')[1].length,
      error: stop.error.toPrecision(12)
    },
    bounds: { integer: [integerLow, integerLow + 1], tenth: [tenthLow, tenthHigh] },
    stop: { minimumDecimals: MIN_DECIMALS, nextDigit: stop.nextDigit, checks: stop.checks },
    steps: [
      squareCandidate(tenthLow, prime),
      squareCandidate(tenthHigh, prime),
      squareCandidate(stop.approximation, prime)
    ]
  };
}

// --- the page ------------------------------------------------------------

let archive = { primes: [], groups: [] }, current = 7;

const formula = (text) => `\\(${text}\\)`;
const mathReady = new Promise((resolve) => {
  const wait = setInterval(() => {
    if (window.MathJax && MathJax.startup && MathJax.startup.promise) { clearInterval(wait); MathJax.startup.promise.then(resolve); }
  }, 50);
});

// A square worked out by hand: one line for every block of the second factor.
function multiplication(step) {
  const table = document.createElement('div');
  table.className = 'sum';
  const line = (left, right, name = '') => table.insertAdjacentHTML('beforeend', `<span class="${name}">${left}</span><span class="${name}">${right}</span>`);
  step.blocks.forEach((block, k) => line(`${step.scaledInteger} × ${block}`, step.products[k]));
  line(`${step.scaledInteger}²`, step.squareScaled, 'total');
  return table;
}

function scientific(text) {
  const [digits, power] = Number(text).toExponential(2).split('e');
  return `${digits}\\cdot 10^{${Number(power)}}`;
}

let drawing = 0;
async function show(prime) {
  current = prime;
  $('prime').value = prime;
  const record = buildRecord(prime, 0), [low, high, last] = record.steps, { approximation, error } = record.metrics;
  const turn = drawing += 1;
  $('root').textContent = formula(`\\sqrt{${prime}}\\approx ${approximation}`);
  $('integers').textContent = formula(`${record.bounds.integer[0]}^2<${prime}<${record.bounds.integer[1]}^2`);
  $('under').textContent = formula(`${low.value}^2=${low.square}<${prime}`);
  $('over').textContent = formula(`${high.value}^2=${high.square}>${prime}`);
  $('tenthWork').replaceChildren(multiplication(low), multiplication(high));
  $('digits').replaceChildren(...record.stop.checks.map(({ value, next, decision }) => {
    const item = document.createElement('li');
    item.textContent = `${value}${say(': the next digit is ', ': la cifra dopo è ')}${next}, ${decision === 'stop' ? say('stop.', 'ci si ferma.') : say('go on.', 'si continua.')}`;
    return item;
  }));
  $('lastWork').replaceChildren(multiplication(last));
  $('check').textContent = formula(`${last.value}^2=${last.square}${last.relation}${prime}`);
  $('error').textContent = formula(`\\sqrt{${prime}}-${approximation}\\approx ${scientific(error)}`);
  const place = archive.primes.indexOf(prime);
  $('place').textContent = place < 0
    ? say('This prime is not in the archive: it was worked out now.', 'Questo primo non è nell\'archivio: è stato calcolato adesso.')
    : `${say('This is prime number', 'Questo è il numero')} ${place + 1} ${say('of the archive, worked out on', 'dell\'archivio, calcolato il')} ${written(archive.groups.find((group) => group.lastVersion > place).timestamp)}.`;
  history.replaceState(null, '', `#${prime}`);
  await mathReady;
  if (turn !== drawing) return;
  const parts = ['root', 'integers', 'under', 'over', 'check', 'error'].map($);
  MathJax.typesetClear(parts);
  await MathJax.typesetPromise(parts);
  squares();
}

function written(iso) {
  return new Intl.DateTimeFormat(say('en-GB', 'it-IT'), { dateStyle: 'long', timeStyle: 'medium' }).format(new Date(iso));
}

function previousPrime(value) {
  let candidate = value - 1;
  while (candidate > 2 && !isPrime(candidate)) candidate -= 1;
  return Math.max(2, candidate);
}

$('prime').addEventListener('change', () => {
  const typed = Math.min(1e9, Math.max(2, Math.floor(Number($('prime').value)) || current)), prime = isPrime(typed) ? typed : nextPrime(typed);
  $('note').textContent = prime === typed ? '' : `${typed} ${say('is not prime: the next prime is', 'non è primo: il primo successivo è')} ${prime}.`;
  show(prime);
});
$('before').addEventListener('click', () => { $('note').textContent = ''; show(previousPrime(current)); });
$('after').addEventListener('click', () => { $('note').textContent = ''; show(nextPrime(current)); });

// --- the archive -----------------------------------------------------------

function describeArchive() {
  const { primes } = archive;
  $('count').textContent = `${primes.length.toLocaleString(say('en-GB', 'it-IT'))} ${say('primes, from', 'primi, da')} ${primes[0]} ${say('to', 'a')} ${primes.at(-1)}.`;
}

function download(text, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

$('saveAll').addEventListener('click', async () => {
  const button = $('saveAll'), label = button.textContent, lines = [], { primes, groups } = archive;
  button.disabled = true;
  let group = 0;
  for (let k = 0; k < primes.length; k += 1) {
    while (groups[group].lastVersion <= k) group += 1;
    lines.push(JSON.stringify(buildRecord(primes[k], k + 1, groups[group].timestamp)));
    if (k % 500 === 0) {
      button.textContent = `${say('Working out', 'Calcolo')} ${Math.round(k / primes.length * 100)}%`;
      await new Promise(requestAnimationFrame);
    }
  }
  download(`# Prime Root Lab NDJSON v1\n# One JSON record per line. Formulas, steps, metrics and timestamps are persistent.\n${lines.join('\n')}\n`, 'prime-roots.txt');
  button.textContent = label;
  button.disabled = false;
});

$('saveDates').addEventListener('click', () => {
  download(`# Prime Root Lab timestamp groups NDJSON v1\n# One record per distinct real timestamp.\n${archive.groups.map((group) => JSON.stringify(group)).join('\n')}\n`, 'timestamp-groups.txt');
});

$('add').addEventListener('click', () => {
  const prime = nextPrime(archive.primes.at(-1)), version = archive.primes.length + 1;
  archive.primes.push(prime);
  archive.groups.push({ schema: 1, timestamp: new Date().toISOString(), count: 1, firstVersion: version, lastVersion: version, firstPrime: prime, lastPrime: prime });
  describeArchive();
  show(prime);
});

const asked = Number(location.hash.slice(1));
show(Number.isInteger(asked) && asked <= 1e9 && isPrime(asked) ? asked : 7);
PrimeArchive.open().then((opened) => {
  archive = opened;
  describeArchive();
  show(current);
  for (const id of ['saveAll', 'saveDates', 'add']) $(id).disabled = false;
}).catch(() => { $('count').textContent = say('The archive could not load: the roots still work.', 'L\'archivio non si è caricato: le radici funzionano lo stesso.'); });
