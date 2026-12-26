// The first page of this site, 1 December 2024: a camera that chooses its own road.
// "the code choose the first point that surpass limit iteration>maxIterations/2"
const maxIterations = 500, zoomFactor = 1.05;
let scale, centerX, centerY, last = false;
const start = w => { scale = 300 * w / 1280; centerX = -0.743643887037158704752191506114774; centerY = 0.131825904205311970493132056385139 };
const colours = new Uint8ClampedArray(4 * (maxIterations + 1));
for (let i = 0; i < maxIterations; i++) { const t = Math.sqrt(i / maxIterations); colours.set([9 * (1 - t) * t * t * t * 255, 15 * (1 - t) * (1 - t) * t * t * 255, 8.5 * (1 - t) * (1 - t) * (1 - t) * t * 255, 255], 4 * i) }
colours[4 * maxIterations + 3] = 255;
onmessage = ({ data: { w, h, restart, fall } }) => {
  if (restart || !scale || scale > 4e14) start(w); last = fall;
  const p = new Uint8ClampedArray(4 * w * h); let found = false, fx = centerX, fy = centerY;
  for (let py = 0, k = 0; py < h; py++) { const y0 = (py - h / 2) / scale + centerY;
    for (let px = 0; px < w; px++, k += 4) { const x0 = (px - w / 2) / scale + centerX; let i = 0;
      const q = (x0 - .25) * (x0 - .25) + y0 * y0;
      if (q * (q + x0 - .25) <= .25 * y0 * y0 || (x0 + 1) * (x0 + 1) + y0 * y0 <= .0625) i = maxIterations;   // surely inside: no need to count
      else { let x = 0, y = 0, a = 0, b = 0; while (a + b <= 4 && i < maxIterations) { y = 2 * x * y + y0; x = a - b + x0; a = x * x; b = y * y; i++ } }
      p[k] = colours[4 * i]; p[k + 1] = colours[4 * i + 1]; p[k + 2] = colours[4 * i + 2]; p[k + 3] = 255;
      if (i < maxIterations && i > maxIterations / 2 && (last || !found)) { fx = x0; fy = y0; found = true } } }
  if (found) { centerX = fx; centerY = fy }
  const shown = scale * 1280 / w; scale *= zoomFactor; postMessage({ p, w, h, shown }, [p.buffer]);
};
