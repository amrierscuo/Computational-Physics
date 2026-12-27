'use strict';

const MIN_DECIMALS = 3;
const INITIAL_RECORD_LIMIT = 1000;
const RECORDS_PER_FRAME = 500;
// The original run wrote all its records in a second and a half. A later date marks a prime added by hand.
const ORIGINAL_RUN_END = '2026-08-06T16:57:20.549Z';

const state = {
  records: [],
  index: 0,
  dirty: false,
  loading: false,
  sourceName: 'computed archive',
  archive: null,
  groupIndex: 0,
  totalRecords: 0,
  archiveComplete: false
};

const elements = {
  loadingScreen: document.getElementById('loadingScreen'),
  loadingProgress: document.getElementById('loadingProgress'),
  loadingBar: document.getElementById('loadingBar'),
  loadingPercent: document.getElementById('loadingPercent'),
  loadingText: document.getElementById('loadingText'),
  versionList: document.getElementById('versionList'),
  recordCount: document.getElementById('recordCount'),
  recordJump: document.getElementById('recordJump'),
  jumpButton: document.getElementById('jumpButton'),
  listWindow: document.getElementById('listWindow'),
  archiveCoverage: document.getElementById('archiveCoverage'),
  archiveCount: document.getElementById('archiveCount'),
  coverageBar: document.getElementById('coverageBar'),
  blockPercent: document.getElementById('blockPercent'),
  blockPercentValue: document.getElementById('blockPercentValue'),
  loadBlockButton: document.getElementById('loadBlockButton'),
  loadAllButton: document.getElementById('loadAllButton'),
  loadHint: document.getElementById('loadHint'),
  archiveBrowser: document.getElementById('archiveBrowser'),
  methodDetails: document.getElementById('methodDetails'),
  fileMenu: document.getElementById('fileMenu'),
  versionLabel: document.getElementById('versionLabel'),
  sourceStatus: document.getElementById('sourceStatus'),
  primeValue: document.getElementById('primeValue'),
  approximationValue: document.getElementById('approximationValue'),
  addedMeta: document.getElementById('addedMeta'),
  workspace: document.querySelector('.workspace'),
  resultCard: document.querySelector('.result-card'),
  timestampValue: document.getElementById('timestampValue'),
  decimalCount: document.getElementById('decimalCount'),
  errorValue: document.getElementById('errorValue'),
  boundsValue: document.getElementById('boundsValue'),
  nextDigitValue: document.getElementById('nextDigitValue'),
  dirtyState: document.getElementById('dirtyState'),
  formulaSteps: document.getElementById('formulaSteps'),
  stopSummary: document.getElementById('stopSummary'),
  stopPanel: document.getElementById('stopPanel'),
  stopTrace: document.getElementById('stopTrace'),
  fileInput: document.getElementById('fileInput'),
  exportButton: document.getElementById('exportButton'),
  exportIndexButton: document.getElementById('exportIndexButton'),
  previousButton: document.getElementById('previousButton'),
  nextButton: document.getElementById('nextButton'),
  generateButton: document.getElementById('generateButton'),
  emptyTemplate: document.getElementById('emptyTemplate')
};

function updateLoadingProgress(percent, text) {
  const safePercent = Math.max(0, Math.min(100, Number(percent) || 0));
  elements.loadingScreen.hidden = false;
  elements.loadingScreen.classList.remove('complete');
  elements.loadingBar.style.width = `${safePercent}%`;
  elements.loadingPercent.textContent = `${Math.round(safePercent)}%`;
  elements.loadingProgress.setAttribute('aria-valuenow', String(Math.round(safePercent)));
  elements.loadingText.textContent = text;
}

function finishLoading() {
  updateLoadingProgress(100, 'Archive ready.');
  window.setTimeout(() => elements.loadingScreen.classList.add('complete'), 180);
}

function cancelLoading(message) {
  elements.loadingText.textContent = message;
  elements.loadingScreen.classList.add('complete');
}

function getArchivePercent() {
  if (state.archiveComplete) return 100;
  return state.totalRecords ? Math.min(100, state.records.length / state.totalRecords * 100) : 0;
}

function updateArchiveControls() {
  const percent = getArchivePercent();
  const blockPercent = Number(elements.blockPercent.value);
  const complete = state.archiveComplete;
  const busy = state.loading;

  elements.archiveCoverage.textContent = `${percent < 10 && !complete ? percent.toFixed(1) : Math.round(percent)}%`;
  elements.archiveCount.textContent = `${state.records.length.toLocaleString('en-GB')} / ${state.totalRecords.toLocaleString('en-GB')}`;
  elements.coverageBar.style.width = `${percent}%`;
  elements.blockPercentValue.textContent = `${blockPercent}%`;
  elements.loadBlockButton.textContent = complete ? 'Archive complete' : `Load next ${blockPercent}%`;
  elements.loadBlockButton.disabled = busy || complete;
  elements.loadAllButton.disabled = busy || complete;
  elements.blockPercent.disabled = busy || complete;
  elements.loadHint.textContent = complete
    ? `${state.records.length} records loaded. Calculations and exports now use the complete archive.`
    : `${state.records.length} records active. Browser and metrics use only this loaded subset.`;
}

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

// One digit, weighed: a coin stays on the scale only while the square is still under the target.
function weighDigit(number, place, target) {
  let under = number;
  for (const coin of [5n, 2n, 2n, 1n]) {
    const heavier = under + coin * place;
    if (heavier * heavier < target) under = heavier;
  }
  return under;
}

function weighInteger(prime) {
  const target = BigInt(prime);
  let place = 1n;
  while (place * place * 100n < target) place *= 10n;
  let under = 0n;
  for (; place > 0n; place /= 10n) under = weighDigit(under, place, target);
  return under;
}

// The method by hand. Every decimal adds two zeros to the target and one weighed digit to the number.
// From the third decimal on, the half test decides: a 5 at the end, squared once.
function weighRoot(prime) {
  const steps = [];
  let under = weighInteger(prime);
  for (let decimals = 1; ; decimals += 1) {
    const target = BigInt(prime) * 100n ** BigInt(decimals);
    under = weighDigit(under * 10n, 1n, target);
    const step = { decimals, under, over: under + 1n };
    steps.push(step);
    if (decimals < MIN_DECIMALS) continue;
    step.half = under * 10n + 5n;
    step.continues = step.half * step.half < target * 100n;
    if (!step.continues) return steps;
  }
}

function stoppingRule(prime) {
  const kept = weighRoot(prime).filter((step) => step.half);
  const { decimals: keep, under } = kept.at(-1);
  const nextDigit = Number(weighDigit(under * 10n, 1n, BigInt(prime) * 100n ** BigInt(keep + 1)) % 10n);
  const checks = kept.map((step, index) => ({
    value: scaledToDecimal(step.under, step.decimals),
    next: index + 1 < kept.length ? Number(kept[index + 1].under % 10n) : nextDigit,
    decision: step.continues ? 'continue' : 'stop'
  }));

  const places = keep + 20;
  const remainder = scaledRoot(prime, places) - under * 10n ** 20n;
  return {
    sqrt: scaledToDecimal((scaledRoot(prime, 16) + 5n) / 10n, 15),
    approximation: checks.at(-1).value,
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

function parseArchive(text) {
  const records = [];
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line || line.startsWith('#')) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch (error) {
      throw new Error(`Line ${index + 1} is not valid: ${error.message}`);
    }
    // The root of a whole square would never end the weighing.
    if (!Number.isSafeInteger(record?.prime) || !isPrime(record.prime)) throw new Error(`Line ${index + 1}: ${record?.prime} is not a prime number.`);
    records.push(record);
  }

  if (!records.length) throw new Error('The file contains no records.');
  records.sort((a, b) => a.version - b.version);
  return records;
}

function allowPaint() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

function resetComputedArchive(archive) {
  state.archive = archive;
  state.records = [];
  state.index = 0;
  state.dirty = false;
  state.loading = true;
  state.sourceName = 'computed archive';
  state.groupIndex = 0;
  state.totalRecords = archive.primes.length;
  state.archiveComplete = false;
  updateArchiveControls();
}

function timestampOf(version) {
  const { groups } = state.archive;
  while (groups[state.groupIndex].lastVersion < version) state.groupIndex += 1;
  return groups[state.groupIndex].timestamp;
}

async function computeRecordsTo(target, onProgress) {
  const { primes } = state.archive;
  const end = Math.min(target, primes.length);
  while (state.records.length < end) {
    const frameEnd = Math.min(end, state.records.length + RECORDS_PER_FRAME);
    while (state.records.length < frameEnd) {
      const version = state.records.length + 1;
      state.records.push(buildRecord(primes[version - 1], version, timestampOf(version)));
    }
    updateArchiveControls();
    onProgress();
    await allowPaint();
  }
  state.archiveComplete = state.records.length === primes.length;
}

async function loadArchiveTo(targetRecords, label) {
  if (state.loading || state.archiveComplete) return;
  state.loading = true;
  updateArchiveControls();
  elements.sourceStatus.textContent = label;
  elements.generateButton.disabled = true;
  elements.exportButton.disabled = true;
  elements.exportIndexButton.disabled = true;

  try {
    await computeRecordsTo(targetRecords, () => {
      elements.recordCount.textContent = `${state.records.length} loaded`;
    });

    state.index = Math.min(state.index, Math.max(0, state.records.length - 1));
    state.loading = false;
    elements.sourceStatus.textContent = state.archiveComplete
      ? `${state.sourceName} | complete archive | ${state.records.length} formulas`
      : `${state.sourceName} | ${getArchivePercent().toFixed(1)}% | ${state.records.length} formulas loaded`;
    render();
    updateArchiveControls();
  } catch (error) {
    state.loading = false;
    elements.sourceStatus.textContent = `Block loading error: ${error.message}`;
    updateArchiveControls();
    render();
  }
}

function serializeArchive() {
  const header = '# Prime Root Lab NDJSON v1\n# One JSON record per line. Formulas, steps, metrics and timestamps are persistent.\n';
  return header + state.records.map((record) => JSON.stringify(record)).join('\n') + '\n';
}

function serializeTimestampIndex() {
  const header = '# Prime Root Lab timestamp groups NDJSON v1\n# One record per distinct real timestamp.\n';
  const groups = new Map();
  for (const { discoveredAt: timestamp, version, prime } of state.records) {
    const group = groups.get(timestamp);
    if (group) Object.assign(group, { count: group.count + 1, lastVersion: version, lastPrime: prime });
    else groups.set(timestamp, { schema: 1, timestamp, count: 1, firstVersion: version, lastVersion: version, firstPrime: prime, lastPrime: prime });
  }
  return header + [...groups.values()].map((group) => JSON.stringify(group)).join('\n') + '\n';
}

function downloadText(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function isAddedByHand(record) {
  return record.discoveredAt > ORIGINAL_RUN_END;
}

function formatTimestamp(iso) {
  if (!iso) return 'no timestamp';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'invalid timestamp';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    fractionalSecondDigits: 3, hour12: false
  }).format(date);
}

function appendText(parent, text, className) {
  const span = document.createElement('span');
  span.textContent = text;
  if (className) span.className = className;
  parent.append(span);
}

function decimalName(decimals) {
  return ['tenths', 'hundredths', 'thousandths'][decimals - 1] || `decimal ${decimals}`;
}

// A loaded file can split a number in its own way: keep that way when the blocks add up to the number.
function fileBlocks(record, scaledInteger) {
  const saved = record.steps?.find((step) => step.scaledInteger === scaledInteger)?.blocks;
  if (!saved?.length || !saved.every((block) => /^[1-9]\d*$/.test(block))) return null;
  return saved.reduce((sum, block) => sum + BigInt(block), 0n) === BigInt(scaledInteger) ? saved.map(String) : null;
}

// A sum as on paper: one product under the other, the total, and the target under the total.
function renderSum(title, number, decimals, record) {
  const { prime } = record;
  const candidate = squareCandidate(scaledToDecimal(number, decimals), prime);
  const { scaledInteger, squareScaled, relation } = candidate;
  const blocks = fileBlocks(record, scaledInteger) || candidate.blocks;
  const products = blocks.map((block) => String(number * BigInt(block)));
  const sum = document.createElement('section');
  sum.className = 'sum';
  sum.append(Object.assign(document.createElement('h3'), { textContent: title }));

  const heading = document.createElement('p');
  heading.className = 'blocks';
  appendText(heading, `${scaledInteger} = `);
  appendText(heading, blocks.join('\u00a0+ '), 'decomposition');

  const column = document.createElement('code');
  column.className = 'column';
  products.forEach((product, index) => {
    const row = document.createElement('span');
    row.className = 'products';
    const shift = blocks[index].match(/0*$/)[0].length;
    row.append(product.slice(0, product.length - shift));
    if (shift) row.append(Object.assign(document.createElement('i'), { textContent: '0'.repeat(shift) }));
    column.append(row);
  });
  appendText(column, squareScaled, 'total');
  appendText(column, `${relation} ${BigInt(prime) * 100n ** BigInt(decimals)}`, 'comparison');
  sum.append(heading, column);
  return sum;
}

function renderDecimal(step, record) {
  const { prime } = record;
  const article = document.createElement('article');
  article.className = 'formula-step';
  const label = document.createElement('div');
  label.className = 'step-label';
  appendText(label, `M${step.decimals + 1}`);
  appendText(label, decimalName(step.decimals));
  label.append(Object.assign(document.createElement('strong'), { textContent: scaledToDecimal(step.under, step.decimals) }));

  const sums = document.createElement('div');
  const last = step.half && !step.continues;
  const digits = String(BigInt(prime) * 100n ** BigInt(step.decimals + (step.half ? 1 : 0))).length + 2;
  sums.className = `sums${digits > 36 ? ' long' : ''}${step.half ? '' : ' two'}`;
  sums.style.setProperty('--digits', digits);
  sums.append(
    renderSum(last ? 'FINAL CANDIDATE' : 'LOWER BOUND', step.under, step.decimals, record),
    renderSum('UPPER BOUND', step.over, step.decimals, record)
  );
  if (step.half) {
    const half = renderSum('HALF TEST', step.half, step.decimals + 1, record);
    const verdict = document.createElement('p');
    verdict.className = 'verdict';
    verdict.append(step.continues ? 'Under: the next digit is 5 or more, ' : 'Over: the next digit is below 5, ');
    verdict.append(Object.assign(document.createElement('b'), { textContent: step.continues ? 'go on' : 'stop' }));
    half.append(verdict);
    sums.append(half);
  }
  article.append(label, sums);
  return article;
}

function renderVersionList() {
  elements.versionList.replaceChildren();
  const windowSize = window.matchMedia('(max-width: 850px)').matches ? 12 : 24;
  const halfWindow = Math.floor(windowSize / 2);
  const start = Math.max(0, Math.min(state.index - halfWindow, state.records.length - windowSize));
  const end = Math.min(state.records.length, start + windowSize);
  const visibleRecords = state.records.slice(start, end);

  visibleRecords.forEach((record, offset) => {
    const index = start + offset;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `version-item${index === state.index ? ' active' : ''}`;
    button.setAttribute('aria-current', index === state.index ? 'true' : 'false');

    const version = document.createElement('span');
    version.className = 'version';
    version.textContent = `v${record.version}`;
    const prime = document.createElement('span');
    prime.className = 'prime';
    prime.textContent = `p=${record.prime}`;
    button.append(version, prime);
    if (isAddedByHand(record)) appendText(button, new Date(record.discoveredAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), 'date');
    button.addEventListener('click', () => {
      state.index = index;
      render();
      showResult();
    });
    elements.versionList.append(button);
  });
  elements.recordCount.textContent = `${state.records.length} loaded`;
  elements.listWindow.textContent = state.records.length
    ? `showing ${start + 1}-${end} of ${state.records.length}`
    : 'no records';
}

// The sums make a long page: after a change of prime, go back up to the result.
function showResult(alsoFromAbove = false) {
  const { top, bottom } = elements.resultCard.getBoundingClientRect();
  if (top < 0 || (alsoFromAbove && bottom > window.innerHeight)) elements.workspace.scrollIntoView({ behavior: 'instant', block: 'start' });
}

function jumpToRecord() {
  const query = elements.recordJump.value.trim().toLowerCase();
  if (!query) return;
  // One whole number, alone or after p= or v=. The digits of 2.5 or 1e3 are not put together, and -7 is not 7.
  const digits = query.match(/^[^-\u2212\d]*(\d{1,3}(?:[, ]\d{3})+|\d+)\D*$/)?.[1] ?? '';
  const value = digits ? Number(digits.replace(/\D/g, '')) : NaN;

  let index = -1;
  if (query.startsWith('v')) {
    index = state.records.findIndex((record) => record.version === value);
  } else if (query.startsWith('p')) {
    index = state.records.findIndex((record) => record.prime === value);
  } else {
    index = state.records.findIndex((record) => record.prime === value);
    if (index < 0) index = state.records.findIndex((record) => record.version === value);
  }

  if (index < 0) {
    // Another block helps only if the archive holds that prime or that version.
    const primes = state.archive?.primes ?? [];
    const elsewhere = (!query.startsWith('v') && primes.includes(value)) || (!query.startsWith('p') && value > 0 && value <= primes.length);
    elements.sourceStatus.textContent = state.archiveComplete || !elsewhere
      ? `No record found for ${query}.`
      : `${query} is not in the loaded subset. Load another archive block and try again.`;
    showResult(true);
    return;
  }
  state.index = index;
  elements.sourceStatus.textContent = `Record ${query} found in the archive.`;
  render();
  showResult(true);
}

function renderStopTrace(record) {
  elements.stopTrace.replaceChildren();
  record.stop.checks.forEach((check) => {
    const item = document.createElement('div');
    item.className = `stop-step ${check.decision}`;
    const value = document.createElement('strong');
    value.textContent = check.value;
    item.append(value, document.createTextNode(` | digit ${check.next} | ${check.decision === 'stop' ? 'stop' : 'continue'}`));
    elements.stopTrace.append(item);
  });
  elements.stopSummary.textContent = `min ${record.stop.minimumDecimals} decimals | ${record.stop.checks.length} check${record.stop.checks.length === 1 ? '' : 's'}`;
}

function renderEmpty(message) {
  elements.formulaSteps.replaceChildren(elements.emptyTemplate.content.cloneNode(true));
  elements.formulaSteps.querySelector('span').textContent = message;
  elements.stopTrace.replaceChildren();
  elements.exportButton.disabled = true;
  elements.exportIndexButton.disabled = true;
  elements.previousButton.disabled = true;
  elements.nextButton.disabled = true;
}

function render() {
  renderVersionList();
  const record = state.records[state.index];
  if (!record) {
    renderEmpty('Load a TXT archive to begin.');
    return;
  }

  elements.exportButton.disabled = state.loading || !state.archiveComplete;
  elements.exportIndexButton.disabled = state.loading || !state.archiveComplete;
  elements.previousButton.disabled = state.records.length < 2;
  elements.nextButton.disabled = state.records.length < 2;
  elements.generateButton.disabled = state.loading;
  elements.versionLabel.textContent = `V${record.version} | PRIME NUMBER ${record.prime}`;
  elements.primeValue.textContent = record.prime;
  elements.approximationValue.textContent = record.metrics.approximation;
  elements.addedMeta.hidden = !isAddedByHand(record);
  elements.timestampValue.textContent = formatTimestamp(record.discoveredAt);
  elements.timestampValue.dateTime = record.discoveredAt || '';
  elements.decimalCount.textContent = record.metrics.decimals;
  elements.errorValue.textContent = record.metrics.error;
  elements.boundsValue.textContent = `${record.bounds.tenth[0]} < sqrt(${record.prime}) < ${record.bounds.tenth[1]}`;
  elements.nextDigitValue.textContent = record.stop.nextDigit ?? 'end';
  elements.dirtyState.hidden = !state.dirty;

  const integerStep = document.createElement('article');
  integerStep.className = 'formula-step';
  const integerLabel = document.createElement('div');
  integerLabel.className = 'step-label';
  appendText(integerLabel, 'M1');
  appendText(integerLabel, 'integer');
  const integerFormula = document.createElement('code');
  integerFormula.className = 'formula comparison';
  integerFormula.textContent = `${record.bounds.integer[0]}^2 < ${record.prime} < ${record.bounds.integer[1]}^2`;
  integerStep.append(integerLabel, integerFormula);
  const steps = weighRoot(record.prime);
  elements.formulaSteps.replaceChildren(integerStep, ...steps.map((step) => renderDecimal(step, record)));

  // A TXT file from an earlier version can hold digits taken from a rounded square root.
  const weighed = scaledToDecimal(steps.at(-1).under, steps.at(-1).decimals);
  if (weighed !== record.metrics.approximation) {
    elements.formulaSteps.append(Object.assign(document.createElement('p'), {
      className: 'section-note', textContent: `The file says ${record.metrics.approximation}, the squares give ${weighed}.`
    }));
  }

  renderStopTrace(record);
}

function loadText(text, sourceName) {
  state.records = parseArchive(text);
  state.index = 0;
  state.dirty = false;
  state.loading = false;
  state.totalRecords = state.records.length;
  state.archiveComplete = true;
  state.sourceName = sourceName;
  elements.sourceStatus.textContent = `${sourceName} | ${state.records.length} formulas loaded`;
  render();
  updateArchiveControls();
}

async function loadDefaultArchive() {
  try {
    updateLoadingProgress(0, 'Reading the timestamp index...');
    resetComputedArchive(await PrimeArchive.open());
    elements.sourceStatus.textContent = 'Computing the first 1,000 formulas...';
    await computeRecordsTo(INITIAL_RECORD_LIMIT, () => {
      updateLoadingProgress(state.records.length / INITIAL_RECORD_LIMIT * 100, `${state.records.length} of ${INITIAL_RECORD_LIMIT} formulas`);
    });

    state.loading = false;
    elements.sourceStatus.textContent = state.archiveComplete
      ? `${state.sourceName} | complete archive | ${state.records.length} formulas`
      : `${state.sourceName} | initial subset | ${state.records.length} formulas`;
    render();
    updateArchiveControls();
    finishLoading();
  } catch (error) {
    state.loading = false;
    elements.sourceStatus.textContent = 'Automatic loading is unavailable. Select the TXT file.';
    renderEmpty(error.message);
    cancelLoading('Automatic loading is unavailable.');
  }
}

elements.fileInput.addEventListener('change', async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  let before = state;
  try {
    const text = await file.text();
    before = { ...state };
    loadText(text, file.name);
  } catch (error) {
    // A wrong file leaves the archive as it was.
    if (state.records !== before.records) {
      Object.assign(state, before);
      render();
      updateArchiveControls();
    }
    elements.sourceStatus.textContent = `Archive error: ${error.message}`;
    if (!state.records.length) renderEmpty(error.message);
  } finally {
    event.target.value = '';
  }
});

elements.exportButton.addEventListener('click', () => {
  downloadText(serializeArchive(), 'prime-roots.txt');
  elements.sourceStatus.textContent = 'Archive exported as prime-roots.txt.';
});

// For the owner: to publish the new primes, put this file in place of data/timestamp-groups.txt (see README.md).
elements.exportIndexButton.addEventListener('click', () => {
  downloadText(serializeTimestampIndex(), 'timestamp-groups.txt');
  state.dirty = false;
  elements.sourceStatus.textContent = 'Timestamp index exported as timestamp-groups.txt: the moment each prime was added.';
  render();
});

elements.generateButton.addEventListener('click', async () => {
  if (state.loading) return;
  showResult();
  const hadFocus = document.activeElement === elements.generateButton;
  await loadArchiveTo(state.totalRecords, 'Computing the complete archive, then the next prime...');
  // The button is off while the archive is computed, and an off button loses the keyboard.
  if (hadFocus && document.activeElement === document.body) elements.generateButton.focus({ preventScroll: true });
  if (!state.archiveComplete) return;
  const last = state.records.at(-1);
  const prime = nextPrime(last ? last.prime : 5);
  const version = last ? last.version + 1 : 1;
  state.records.push(buildRecord(prime, version));
  state.totalRecords = state.records.length;
  state.index = state.records.length - 1;
  state.dirty = true;
  elements.sourceStatus.textContent = `p=${prime} added in memory. Export the timestamp index to save it.`;
  render();
  updateArchiveControls();
  showResult();
});

elements.previousButton.addEventListener('click', () => {
  state.index = (state.index - 1 + state.records.length) % state.records.length;
  render();
  showResult();
});

elements.nextButton.addEventListener('click', () => {
  state.index = (state.index + 1) % state.records.length;
  render();
  showResult();
});

elements.jumpButton.addEventListener('click', jumpToRecord);
elements.recordJump.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') jumpToRecord();
});

elements.blockPercent.addEventListener('input', updateArchiveControls);
elements.loadBlockButton.addEventListener('click', () => {
  const block = Math.ceil(state.totalRecords * Number(elements.blockPercent.value) / 100);
  loadArchiveTo(state.records.length + block, `Computing the next ${elements.blockPercent.value}% of the archive...`);
});
elements.loadAllButton.addEventListener('click', () => {
  loadArchiveTo(state.totalRecords, 'Computing the complete archive...');
});

if (window.matchMedia('(max-width: 850px)').matches) {
  elements.archiveBrowser.open = false;
  elements.methodDetails.open = false;
  elements.fileMenu.open = false;
  elements.stopPanel.open = false;
}

loadDefaultArchive();
