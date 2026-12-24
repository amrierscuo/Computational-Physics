'use strict';

const say = (en, it) => window.CP_LANGUAGE === 'it' ? it : en;
const $ = (id) => document.getElementById(id);
const ARM_LENGTH = 4000;
const LASER_WAVELENGTH = 1064e-9;
const MAX_DISPLAY_FREQUENCY = 500;
const INSPIRAL_END = 0.78, MERGER_END = 0.86; // where the wave changes, as a share of its length

const state = {
  primes: [], bins: [], signal: new Float64Array(), spectrogram: null, psd: null,
  duration: 12, sampleRate: 4096, fftSize: 512, binSize: 256,
  signalMode: 'prime', noiseMode: 'ideal', whitened: false, elapsed: 0
};

// --- the model ---------------------------------------------------------

function buildBins() { // how far the last digits are from an even split, window by window
  state.bins = [];
  for (let start = 0; start < state.primes.length; start += state.binSize) {
    const chunk = state.primes.slice(start, start + state.binSize), counts = { 1: 0, 3: 0, 7: 0, 9: 0 };
    if (chunk.length < Math.max(16, state.binSize / 4)) continue;
    chunk.forEach((prime) => { counts[prime % 10] += 1; });
    state.bins.push({ delta: (counts[1] + counts[7] - counts[3] - counts[9]) / chunk.length, counts });
  }
}

function interpolateDelta(unitTime) {
  if (!state.bins.length) return 0;
  const position = Math.max(0, Math.min(1, unitTime)) * (state.bins.length - 1);
  const low = Math.floor(position);
  const high = Math.min(state.bins.length - 1, low + 1);
  const mix = position - low;
  return state.bins[low].delta * (1 - mix) + state.bins[high].delta * mix;
}

function maxDelta() {
  return Math.max(1e-12, ...state.bins.map((bin) => Math.abs(bin.delta)));
}

function chirpFrequency(unitTime) {
  const u = Math.max(0, Math.min(1, unitTime));
  if (u < INSPIRAL_END) {
    const x = u / INSPIRAL_END;
    const regularized = Math.pow(1 - 0.94 * x, -3 / 8);
    const start = Math.pow(1, -3 / 8);
    const end = Math.pow(0.06, -3 / 8);
    return 30 + 190 * (regularized - start) / (end - start);
  }
  if (u < MERGER_END) return 220 + 90 * (u - INSPIRAL_END) / (MERGER_END - INSPIRAL_END);
  return 250;
}

function cbcEnvelope(unitTime) {
  const u = Math.max(0, Math.min(1, unitTime));
  if (u < INSPIRAL_END) return 0.06 + 0.74 * Math.pow(u / INSPIRAL_END, 1.8);
  if (u < MERGER_END) return 0.8 + 0.2 * Math.sin((u - INSPIRAL_END) / (MERGER_END - INSPIRAL_END) * Math.PI / 2);
  return Math.exp(-(u - MERGER_END) / 0.055);
}

function seededNoise(seed) {
  let value = seed >>> 0;
  return () => {
    value = (1664525 * value + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function buildSignal() {
  const length = Math.max(state.fftSize, Math.round(state.duration * state.sampleRate));
  const signal = new Float64Array(length);
  const peak = maxDelta();
  const random = seededNoise(250114);
  let phase = 0;
  let spareGaussian = null;
  const gaussian = () => {
    if (spareGaussian !== null) {
      const value = spareGaussian;
      spareGaussian = null;
      return value;
    }
    const a = Math.max(1e-12, random());
    const b = random();
    const radius = Math.sqrt(-2 * Math.log(a));
    spareGaussian = radius * Math.sin(2 * Math.PI * b);
    return radius * Math.cos(2 * Math.PI * b);
  };
  let absolutePeak = 1e-12;
  for (let index = 0; index < length; index += 1) {
    const unitTime = index / Math.max(1, length - 1);
    const normalizedDelta = interpolateDelta(unitTime) / peak;
    const frequency = chirpFrequency(unitTime);
    phase += 2 * Math.PI * frequency / state.sampleRate;
    const carrier = cbcEnvelope(unitTime) * Math.sin(phase);
    const primeModulation = 0.3 + 0.7 * normalizedDelta;
    let sample = state.signalMode === 'prime' ? carrier * primeModulation : carrier;
    if (state.noiseMode !== 'ideal') sample += 0.16 * gaussian();
    if (state.noiseMode === 'glitch') {
      const centered = (unitTime - 0.56) / 0.009;
      const burst = Math.exp(-0.5 * centered * centered) * Math.sin(2 * Math.PI * 170 * index / state.sampleRate);
      sample += 1.15 * burst;
    }
    signal[index] = Number.isFinite(sample) ? sample : 0;
    absolutePeak = Math.max(absolutePeak, Math.abs(signal[index]));
  }
  const scale = 0.92 / absolutePeak;
  for (let index = 0; index < signal.length; index += 1) signal[index] *= scale;
  state.signal = signal;
}

function fftInPlace(real, imaginary) {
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
    const angle = -2 * Math.PI / size;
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
}

function buildSpectrogram() {
  const hop = state.fftSize / 4;
  const frameCount = Math.max(1, Math.floor((state.signal.length - state.fftSize) / hop) + 1);
  const maxBin = Math.max(1, Math.min(state.fftSize / 2, Math.floor(MAX_DISPLAY_FREQUENCY * state.fftSize / state.sampleRate)));
  const frequencyBins = maxBin + 1;
  const powers = new Float32Array(frameCount * frequencyBins);
  const psd = new Float64Array(frequencyBins);
  const windowEnergy = state.fftSize * 0.375;
  for (let frame = 0; frame < frameCount; frame += 1) {
    const real = new Float64Array(state.fftSize);
    const imaginary = new Float64Array(state.fftSize);
    const start = frame * hop;
    for (let index = 0; index < state.fftSize; index += 1) {
      const windowValue = 0.5 - 0.5 * Math.cos(2 * Math.PI * index / (state.fftSize - 1));
      real[index] = (state.signal[start + index] || 0) * windowValue;
    }
    fftInPlace(real, imaginary);
    for (let bin = 0; bin <= maxBin; bin += 1) {
      const power = Math.max(1e-20, (real[bin] * real[bin] + imaginary[bin] * imaginary[bin]) / (state.sampleRate * windowEnergy));
      powers[frame * frequencyBins + bin] = power;
      psd[bin] += power;
    }
  }
  for (let bin = 0; bin < frequencyBins; bin += 1) psd[bin] /= frameCount;
  let minimum = Infinity;
  let maximum = -Infinity;
  for (let frame = 0; frame < frameCount; frame += 1) {
    for (let bin = 0; bin < frequencyBins; bin += 1) {
      const index = frame * frequencyBins + bin;
      const displayPower = state.whitened ? powers[index] / Math.max(1e-20, psd[bin]) : powers[index];
      const db = 10 * Math.log10(Math.max(1e-20, displayPower));
      powers[index] = db;
      minimum = Math.min(minimum, db);
      maximum = Math.max(maximum, db);
    }
  }
  state.psd = psd;
  state.spectrogram = { values: powers, frameCount, frequencyBins, minimum, maximum, hop, raster: null };
}

// --- the drawings ----------------------------------------------------------

const seconds = (value) => `${value} s`;

function cursor(c, X, box) { Ink.curve(c, [[X(state.elapsed), box.t], [X(state.elapsed), box.b]], Ink.red, 1.4); }

function drawArms(h) { // h goes from -1 to 1: the drawing stretches it to be seen
  const { c, w, h: tall } = Ink.sheet($('arms')), x0 = w / 2, y0 = tall / 2 + 35, sx = 1 + h * 0.09, sy = 1 - h * 0.09;
  const place = (x, y) => [x0 + x * sx, y0 + y * sy], arm = Math.min(w, tall) * 0.4, half = Math.min(245, Math.floor((w / 2 - 14) / 35 / 1.09) * 35);
  c.globalAlpha = 0.35;
  for (let k = -half; k <= half; k += 35) {
    Ink.curve(c, [place(-half, k), place(half, k)], Ink.green, 1);
    Ink.curve(c, [place(k, -Math.min(half, 245)), place(k, Math.min(half, 210))], Ink.green, 1);
  }
  c.globalAlpha = 1;
  const right = place(arm, 0), top = place(0, -arm);
  Ink.curve(c, [[x0, y0], right], Ink.ink, 2);
  Ink.curve(c, [[x0, y0], top], Ink.ink, 2);
  Ink.curve(c, [[x0 - arm * 0.45, y0], [x0, y0], [x0, y0 + arm * 0.3]], Ink.ink, 1.2, [6, 4]);
  Ink.curve(c, [[x0 - 11, y0 + 11], [x0 + 11, y0 - 11]], Ink.ink, 3);
  Ink.curve(c, [[right[0], y0 - 18], [right[0], y0 + 18]], Ink.ink, 5);
  Ink.curve(c, [[x0 - 18, top[1]], [x0 + 18, top[1]]], Ink.ink, 5);
  c.textAlign = 'center';
  c.fillText(say('laser', 'laser'), x0 - arm * 0.45, y0 - 11);
  c.fillText(say('photodiode', 'fotodiodo'), x0, y0 + arm * 0.3 + 20);
  c.textAlign = 'left';
  c.fillText(say('mirror', 'specchio'), x0 + 25, top[1] + 5);
}

function drawSpectrogram() {
  const spec = state.spectrogram;
  const { c, X, Y, box } = Ink.axes($('spectrogram'), { x: [0, state.duration], y: [0, MAX_DISPLAY_FREQUENCY], xText: seconds, yName: say('frequency (Hz)', 'frequenza (Hz)'), xName: say('time', 'tempo') });
  if (!spec.raster) {
    const raster = document.createElement('canvas');
    raster.width = spec.frameCount;
    raster.height = spec.frequencyBins;
    const pen = raster.getContext('2d'), image = pen.createImageData(raster.width, raster.height), span = Math.max(1, spec.maximum - spec.minimum);
    for (let frame = 0; frame < spec.frameCount; frame += 1) for (let bin = 0; bin < spec.frequencyBins; bin += 1) {
      const level = Math.max(0, (spec.values[frame * spec.frequencyBins + bin] - spec.minimum) / span) ** 1.9; // darker ink, more power
      image.data.set([24, 35, 95, 255 * level], ((spec.frequencyBins - 1 - bin) * spec.frameCount + frame) * 4);
    }
    pen.putImageData(image, 0, 0);
    spec.raster = raster;
  }
  c.drawImage(spec.raster, box.l + 1, box.t, box.r - box.l, box.b - box.t);
  cursor(c, X, box);
}

function drawPrimes() {
  const peak = Math.ceil(maxDelta() * 20) / 20;
  const { c, X, Y, box } = Ink.axes($('primes'), { x: [0, state.duration], y: [-peak, peak], xText: seconds, yText: (v) => v.toFixed(2), yName: say('(1 and 7) − (3 and 9)', '(1 e 7) − (3 e 9)'), xName: say('time', 'tempo') });
  Ink.curve(c, [[box.l, Y(0)], [box.r, Y(0)]], Ink.ink, 1, [5, 5]);
  Ink.curve(c, state.bins.map((bin, k) => [X(k / (state.bins.length - 1) * state.duration), Y(bin.delta)]));
  cursor(c, X, box);
}

function drawSpectrum() {
  const level = Array.from(state.psd, (value) => 10 * Math.log10(Math.max(1e-20, value))), low = Math.floor(Math.min(...level) / 10) * 10, high = Math.ceil(Math.max(...level) / 10) * 10;
  const { c, X, Y } = Ink.axes($('psd'), { x: [0, MAX_DISPLAY_FREQUENCY], y: [low, high], yName: say('power (dB)', 'potenza (dB)'), xName: say('frequency (Hz)', 'frequenza (Hz)') });
  Ink.curve(c, level.map((value, bin) => [X(bin * state.sampleRate / state.fftSize), Y(value)]));
}

function draw() {
  const unit = Math.min(1, state.elapsed / state.duration), delta = interpolateDelta(unit), h = delta / maxDelta();
  const bin = state.bins[Math.round(unit * (state.bins.length - 1))], total = Object.values(bin.counts).reduce((sum, value) => sum + value, 0);
  drawArms(h);
  drawSpectrogram();
  drawPrimes();
  $('time').textContent = `${state.elapsed.toFixed(1)} s`;
  $('stretch').textContent = `${h < 0 ? '−' : ''}${Math.abs(h).toFixed(2)}`;
  $('light').textContent = `${(4 * Math.PI * ARM_LENGTH / LASER_WAVELENGTH * Math.abs(h) * 1e-21 * 1e11).toFixed(2)}`;
  $('pitch').textContent = `${chirpFrequency(unit).toFixed(0)} Hz`;
  $('phase').textContent = unit < INSPIRAL_END ? say('spiralling in', 'spirale') : unit < MERGER_END ? say('merging', 'fusione') : say('ringing down', 'smorzamento');
  $('shares').textContent = [1, 3, 7, 9].map((digit) => `${digit}: ${(bin.counts[digit] / total * 100).toFixed(1)}%`).join(', ');
}

function rebuild() {
  buildBins();
  buildSignal();
  buildSpectrogram();
  state.elapsed = Math.min(state.elapsed, state.duration);
  $('sampling').textContent = `${say('Highest frequency', 'Frequenza massima')} ${state.sampleRate / 2} Hz, ${say('steps of', 'passi di')} ${state.sampleRate / state.fftSize} Hz ${say('and', 'e')} ${(state.fftSize / 4 / state.sampleRate * 1000).toFixed(1)} ms.`;
  drawSpectrum();
  draw();
  if (audio.on) startSound();
}

// --- time and sound ----------------------------------------------------------

let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, before = 0;
const audio = { on: false, context: null, gain: null, source: null };

function stopSound() {
  if (audio.source) { audio.source.stop(); audio.source.disconnect(); audio.source = null; }
}

function startSound() {
  stopSound();
  if (!audio.on || !playing) return;
  const buffer = audio.context.createBuffer(1, state.signal.length, state.sampleRate);
  buffer.copyToChannel(Float32Array.from(state.signal), 0);
  audio.source = Object.assign(audio.context.createBufferSource(), { buffer, loop: true });
  audio.source.connect(audio.gain);
  audio.source.start(0, Math.min(state.elapsed, state.duration - 0.001));
}

function animate(now) {
  requestAnimationFrame(animate);
  const passed = Math.min(100, now - before) / 1000;
  before = now;
  if (!playing || document.hidden) return;
  state.elapsed = (state.elapsed + passed) % state.duration;
  draw();
}

$('play').addEventListener('click', () => {
  playing = !playing;
  $('play').textContent = playing ? say('Stop', 'Ferma') : say('Go on', 'Riprendi');
  if (playing) startSound(); else stopSound();
});
$('sound').addEventListener('click', async () => {
  audio.on = !audio.on;
  $('sound').textContent = audio.on ? say('Turn the sound off', 'Spegni il suono') : say('Listen', 'Ascolta');
  if (!audio.on) { stopSound(); return; }
  if (!audio.context) {
    audio.context = new AudioContext();
    audio.gain = audio.context.createGain();
    audio.gain.gain.value = 0.13;
    audio.gain.connect(audio.context.destination);
  }
  await audio.context.resume();
  startSound();
});
$('whiten').addEventListener('change', () => { state.whitened = $('whiten').checked; buildSpectrogram(); draw(); });
for (const [id, name] of [['rate', 'sampleRate'], ['fft', 'fftSize'], ['window', 'binSize'], ['duration', 'duration']]) {
  $(id).addEventListener('change', () => { state[name] = Number($(id).value); rebuild(); });
}
for (const [id, name] of [['signal', 'signalMode'], ['noise', 'noiseMode']]) $(id).addEventListener('change', () => { state[name] = $(id).value; rebuild(); });
$('duration').addEventListener('input', () => { $('length').textContent = `${$('duration').value} s`; });
addEventListener('pagehide', stopSound);

PrimeArchive.open().then((archive) => {
  state.primes = archive.primes;
  rebuild();
  addEventListener('resize', () => { drawSpectrum(); draw(); });
  if (!playing) $('play').textContent = say('Go on', 'Riprendi');
  requestAnimationFrame(animate);
}).catch(() => { $('sampling').textContent = say('The list of primes could not load.', 'L\'elenco dei primi non si è caricato.'); });
