// The page falls into the Mandelbrot set by itself.
// It is the loop of the first version (December 2024): draw the picture, look on it for the first point that needs more than half
// of the steps, move the centre there, zoom a little, draw again. Reading the screen from the top it climbs to the highest thorns;
// MandelbordSet1 reads it from the bottom and falls to the lowest ones.
// After 1 / 10^12 the first version faded away: every point needed more than half of the steps, then the 16 digits of the numbers were over.
// Here the steps begin to be counted later and the centre has 300 digits, so the fall goes on. The picture is shared between the processors.
(() => {
  const canvas = document.getElementById("mandelbrot");
  const ctx = canvas.getContext("2d");
  const metric = document.getElementById("metric");
  const page = document.currentScript.dataset;

  // Initial zoom parameters
  const startScale = +page.scale;
  const startX = -0.743643887037158704752191506114774; // Start at Seahorse Valley
  const startY = 0.131825904205311970493132056385139;

  const maxIterations = +page.steps; // Increase for more detail
  const zoomFactor = +page.zoom; // Adjust zoom speed
  const pace = 70; // milliseconds for one zoomFactor
  const surface = 1e13; // deeper than this the 16 digits of the numbers are too few
  const bottom = 1e290; // the 300 digits are over: start again
  const SIDE = 64; // the picture is cut in square tiles

  // A number with 300 digits is kept as a whole number, to be divided by 2^1020
  const toBig = number => BigInt(Math.round(number * 2 ** 1020));
  const toNumber = big => Number(big) * 2 ** -1020;

  // ---- A share of the picture: every processor runs this ----
  const work = () => {
    let palette, reference;

    // Steps of a point, as in the first version
    const plain = (x0, y0, max) => {
      let x = 0, y = 0, iteration = 0;
      while (x * x + y * y <= 4 && iteration < max) {
        const xtemp = x * x - y * y + x0;
        y = 2 * x * y + y0;
        x = xtemp;
        iteration++;
      }
      return iteration;
    };

    // Deep down 16 digits are too few for a point, but they are enough for its distance from another point.
    // So one point, the reference, is followed with all the digits, and the others start as distances from it.
    const follow = ({ id, x: x0, y: y0 }, max) => {
      if (!reference || reference.id !== id) reference = { id, x: 0n, y: 0n, X: [], Y: [], out: false };
      const r = reference;
      while (!r.out && r.X.length <= max) {
        const x = toNumber(r.x), y = toNumber(r.y);
        r.X.push(x);
        r.Y.push(y);
        r.out = x * x + y * y > 4;
        const xtemp = ((r.x * r.x - r.y * r.y) >> 1020n) + x0;
        r.y = ((r.x * r.y) >> 1019n) + y0;
        r.x = xtemp;
      }
    };

    // As long as the distance d is tiny its square does not count, and many steps together are only one: d becomes a d + b c.
    // A jump of 2^k steps is made of two jumps of 2^(k-1), and it is good up to the distance r.
    const findJumps = farthest => {
      const { X, Y } = reference, n = X.length - 1;
      const empty = size => ({ ar: new Float64Array(size), ai: new Float64Array(size), br: new Float64Array(size), bi: new Float64Array(size), r: new Float64Array(size) });
      let short = empty(n);
      for (let i = 0; i < n; i++) {
        short.ar[i] = 2 * X[i];
        short.ai[i] = 2 * Y[i];
        short.br[i] = 1;
        if (X[i + 1] ** 2 + Y[i + 1] ** 2 < 3.99) short.r[i] = 2 ** -24 * Math.hypot(X[i], Y[i]); // never jump over the way out
      }
      reference.jumps = [short];
      while (short.r.length > 1) {
        const { ar, ai, br, bi, r } = short, long = empty(r.length >> 1);
        for (let i = 0; i < long.r.length; i++) {
          const p = 2 * i, q = p + 1; // first p, then q
          long.ar[i] = ar[q] * ar[p] - ai[q] * ai[p];
          long.ai[i] = ar[q] * ai[p] + ai[q] * ar[p];
          long.br[i] = ar[q] * br[p] - ai[q] * bi[p] + br[q];
          long.bi[i] = ar[q] * bi[p] + ai[q] * br[p] + bi[q];
          long.r[i] = Math.max(0, Math.min(r[p], (r[q] - Math.hypot(br[p], bi[p]) * farthest) / Math.hypot(ar[p], ai[p]))) || 0;
        }
        reference.jumps.push(short = long);
      }
    };

    // Steps of the point at the distance (x0, y0) from the reference
    const count = (x0, y0, max) => {
      const { X, Y, jumps } = reference, end = X.length - 1, near = jumps[0].r;
      const centerX = X[1] + x0, centerY = Y[1] + y0;
      let x = 0, y = 0, m = 0, iteration = 0; // (x, y) is how far it is from the place of the reference after m steps
      while (iteration < max) {
        const d = Math.abs(x) + Math.abs(y);
        let k = d < near[m] ? Math.min(31 - Math.clz32(m & -m), jumps.length - 1) : 0; // the longest jump that starts from m
        while (k > 0 && !(m + (1 << k) < end && iteration + (1 << k) < max && d < jumps[k].r[m >> k])) k--;
        if (k > 0) {
          const { ar, ai, br, bi } = jumps[k], i = m >> k;
          const xtemp = ar[i] * x - ai[i] * y + br[i] * x0 - bi[i] * y0;
          y = ar[i] * y + ai[i] * x + br[i] * y0 + bi[i] * x0;
          x = xtemp;
        } else {
          const a = 2 * X[m] + x, b = 2 * Y[m] + y;
          const xtemp = a * x - b * y + x0;
          y = a * y + b * x + y0;
          x = xtemp;
        }
        m += 1 << k;
        iteration += 1 << k;

        let zx = X[m] + x, zy = Y[m] + y, z2 = zx * zx + zy * zy;
        const d2 = x * x + y * y, far = d2 > 1e-15;
        while (far && z2 > 1e-4 && z2 <= 4 && iteration < max) { // far from the reference: the loop of the first version goes on from here
          const xtemp = zx * zx - zy * zy + centerX;
          zy = 2 * zx * zy + centerY;
          zx = xtemp;
          z2 = zx * zx + zy * zy;
          iteration++;
        }
        if (z2 > 4) return iteration;
        if (far || z2 < d2 || m === end) { x = zx; y = zy; m = 0; } // from here the start of the reference is nearer
      }
      return max;
    };

    // Get smooth color gradient
    const getColor = (iteration, maxIterations) => {
      const t = Math.sqrt(iteration / maxIterations);
      const r = Math.floor(9 * (1 - t) * t * t * t * 255);
      const g = Math.floor(15 * (1 - t) * (1 - t) * t * t * 255);
      const b = Math.floor(8.5 * (1 - t) * (1 - t) * (1 - t) * t * 255);
      return 0xff000000 | b << 16 | g << 8 | r;
    };

    onmessage = ({ data: job }) => {
      const { width, height, scale, deep, base, maxIterations } = job, max = base + maxIterations;
      if (!palette) palette = Uint32Array.from({ length: maxIterations + 1 }, (_, i) => getColor(i, maxIterations)); // the last one is black
      if (deep) {
        follow(job.reference, max);
        findJumps(Math.hypot(Math.abs(job.x) + width / 2 / scale, Math.abs(job.y) + height / 2 / scale));
      }

      const across = Math.ceil(width / SIDE), all = across * Math.ceil(height / SIDE), tiles = [];
      const line = SIDE + 1, steps = new Int32Array(line * line);
      let found = Infinity, nearest = Infinity, most = 0, least = max;
      for (let tile = job.tile; tile < all; tile += job.painters) {
        const left = tile % across * SIDE, top = Math.floor(tile / across) * SIDE;
        steps.fill(-1);
        const point = (x, y) => {
          const i = y * line + x;
          if (steps[i] < 0) {
            const dx = (left + x - width / 2) / scale, dy = (top + y - height / 2) / scale;
            steps[i] = deep ? count(dx + job.x, dy + job.y, max) : plain(dx + job.centerX, dy + job.centerY, max);
          }
          return steps[i];
        };
        // Deep points cost more: a square with the same number at the corners and in the middle is full of it, the others are cut in four
        const split = (x, y, side) => {
          const a = point(x, y), half = side / 2;
          if (a === point(x + side, y) && a === point(x, y + side) && a === point(x + side, y + side) && a === point(x + half, y + half)) {
            for (let j = y; j < y + side; j++) for (let i = j * line + x; i < j * line + x + side; i++) if (steps[i] < 0) steps[i] = a;
          } else if (half > 1) {
            split(x, y, half); split(x + half, y, half); split(x, y + half, half); split(x + half, y + half, half);
          }
        };
        if (deep) for (let y = 0; y < SIDE; y += 8) for (let x = 0; x < SIDE; x += 8) split(x, y, 8);

        const pixels = new Uint32Array(SIDE * SIDE);
        for (let y = 0; y < SIDE && top + y < height; y++) {
          for (let x = 0; x < SIDE && left + x < width; x++) {
            const iteration = point(x, y), inside = iteration === max;
            pixels[y * SIDE + x] = palette[inside ? maxIterations : Math.max(0, iteration - base)]; // Black for points inside the set
            if (inside) continue;
            // Track interesting region (boundary), the code choose the first point that surpass limit iteration>maxIterations/2
            // If an interesting point is found (iteration > threshold), save its coordinates.
            let order = (top + y) * width + left + x;
            if (job.fromBottom) order = width * height - 1 - order;
            if (iteration > base + maxIterations / 2 && order < found) found = order;
            if (iteration > most) { most = iteration; nearest = order; }
            if (iteration < least) least = iteration;
          }
        }
        tiles.push({ left, top, pixels });
      }
      postMessage({ tiles, found, nearest, most, least }, tiles.map(({ pixels }) => pixels.buffer));
    };
  };

  // ---- The page ----
  const url = URL.createObjectURL(new Blob([`const SIDE = ${SIDE}, toNumber = ${toNumber}; (${work})();`], { type: "text/javascript" }));
  const processors = Math.min(8, Math.ceil((navigator.hardwareConcurrency || 4) / 2)); // half of them, the rest stays free
  const painters = Array.from({ length: processors }, () => new Worker(url));

  let width, height, ratio; // size of the window, points of the screen for each of its points
  let quality, finest; // the same for the pictures: now, and at best
  let place; // the next picture: centre (x, y), scale, steps not counted (base), steps of the emptiest point so far (deepest)
  let job = null, parts = [], reference = null, references = 0; // the picture that is being drawn, one at a time
  let ready = [], shown = null, scale = startScale; // the pictures already drawn, the one on the screen, its scale now
  let asked = 0, took = 60; // milliseconds for one picture
  const spare = []; // canvases to be used again

  // Set canvas size
  const setSize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    quality = finest = Math.min(ratio, Math.sqrt(2.2e6 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  // Render Mandelbrot set
  const drawMandelbrot = () => {
    if (job || ready.length > 2 || document.hidden) return;
    let x = 0, y = 0; // how far the centre is from the reference
    if (reference) { x = toNumber(place.x - reference.x); y = toNumber(place.y - reference.y); }
    if (!reference || Math.hypot(x, y) * place.scale > 3 * width) { reference = { id: ++references, x: place.x, y: place.y }; x = y = 0; }
    job = {
      width: Math.max(1, Math.round(width * quality)), height: Math.max(1, Math.round(height * quality)), scale: place.scale * quality, quality, deep: place.scale * quality > surface,
      centerX: toNumber(place.x), centerY: toNumber(place.y), reference, x, y,
      base: place.base, maxIterations, fromBottom: page.choose === "last", painters: painters.length,
    };
    painters.forEach((painter, tile) => painter.postMessage({ ...job, tile }));
    asked = performance.now();
  };

  const drawn = ({ data }) => {
    parts.push(data);
    if (parts.length < painters.length) return;
    if (!job.old) {
      const picture = spare.pop() || document.createElement("canvas");
      if (picture.width !== job.width || picture.height !== job.height) { picture.width = job.width; picture.height = job.height; }
      const g = picture.getContext("2d");
      for (const { tiles } of parts) for (const { left, top, pixels } of tiles) g.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), SIDE, SIDE), left, top);
      ready.push({ picture, place, quality: job.quality });
      place = next();
    }
    took += (Math.min(5000, performance.now() - asked) - took) * .2; // the computer may have slept in the meantime
    if (took > 140 && quality > .6) { quality *= .85; took *= .72; } // too slow: fewer points
    else if (took < 60 && quality < finest) { quality = Math.min(finest, quality / .85); took /= .72; }
    job = null;
    parts = [];
    drawMandelbrot();
  };
  for (const painter of painters) painter.onmessage = drawn;

  // The deeper, the more steps even the emptiest point needs, and the sky goes from night to turquoise: there the first version faded away.
  // Here the first steps are not counted any more, the night comes back, and so on.
  const dusk = .17 * maxIterations, night = .02 * maxIterations;
  const sky = steps => steps < dusk ? steps : night + Math.abs((steps - dusk) % (2 * (dusk - night)) - (dusk - night));

  // After processing all pixels, update the center to zoom in on the interesting region.
  const next = () => {
    let { x, y, base, deepest } = place;
    let found = Math.min(...parts.map(part => part.found));
    if (found === Infinity && base) found = parts.reduce((a, b) => b.most > a.most ? b : a).nearest; // nothing over the limit: the point that comes nearest
    if (found < Infinity) {
      if (job.fromBottom) found = job.width * job.height - 1 - found;
      const dx = (found % job.width - job.width / 2) / job.scale, dy = (Math.floor(found / job.width) - job.height / 2) / job.scale;
      x = job.deep ? x + toBig(dx) : toBig(dx + job.centerX); // Move center to focus on the boundary
      y = job.deep ? y + toBig(dy) : toBig(dy + job.centerY);
    }
    deepest = Math.max(deepest, Math.min(...parts.map(part => part.least)));
    base += Math.max(0, Math.ceil((deepest - sky(deepest) - base) / 30)); // little by little
    return { x, y, scale: place.scale * zoomFactor, base, deepest }; // Increase zoom level
  };

  // Automated zoom, continuous between two pictures
  let before = 0;
  const automateZoom = now => {
    const ms = Math.min(100, now - before);
    before = now;
    if (shown) scale = Math.min(scale * zoomFactor ** (ms / Math.max(pace, took * 1.1)), shown.place.scale * zoomFactor); // a slow computer falls more slowly
    while (ready.length && (!shown || ready[0].place.scale <= scale * 1.0001)) {
      if (shown) spare.push(shown.picture);
      shown = ready.shift();
      scale = Math.max(scale, shown.place.scale);
    }
    if (shown) {
      const k = scale / shown.place.scale * ratio / shown.quality, w = shown.picture.width * k, h = shown.picture.height * k;
      ctx.drawImage(shown.picture, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    }

    // Update resolution metric
    metric.childNodes[0].textContent = `Resolution: 1 / ${scale < 1e5 ? Math.round(scale) : scale.toExponential(3).replace("+", "")}`;

    if (scale > bottom) begin();
    drawMandelbrot();
    requestAnimationFrame(automateZoom);
  };

  // Forget the pictures not yet shown and go on from here
  const goOnFrom = here => {
    spare.push(...ready.map(({ picture }) => picture));
    ready = [];
    if (job) job.old = true;
    place = here;
  };

  const begin = () => {
    shown = reference = null;
    scale = startScale;
    goOnFrom({ x: toBig(startX), y: toBig(startY), scale, base: 0, deepest: 0 });
  };

  window.addEventListener("resize", () => {
    setSize();
    goOnFrom(shown ? shown.place : place);
  });

  // Initial draw and start zoom
  setSize();
  begin();
  requestAnimationFrame(automateZoom);
})();
