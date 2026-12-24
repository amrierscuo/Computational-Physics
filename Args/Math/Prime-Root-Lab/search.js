'use strict';

const say = (en, it) => window.CP_LANGUAGE === 'it' ? it : en;
const $ = (id) => document.getElementById(id);
const FS = 1024;
const DURATION = 8;
const N = FS * DURATION;
const EVENT_TIME = 4;
const LOW_FREQUENCY = 20;
const HIGH_FREQUENCY = 450;
const DETECTORS = [ // Hanford, Livingston, Virgo: when the wave arrives and how loud it is
  { name: 'H1', color: Ink.ink, dash: [], offset: 0, gain: 1, seed: 114 },
  { name: 'L1', color: Ink.red, dash: [7, 3], offset: 0.007, gain: 0.92, seed: 170 },
  { name: 'V1', color: Ink.green, dash: [2, 3], offset: 0.019, gain: 0.56, seed: 814 }
];

// --- the calculation -----------------------------------------------------

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (1664525 * value + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function fft(real, imaginary, inverse = false) {
  const length = real.length;
  let target = 0;
  for (let index = 1; index < length; index += 1) {
    let bit = length >> 1;
    while (target & bit) { target ^= bit; bit >>= 1; }
    target ^= bit;
    if (index < target) {
      [real[index], real[target]] = [real[target], real[index]];
      [imaginary[index], imaginary[target]] = [imaginary[target], imaginary[index]];
    }
  }
  for (let size = 2; size <= length; size <<= 1) {
    const angle = (inverse ? 2 : -2) * Math.PI / size;
    const stepReal = Math.cos(angle);
    const stepImaginary = Math.sin(angle);
    for (let start = 0; start < length; start += size) {
      let weightReal = 1;
      let weightImaginary = 0;
      for (let offset = 0; offset < size / 2; offset += 1) {
        const even = start + offset;
        const odd = even + size / 2;
        const oddReal = real[odd] * weightReal - imaginary[odd] * weightImaginary;
        const oddImaginary = real[odd] * weightImaginary + imaginary[odd] * weightReal;
        real[odd] = real[even] - oddReal;
        imaginary[odd] = imaginary[even] - oddImaginary;
        real[even] += oddReal;
        imaginary[even] += oddImaginary;
        const nextReal = weightReal * stepReal - weightImaginary * stepImaginary;
        weightImaginary = weightReal * stepImaginary + weightImaginary * stepReal;
        weightReal = nextReal;
      }
    }
  }
  if (inverse) {
    for (let index = 0; index < length; index += 1) {
      real[index] /= length;
      imaginary[index] /= length;
    }
  }
}

function waveform(mass, mergerTime, phaseOffset = 0) {
  const output = new Float64Array(N);
  const inspiralDuration = Math.max(0.5, Math.min(3.2, 92 / mass));
  const startTime = mergerTime - inspiralDuration;
  const ringDuration = Math.max(0.12, Math.min(0.5, 16 / mass));
  const mergerFrequency = Math.min(390, 7600 / mass);
  const ringFrequency = Math.min(430, mergerFrequency * 0.82);
  let phase = phaseOffset;
  for (let index = 0; index < N; index += 1) {
    const time = index / FS;
    if (time < startTime || time > mergerTime + ringDuration) continue;
    let frequency;
    let envelope;
    if (time <= mergerTime) {
      const u = (time - startTime) / inspiralDuration;
      const chirpLaw = (Math.pow(Math.max(0.045, 1 - 0.955 * u), -3 / 8) - 1) / (Math.pow(0.045, -3 / 8) - 1);
      frequency = 25 + (mergerFrequency - 25) * chirpLaw;
      envelope = 0.05 + 0.95 * Math.pow(u, 1.7);
    } else {
      const tau = (time - mergerTime) / ringDuration;
      frequency = ringFrequency;
      envelope = Math.exp(-5 * tau);
    }
    phase += 2 * Math.PI * frequency / FS;
    output[index] = envelope * Math.sin(phase);
  }
  let peak = 1e-12;
  output.forEach((value) => { peak = Math.max(peak, Math.abs(value)); });
  for (let index = 0; index < N; index += 1) output[index] /= peak;
  return output;
}

function coloredNoise(seed, scale) {
  const random = seededRandom(seed);
  const output = new Float64Array(N);
  let spare = null;
  let low = 0;
  const gaussian = () => {
    if (spare !== null) { const result = spare; spare = null; return result; }
    const a = Math.max(1e-12, random());
    const b = random();
    const radius = Math.sqrt(-2 * Math.log(a));
    spare = radius * Math.sin(2 * Math.PI * b);
    return radius * Math.cos(2 * Math.PI * b);
  };
  for (let index = 0; index < N; index += 1) {
    const white = gaussian();
    low = 0.992 * low + 0.008 * white;
    const time = index / FS;
    output[index] = scale * (0.58 * white + 1.9 * low + 0.08 * Math.sin(2 * Math.PI * 60 * time) + 0.035 * Math.sin(2 * Math.PI * 120 * time));
  }
  return output;
}

function makeDetectorData(detector, injection, amplitude, noiseLevel, glitchOn) {
  const data = coloredNoise(detector.seed, noiseLevel);
  const shift = Math.round(detector.offset * FS);
  for (let index = 0; index < N; index += 1) {
    const sourceIndex = index - shift;
    if (sourceIndex >= 0 && sourceIndex < N) data[index] += injection[sourceIndex] * amplitude * detector.gain;
  }
  if (glitchOn) {
    const glitchTime = EVENT_TIME + 0.04 + detector.offset * 0.4;
    for (let index = 0; index < N; index += 1) {
      const time = index / FS;
      const x = (time - glitchTime) / 0.012;
      data[index] += noiseLevel * 2.3 * Math.exp(-0.5 * x * x) * Math.sin(2 * Math.PI * 170 * time);
    }
  }
  return data;
}

function estimatePsd(data) {
  const segmentLength = 2048;
  const stride = segmentLength / 2;
  const bins = segmentLength / 2 + 1;
  const psd = new Float64Array(bins);
  let segments = 0;
  for (let start = 0; start + segmentLength <= data.length; start += stride) {
    const real = new Float64Array(segmentLength);
    const imaginary = new Float64Array(segmentLength);
    for (let index = 0; index < segmentLength; index += 1) {
      const windowValue = 0.5 - 0.5 * Math.cos(2 * Math.PI * index / (segmentLength - 1));
      real[index] = data[start + index] * windowValue;
    }
    fft(real, imaginary);
    for (let bin = 0; bin < bins; bin += 1) psd[bin] += (real[bin] * real[bin] + imaginary[bin] * imaginary[bin]) / (FS * segmentLength * 0.375);
    segments += 1;
  }
  for (let bin = 0; bin < bins; bin += 1) psd[bin] = Math.max(1e-12, psd[bin] / Math.max(1, segments));
  return psd;
}

function interpolatePsd(psd, frequency) {
  const position = Math.max(0, Math.min(psd.length - 1, frequency / (FS / 2) * (psd.length - 1)));
  const low = Math.floor(position);
  const high = Math.min(psd.length - 1, low + 1);
  const mix = position - low;
  return psd[low] * (1 - mix) + psd[high] * mix;
}

function transform(series) {
  const real = Float64Array.from(series);
  const imaginary = new Float64Array(N);
  fft(real, imaginary);
  return { real, imaginary };
}

function whiten(series, psd) {
  const { real, imaginary } = transform(series);
  for (let bin = 0; bin < N; bin += 1) {
    const folded = bin <= N / 2 ? bin : N - bin;
    const frequency = folded * FS / N;
    if (frequency < LOW_FREQUENCY || frequency > HIGH_FREQUENCY) {
      real[bin] = 0;
      imaginary[bin] = 0;
    } else {
      const scale = Math.sqrt(interpolatePsd(psd, frequency));
      real[bin] /= scale;
      imaginary[bin] /= scale;
    }
  }
  fft(real, imaginary, true);
  const mean = real.reduce((sum, value) => sum + value, 0) / N;
  const variance = real.reduce((sum, value) => sum + (value - mean) ** 2, 0) / N;
  const std = Math.sqrt(Math.max(1e-20, variance));
  for (let index = 0; index < N; index += 1) real[index] = (real[index] - mean) / std;
  return real;
}

function matchedFilter(data, template, psd, bandCount) {
  const dataSpectrum = transform(data);
  const templateSpectrum = transform(template);
  const weights = [];
  let totalWeight = 0;
  for (let bin = 1; bin < N / 2; bin += 1) {
    const frequency = bin * FS / N;
    if (frequency < LOW_FREQUENCY || frequency > HIGH_FREQUENCY) continue;
    const noise = interpolatePsd(psd, frequency);
    const weight = (templateSpectrum.real[bin] ** 2 + templateSpectrum.imaginary[bin] ** 2) / noise;
    weights.push({ bin, weight });
    totalWeight += weight;
  }
  const cuts = [weights[0]?.bin || 1];
  let accumulated = 0;
  let nextTarget = totalWeight / bandCount;
  weights.forEach(({ bin, weight }) => {
    accumulated += weight;
    if (cuts.length < bandCount && accumulated >= nextTarget) {
      cuts.push(bin + 1);
      nextTarget = totalWeight * (cuts.length + 0) / bandCount;
    }
  });
  cuts.push(Math.floor(HIGH_FREQUENCY * N / FS) + 1);
  while (cuts.length < bandCount + 1) cuts.splice(cuts.length - 1, 0, cuts[cuts.length - 2] + 1);
  const bandCorrelations = [];
  for (let band = 0; band < bandCount; band += 1) {
    const real = new Float64Array(N);
    const imaginary = new Float64Array(N);
    const start = cuts[band];
    const end = Math.max(start + 1, cuts[band + 1]);
    for (let bin = start; bin < Math.min(end, N / 2); bin += 1) {
      const frequency = bin * FS / N;
      const noise = interpolatePsd(psd, frequency);
      real[bin] = (dataSpectrum.real[bin] * templateSpectrum.real[bin] + dataSpectrum.imaginary[bin] * templateSpectrum.imaginary[bin]) / noise;
      imaginary[bin] = (dataSpectrum.imaginary[bin] * templateSpectrum.real[bin] - dataSpectrum.real[bin] * templateSpectrum.imaginary[bin]) / noise;
    }
    fft(real, imaginary, true);
    bandCorrelations.push({ real, imaginary });
  }
  const zReal = new Float64Array(N);
  const zImaginary = new Float64Array(N);
  const rawChi = new Float64Array(N);
  for (let index = 0; index < N; index += 1) {
    for (const band of bandCorrelations) {
      zReal[index] += band.real[index];
      zImaginary[index] += band.imaginary[index];
    }
    const expectedReal = zReal[index] / bandCount;
    const expectedImaginary = zImaginary[index] / bandCount;
    let discrepancy = 0;
    for (const band of bandCorrelations) discrepancy += (band.real[index] - expectedReal) ** 2 + (band.imaginary[index] - expectedImaginary) ** 2;
    rawChi[index] = bandCount * discrepancy;
  }
  const backgroundIndices = [];
  for (let index = 0; index < N; index += 4) {
    const lag = index <= N / 2 ? index : index - N;
    const time = EVENT_TIME + lag / FS;
    if (time > 0.5 && time < DURATION - 0.5 && Math.abs(time - EVENT_TIME) > 0.45) backgroundIndices.push(index);
  }
  const noisePower = backgroundIndices.reduce((sum, index) => sum + zReal[index] ** 2 + zImaginary[index] ** 2, 0) / Math.max(1, backgroundIndices.length);
  const noiseScale = Math.sqrt(Math.max(1e-30, noisePower / 2));
  const chiScale = noiseScale ** 2 * (2 * bandCount - 2);
  const snr = new Float64Array(N);
  const reducedChi = new Float64Array(N);
  const reweighted = new Float64Array(N);
  for (let index = 0; index < N; index += 1) {
    snr[index] = Math.hypot(zReal[index], zImaginary[index]) / noiseScale;
    reducedChi[index] = Math.max(0.02, rawChi[index] / chiScale);
    reweighted[index] = reducedChi[index] <= 1 ? snr[index] : snr[index] * Math.pow((1 + reducedChi[index] ** 3) / 2, -1 / 6);
  }
  return { snr, reducedChi, reweighted };
}

function signedLag(index) {
  return index <= N / 2 ? index : index - N;
}

function candidateTimeForIndex(index) {
  return EVENT_TIME + signedLag(index) / FS;
}

function peakInWindow(values, center, halfWidth) {
  let bestIndex = 0;
  let bestValue = -Infinity;
  for (let index = 0; index < values.length; index += 1) {
    const time = candidateTimeForIndex(index);
    if (Math.abs(time - center) <= halfWidth && values[index] > bestValue) {
      bestValue = values[index];
      bestIndex = index;
    }
  }
  return { index: bestIndex, value: bestValue, time: candidateTimeForIndex(bestIndex) };
}

function alignedTemplate(whiteTemplate, whiteData, lagSamples) {
  const shifted = new Float64Array(N);
  for (let index = 0; index < N; index += 1) shifted[index] = whiteTemplate[(index - lagSamples + N) % N];
  let numerator = 0;
  let denominator = 0;
  const center = Math.round((EVENT_TIME + lagSamples / FS) * FS);
  const halfWindow = Math.round(FS / 3);
  for (let index = Math.max(0, center - halfWindow); index < Math.min(N, center + halfWindow); index += 1) {
    numerator += whiteData[index] * shifted[index];
    denominator += shifted[index] * shifted[index];
  }
  const scale = numerator / Math.max(1e-12, denominator);
  for (let index = 0; index < N; index += 1) shifted[index] *= scale;
  return shifted;
}

const pause = () => new Promise(requestAnimationFrame);

async function analyse({ injectionMass, templateMass, amplitude, noiseLevel, bandCount, glitchOn }) {
  const injection = waveform(injectionMass, EVENT_TIME, 0.35), template = waveform(templateMass, EVENT_TIME, 0), results = [];
  for (const detector of DETECTORS) {
    await pause();
    const data = makeDetectorData(detector, injection, amplitude, noiseLevel, glitchOn), psd = estimatePsd(data);
    const whiteData = whiten(data, psd), whiteTemplate = whiten(template, psd);
    const filter = matchedFilter(data, template, psd, bandCount), peak = peakInWindow(filter.reweighted, EVENT_TIME + detector.offset, 0.25);
    results.push({ detector, data, psd, whiteData, aligned: alignedTemplate(whiteTemplate, whiteData, signedLag(peak.index)), ...filter, peak });
  }
  const networkSnr = new Float64Array(N);
  const networkReweighted = new Float64Array(N);
  const networkChi = new Float64Array(N);
  for (let index = 0; index < N; index += 1) {
    let rawSquare = 0;
    let weightedSquare = 0;
    let chiSum = 0;
    results.forEach((result) => {
      const alignedIndex = (index + Math.round(result.detector.offset * FS) + N) % N;
      rawSquare += result.snr[alignedIndex] ** 2;
      weightedSquare += result.reweighted[alignedIndex] ** 2;
      chiSum += result.reducedChi[alignedIndex];
    });
    networkSnr[index] = Math.sqrt(rawSquare);
    networkReweighted[index] = Math.sqrt(weightedSquare);
    networkChi[index] = chiSum / results.length;
  }
  const candidate = peakInWindow(networkReweighted, EVENT_TIME, 0.25);
  const rawCandidate = networkSnr[candidate.index];
  const candidateChi = networkChi[candidate.index];
  const background = [];
  const windowSamples = Math.round(0.18 * FS);
  for (let start = Math.round(0.5 * FS); start + windowSamples < N - 0.5 * FS; start += windowSamples) {
    const time = candidateTimeForIndex(start);
    if (Math.abs(time - EVENT_TIME) < 0.5) continue;
    let maximum = 0;
    for (let offset = 0; offset < windowSamples; offset += 1) maximum = Math.max(maximum, networkReweighted[(start + offset) % N]);
    background.push(maximum);
  }
  const exceedances = background.filter((value) => value >= candidate.value).length;
  const empiricalP = (exceedances + 1) / (background.length + 1);
  return { results, networkSnr, networkReweighted, networkChi, candidate, rawCandidate, candidateChi, background, exceedances, empiricalP };
}

// --- the drawings ------------------------------------------------------------

const names = DETECTORS.map(({ name, color, dash }) => [name, color, dash]);
const milliseconds = (v) => `${Math.round(v * 1000)}`;

function series(values, timeAt, from, to) { // points of a series between two times, in order
  const points = [];
  for (let k = 0; k < values.length; k += 1) { const time = timeAt(k); if (time >= from && time <= to) points.push([time - EVENT_TIME, values[k]]); }
  return points.sort((a, b) => a[0] - b[0]);
}
const ceiling = (lists, least = 1) => Math.max(least, ...lists.flat().map(([, value]) => Math.abs(value))) * 1.05;
const trace = (c, X, Y, points, ...pen) => Ink.curve(c, points.map(([x, y]) => [X(x), Y(y)]), ...pen);

function drawData({ results: [first], candidate }) {
  const from = candidate.time - 0.32, to = candidate.time + 0.18, at = (k) => k / FS;
  const data = series(first.whiteData, at, from, to), model = series(first.aligned, at, from, to), size = ceiling([data, model]);
  const { c, X, Y, box } = Ink.axes($('data'), { x: [from - EVENT_TIME, to - EVENT_TIME], y: [-size, size], xText: milliseconds, xName: say('time (ms)', 'tempo (ms)') });
  c.globalAlpha = 0.6;
  trace(c, X, Y, data, Ink.ink, 1);
  c.globalAlpha = 1;
  trace(c, X, Y, model, Ink.red, 2);
  Ink.legend(c, box.r, 23, [[say('data, H1', 'dati, H1'), Ink.ink], [say('model', 'modello'), Ink.red]]);
}

function drawNoise({ results }) {
  const lists = results.map(({ psd }) => Array.from(psd, (value, bin) => [bin * FS / 2048, 10 * Math.log10(value)]).filter(([f]) => f >= 10 && f <= 500));
  const all = lists.flat().map(([, value]) => value), low = Math.floor(Math.min(...all) / 5) * 5, high = Math.ceil(Math.max(...all) / 5) * 5;
  const { c, X, Y, box } = Ink.axes($('noiseChart'), { x: [0, 500], y: [low, high], yName: 'dB', xName: say('frequency (Hz)', 'frequenza (Hz)') });
  lists.forEach((points, k) => trace(c, X, Y, points, DETECTORS[k].color, 1.2, DETECTORS[k].dash));
  Ink.legend(c, box.r, 23, names);
}

function drawFilter({ results }) {
  const lists = results.map(({ snr }) => series(snr, candidateTimeForIndex, EVENT_TIME - 0.3, EVENT_TIME + 0.3));
  const { c, X, Y, box } = Ink.axes($('filter'), { x: [-0.3, 0.3], y: [0, ceiling(lists)], yName: 'ρ', xText: milliseconds, xName: say('time (ms)', 'tempo (ms)') });
  lists.forEach((points, k) => trace(c, X, Y, points, DETECTORS[k].color, 1.4, DETECTORS[k].dash));
  Ink.legend(c, box.r, 23, names);
}

function drawTest({ networkChi, networkSnr, networkReweighted }) {
  const lists = [networkSnr, networkReweighted, networkChi].map((values) => series(values, candidateTimeForIndex, EVENT_TIME - 0.3, EVENT_TIME + 0.3));
  const { c, X, Y, box } = Ink.axes($('test'), { x: [-0.3, 0.3], y: [0, ceiling(lists)], xText: milliseconds, xName: say('time (ms)', 'tempo (ms)') });
  const pens = [[Ink.ink, 1, [2, 3]], [Ink.ink, 1.6, []], [Ink.red, 1.4, []]];
  lists.forEach((points, k) => trace(c, X, Y, points, ...pens[k]));
  Ink.legend(c, box.r, 23, ['ρ', 'ρ̂', 'χ²'].map((name, k) => [name, pens[k][0], pens[k][2]]));
}

function drawArrivals({ results }) {
  const { c, X, box } = Ink.axes($('arrivals'), { x: [-0.04, 0.06], y: [0, 3], yTicks: [], xText: milliseconds, xName: say('time (ms)', 'tempo (ms)') });
  results.forEach(({ detector, peak }, row) => {
    const y = box.t + (box.b - box.t) * (row + 0.5) / 3;
    c.fillStyle = detector.color;
    c.globalAlpha = 0.14;
    c.fillRect(X(detector.offset - 0.01), y - 18, X(0.02) - X(0), 36);
    c.globalAlpha = 1;
    c.textAlign = 'right';
    c.fillText(detector.name, box.l - 11, y + 5);
    const x = Math.max(box.l, Math.min(box.r, X(peak.time - EVENT_TIME)));
    c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
  });
}

function drawBackground({ background, candidate }) {
  const width = 0.5, end = Math.ceil(Math.max(candidate.value, ...background) * 1.1), counts = new Array(Math.ceil(end / width)).fill(0);
  background.forEach((value) => { counts[Math.floor(value / width)] += 1; });
  const { c, X, Y, box } = Ink.axes($('background'), { x: [0, end], y: [0, Math.max(...counts) + 1], yName: say('windows', 'finestre'), xName: say('highest ρ̂ in the window', 'massimo ρ̂ nella finestra') });
  c.fillStyle = 'rgba(24,35,95,.18)';
  counts.forEach((count, k) => { if (count) { const at = [X(k * width) + 1, Y(count), X(width) - X(0) - 2, box.b - Y(count)]; c.fillRect(...at); c.strokeRect(...at); } });
  Ink.curve(c, [[X(candidate.value), box.t], [X(candidate.value), box.b]], Ink.red, 2);
  c.fillStyle = Ink.red;
  c.textAlign = candidate.value > end / 2 ? 'right' : 'left';
  c.fillText(say('candidate', 'candidato'), X(candidate.value) + (candidate.value > end / 2 ? -9 : 9), box.t + 14);
}

let found = null;
function render() {
  if (!found) return;
  drawData(found); drawNoise(found); drawFilter(found); drawTest(found); drawArrivals(found); drawBackground(found);
}

function report() {
  const { candidate, rawCandidate, candidateChi, results, background, exceedances } = found;
  $('snr').textContent = rawCandidate.toFixed(1);
  $('chi').textContent = candidateChi.toFixed(2);
  $('rank').textContent = candidate.value.toFixed(1);
  $('when').textContent = `${((candidate.time - EVENT_TIME) * 1000).toFixed(0)} ms`;
  $('louder').textContent = `${exceedances} ${say('out of', 'su')} ${background.length}`;
  const head = [say('Detector', 'Rivelatore'), say('Expected (ms)', 'Atteso (ms)'), say('Found (ms)', 'Trovato (ms)'), 'ρ', 'χ²', 'ρ̂', say('Agrees', 'Torna')];
  $('detectors').innerHTML = `<tr>${head.map((text) => `<th scope="col">${text}</th>`).join('')}</tr>` + results.map(({ detector, peak, snr, reducedChi }) => {
    const late = (peak.time - EVENT_TIME) * 1000, agrees = Math.abs(late - detector.offset * 1000) <= 10;
    return `<tr><th scope="row">${detector.name}</th>${[detector.offset * 1000, late.toFixed(1), snr[peak.index].toFixed(1), reducedChi[peak.index].toFixed(2), peak.value.toFixed(1), agrees ? say('yes', 'sì') : 'no'].map((cell) => `<td>${cell}</td>`).join('')}</tr>`;
  }).join('');
}

// --- controls ------------------------------------------------------------------

const EXAMPLES = { // injected mass, template mass, amplitude, noise, glitch, bands
  one: [36, 36, 1.1, 0.95, false, 8],
  three: [31, 31, 0.9, 1, false, 26],
  glitch: [36, 36, 0.75, 1.15, true, 16]
};
const inputs = ['injected', 'template', 'amplitude', 'noise', 'glitch', 'bands'];
const shown = () => { for (const id of inputs.slice(0, 4)) $(`${id}Value`).textContent = $(id).value; };

let turn = 0;
async function run() {
  const mine = turn += 1;
  shown();
  $('status').textContent = say('Working it out…', 'Faccio i conti…');
  const result = await analyse({ injectionMass: Number($('injected').value), templateMass: Number($('template').value), amplitude: Number($('amplitude').value), noiseLevel: Number($('noise').value), bandCount: Number($('bands').value), glitchOn: $('glitch').checked });
  if (mine !== turn) return;
  found = result;
  $('status').textContent = '';
  report();
  render();
}

function example() {
  EXAMPLES[$('example').value].forEach((value, k) => { if (inputs[k] === 'glitch') $('glitch').checked = value; else $(inputs[k]).value = value; });
  run();
}

$('example').addEventListener('change', example);
for (const id of inputs) $(id).addEventListener('change', run);
for (const id of inputs.slice(0, 4)) $(id).addEventListener('input', shown);
addEventListener('resize', render);
example();
