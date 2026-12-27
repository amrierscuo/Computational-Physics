(async () => {
  "use strict";

  const canvas = document.getElementById("fractalCanvas");
  const panel = document.getElementById("renderPanel");
  const fallback = document.getElementById("fallbackMessage");
  const options = { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" };
  const modern = canvas.getContext("webgl2", options);
  const gl = modern || canvas.getContext("webgl", options);

  function stayStill() {
    const still = document.getElementById("still");
    still.src = "glass/still.webp";
    still.hidden = fallback.hidden = false;
    canvas.hidden = true;
    document.body.classList.add("quiet");
    for (const id of ["works", "log", "copyLink", "sound", "hands", "digits"]) document.getElementById(id).hidden = true;
  }

  if (!gl) {
    stayStill();
    return;
  }

  const widest = 4;
  const deep = 0.01; // below this width the 32 bits of the graphics card are helped by an exact orbit
  const deepest = modern ? 1e-30 : 1e-4; // without WebGL 2 there is no exact orbit: stop before the picture breaks into blocks
  const mostSteps = 32768;
  const orbitWidth = 1024;
  const probeWidth = 161; // odd: one of its points is the center

  // The center has 48 digits: a whole number, to be divided by 2^160
  const toBig = number => BigInt(Math.round(number * 2 ** 160));
  const toNumber = big => Number(big) * 2 ** -160;

  function parseBig(text) {
    const parts = /^([+-]?)(\d{1,3})(?:\.(\d{0,60}))?(?:e([+-]?\d{1,2}))?$/i.exec(text.trim());
    if (!parts) return null;
    const [, sign, whole, decimals = "", exponent = "0"] = parts;
    const power = Number(exponent) - decimals.length;
    let big = BigInt(whole + decimals) << 160n;
    big = power < 0 ? big / 10n ** BigInt(-power) : big * 10n ** BigInt(power);
    return sign === "-" ? -big : big;
  }

  function formatBig(big, digits) {
    const scaled = ((big < 0n ? -big : big) * 10n ** BigInt(digits) + (1n << 159n)) >> 160n;
    const text = String(scaled).padStart(digits + 1, "0");
    return `${big < 0n && scaled ? "-" : ""}${text.slice(0, -digits)}.${text.slice(-digits)}`;
  }

  // ---- Shaders ----
  const vertexSource = `
    in vec2 a_position;
    void main() {
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  // Steps of one pixel with the numbers of the graphics card
  const plainSteps = `
      for (int i = 0; i < ${mostSteps}; i++) {
        if (steps >= u_iterations) break;
        z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
        steps++;
        magnitude = dot(z, z);
        if (magnitude > 256.0) break;
      }
  `;

  // Deep down 32 bits are too few for a pixel, but enough for its distance from another point. One point, the reference, is
  // followed with all the digits; here c and d are distances from it, and z is where the orbit of the pixel is.
  const deepSteps = `
      vec2 d = vec2(0.0);
      vec2 reference = vec2(0.0);
      int m = 0;
      while (steps < u_iterations) {
        vec2 a = 2.0 * reference + d;
        d = vec2(a.x * d.x - a.y * d.y, a.x * d.y + a.y * d.x) + c;
        steps++;
        m++;
        reference = texelFetch(u_orbit, ivec2(m % ${orbitWidth}, m / ${orbitWidth}), 0).xy;
        z = reference + d;
        magnitude = dot(z, z);
        if (magnitude > 256.0) break;
        if (m == u_last || max(abs(z.x), abs(z.y)) < max(abs(d.x), abs(d.y))) {
          d = z; // from here the start of the reference is nearer
          reference = vec2(0.0);
          m = 0;
        }
      }
  `;

  const escapeSource = steps => `
    uniform vec2 u_resolution;
    uniform vec2 u_center;
    uniform float u_span;
    uniform int u_iterations;
    uniform int u_palette;
    uniform float u_first;
    uniform sampler2D u_colours;
    ${steps === deepSteps ? "uniform highp sampler2D u_orbit; uniform int u_last;" : ""}

    vec3 palette(float t) {
      if (u_palette > 1) { // from the first steps of the view to the last
        t = sqrt(clamp((t - u_first) / (float(u_iterations) - u_first), 0.0, 1.0));
        float s = 1.0 - t;
        if (u_palette == 2) return min(vec3(9.0 * s * t * t * t, 15.0 * s * s * t * t, 8.5 * s * s * s * t), 1.0); // December 2024
        return vec3(1.0 - smoothstep(0.0, 0.72, t));
      }
      // steel and soap film: along the row of colours and back
      t = abs(2.0 * fract(t * (u_palette == 0 ? 0.021 : 0.0125) + (u_palette == 0 ? 0.03 : 0.5)) - 1.0);
      return texture(u_colours, vec2((0.5 + 63.0 * t) / 64.0, u_palette == 0 ? 0.25 : 0.75)).rgb;
    }

    void main() {
      vec2 offset = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / u_resolution.x;
      vec2 c = u_center + offset * u_span;
      vec2 z = vec2(0.0);
      float magnitude = 0.0;
      int steps = 0;
      ${steps}
      bool escaped = magnitude > 256.0;

      if (u_palette < 0) { // the steps themselves, to be read back
        float n = float(steps);
        color = vec4(mod(n, 256.0) / 255.0, floor(n / 256.0) / 255.0, escaped ? 1.0 : 0.0, 1.0);
      } else if (!escaped) {
        color = vec4(0.008, 0.010, 0.018, 1.0);
      } else {
        color = vec4(palette(float(steps) - log2(log2(sqrt(magnitude)))), 1.0);
      }
    }
  `;

  // The last finished picture, moved and scaled to the view of this moment
  const showSource = `
    uniform vec2 u_resolution;
    uniform vec2 u_shift;
    uniform float u_scale;
    uniform sampler2D u_picture;
    void main() {
      vec2 p = (gl_FragCoord.xy / u_resolution - 0.5) * u_scale + u_shift + 0.5;
      bool outside = p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0;
      color = outside ? vec4(0.008, 0.010, 0.018, 1.0) : texture(u_picture, p);
    }
  `;

  function compileShader(type, source) {
    const old = type === gl.VERTEX_SHADER ? "#define in attribute\n" : "precision highp float;\nprecision highp int;\n#define color gl_FragColor\n#define texture texture2D\n";
    const now = `#version 300 es\n${type === gl.VERTEX_SHADER ? "" : "precision highp float;\nprecision highp int;\nout vec4 color;\n"}`;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, (modern ? now : old) + source);
    gl.compileShader(shader);
    return shader;
  }

  function createProgram(source) {
    const program = gl.createProgram();
    gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, source));
    gl.bindAttribLocation(program, 0, "a_position");
    gl.linkProgram(program);
    return program;
  }

  async function finishProgram(program) {
    while (beside && !gl.isContextLost() && !gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR)) await new Promise(ready => setTimeout(ready, 15));
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "Shader compilation failed");
    const names = ["resolution", "center", "span", "iterations", "palette", "last", "shift", "scale", "first", "colours"];
    return { program, ...Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, `u_${name}`)])) };
  }

  const beside = gl.getExtension("KHR_parallel_shader_compile");
  let plainProgram, deepProgram, showProgram;
  try {
    const started = [escapeSource(plainSteps), showSource, ...modern ? [escapeSource(deepSteps)] : []].map(createProgram);
    [plainProgram, showProgram, deepProgram] = await Promise.all(started.map(finishProgram));
  } catch (error) {
    console.error(error);
    stayStill();
    return;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function createTexture(filter) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, filter);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
    return texture;
  }

  // Two rows of colours: a bar of tempered steel, measured from one end to the other; a film of water in daylight, from 0 to 1100 nm, computed
  const colours = ("7d614983664e8a6b528d6f5496765a98795b9d7d5fa58565a88a66aa8964ae8f67b39365b7976abe9d6fc2a26dc7a66fcda86ed1ac6dd4ad6cd7ad67dcae69e4b971ebbe71eec072f2c272f2c06ff5c16df6bf69f9bf66f9ba65f5ae5ff3a863f0a369e8976cdf8d71d2857ac88083bc8090ad82999587af7c86bd6889c95592d64698dd3b9fe238a8e733ace639b3e93db9e945bae648b8df53b9d95ab9d45eb6d065b6cb67b3c46aaebe6da9b56da3ae6e9ba36c9599698e9468888a658182"
    + "000000414e5e7c8fa8acc2dcd1e6f9ebfafffcffeffff6c8fcdd89ebb42bce7a00a227795f00be0062ea00a3ff00d2fe7ff1e7bbffbae7ff77ffed13ffcb33ff9a88ff5bc5d91aeb984afc008af800bde000e1b600f58086fa55d0f066fed798ffb4c5ff8be2ff6aefec68e9b686d460abb500ca9400df8300e88e72e7abb8dbc6e4c8d8feb1deff9dd7ff92c7ed95b2cea2a2a5b49e78c4a853d0b953d6c875d6d09dd0d1bfc7c9d8bbbde7b0b1eda9abe9a7acdcabb5c9b3bfb1bcc79ac5cb").match(/../g).map(pair => parseInt(pair, 16));
  gl.activeTexture(gl.TEXTURE1);
  createTexture(gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 64, 2, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(colours));
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.activeTexture(gl.TEXTURE0);

  // A place to draw on, out of sight
  function createPicture() {
    return { texture: createTexture(gl.LINEAR), frame: gl.createFramebuffer(), width: 0, height: 0, version: -1 };
  }

  function drawOn(picture, width, height) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, picture.frame);
    if (picture.width !== width || picture.height !== height) {
      gl.bindTexture(gl.TEXTURE_2D, picture.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture.texture, 0);
      picture.width = width;
      picture.height = height;
    }
    gl.viewport(0, 0, width, height);
  }

  // ---- The view ----
  const presets = {
    overview: { x: "-0.5", y: "0", span: 3.2, iterations: 320 },
    seahorse: { x: "-0.743643887", y: "0.131825904", span: 0.018, iterations: 460 },
    elephant: { x: "0.285", y: "0.01", span: 0.16, iterations: 420 },
    spiral: { x: "-0.776680", y: "0.136640", span: 0.012, iterations: 560 },
    needle: { x: "-1.749420", y: "0", span: 0.018, iterations: 600 }
  };
  const state = {
    x: parseBig(presets.overview.x),
    y: parseBig(presets.overview.y),
    span: presets.overview.span,
    iterations: presets.overview.iterations,
    least: 0, // steps that every point of the view needs: the iterations are counted from here
    palette: 0,
    pointer: { x: 0, y: 0 }, // from the center, in widths of the view
    auto: false,
    target: null,
    blind: false, // nothing to follow in this view: all black, or all of one color
    jumped: true, // the last picture is of another place
    version: 0, // grows at every change
    dirty: true, // the screen is to be drawn again
    changed: 0,
    lastFrame: performance.now()
  };

  const elements = {
    places: [...document.querySelectorAll("[data-preset]")],
    iterations: document.getElementById("iterations"),
    iterationValue: document.getElementById("iterationValue"),
    inks: [...document.querySelectorAll("[data-palette]")],
    autoDive: document.getElementById("autoDive"),
    zoomValue: document.getElementById("zoomValue"),
    spanValue: document.getElementById("spanValue"),
    realValue: document.getElementById("realValue"),
    imagValue: document.getElementById("imagValue"),
    whose: document.getElementById("whose"),
    gauge: document.getElementById("gauge"),
    needle: document.getElementById("needle"),
    wheel: document.getElementById("wheel"),
    wheelPicture: document.getElementById("wheelPicture"),
    sound: document.getElementById("sound"),
    copyLink: document.getElementById("copyLink")
  };

  const limitSpan = span => Math.min(widest, Math.max(deepest, span));
  const usefulDigits = () => Math.ceil(-Math.log10(state.span));

  // 3.20e-9 becomes 3.20 · 10 with a small -9 above
  const powers = text => text.replace(/e\+?(-?\d+)/, " · 10<sup>$1</sup>");
  const write = (element, text) => { if (element.innerHTML !== text) element.innerHTML = text; };

  // Where the marks of the red figures are on the dial, in degrees, read on the photograph: 0, 1, 2 … 30, 31.
  // As on the real gauge the first ones are crowded, and at the start the needle rests on its pin.
  const marks = [130.1, 131.6, 133.2, 138.9, 144.4, 149.6, 154.6, 160.7, 166.9, 172.6, 178, 183.1, 189, 194.8, 200.7, 206.1, 211.3, 217.3, 223.4, 229.7, 235.1, 240.2, 245.9, 251.9, 257.9, 263.2, 268.4, 274.1, 280.3, 286.1, 292.3, 297.6];
  const depth = () => Math.max(0, Math.log10(3.2 / state.span));
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let shown = 0; // the needle takes a moment to get there

  function moveInstrument(elapsed) {
    const now = depth();
    shown = calm.matches || Math.abs(now - shown) < 0.002 ? now : shown + (now - shown) * (1 - Math.exp(-elapsed / 180));
    const mark = Math.min(30, Math.floor(shown));
    const angle = marks[mark] + (marks[mark + 1] - marks[mark]) * (shown - mark) - marks[0];
    if (moveInstrument.angle === angle && moveInstrument.turned === now) return;
    Object.assign(moveInstrument, { angle, turned: now });
    elements.needle.style.transform = `rotate(${angle.toFixed(2)}deg)`;
    elements.wheelPicture.style.transform = `rotate(${(Math.log10(3.2 / state.span) * 360 % 360).toFixed(2)}deg)`;
    for (const element of [elements.gauge, elements.wheel]) {
      element.setAttribute("aria-valuenow", now.toFixed(1));
      element.setAttribute("aria-valuetext", `${elements.zoomValue.textContent.replace(" · 10", " times 10 to the ")}`);
    }
    sing(now);
  }

  function updateMeasurements() {
    const zoom = 3.2 / state.span;
    const digits = Math.max(8, usefulDigits() + 3);
    write(elements.zoomValue, zoom < 1e7 ? `${zoom.toLocaleString("en", { maximumFractionDigits: zoom < 100 ? 2 : 0 })}` : powers(zoom.toExponential(2)));
    write(elements.spanValue, state.span < 0.001 ? powers(state.span.toExponential(2)) : String(+state.span.toPrecision(3)));
    // c under the pointer; when it is not on the glass, c in the middle
    const [real, imaginary] = [state.x + toBig(state.pointer.x * state.span), state.y + toBig(state.pointer.y * state.span)].map(big => formatBig(big, digits - 2));
    elements.whose.textContent = state.pointer.x || state.pointer.y ? "pointer" : "centre";
    elements.realValue.textContent = real.replace("-", "−");
    elements.imagValue.textContent = `${imaginary.startsWith("-") ? "−" : "+"} ${imaginary.replace("-", "")}`;
    elements.iterationValue.textContent = Math.min(state.least + state.iterations, mostSteps - 1).toLocaleString("en");
  }

  function changed() {
    state.version += 1;
    state.dirty = true;
    state.changed = performance.now();
    if (lit && (state.span !== presets[lit].span || state.x !== parseBig(presets[lit].x) || state.y !== parseBig(presets[lit].y))) name(null);
    updateMeasurements();
  }

  let lit = null; // the place with its name lit: only while the glass is there
  function name(place) {
    lit = place;
    for (const button of elements.places) button.setAttribute("aria-pressed", String(button.dataset.preset === place));
  }

  function address() {
    const digits = Math.max(12, usefulDigits() + 5);
    return `#${[formatBig(state.x, digits), formatBig(state.y, digits), state.span.toPrecision(12), state.iterations, state.palette].join(",")}`;
  }

  // Browsers refuse a page that writes its address too often (Safari: 100 times in 10 seconds): while the wheel turns or a key is held down, only the last one is written
  let later = 0;
  function serializeView(event) {
    clearTimeout(later);
    if (event?.type === "wheel" || event?.repeat) later = setTimeout(serializeView, 150);
    else try { history.replaceState(null, "", address()); } catch { /* the next one will pass */ }
  }

  function loadHash() {
    const texts = location.hash.slice(1).split(",");
    if (texts.length < 3) return false;
    const [x, y] = texts.map(parseBig);
    const [span, iterations, palette] = texts.slice(2).map(Number);
    if (x === null || y === null || !Number.isFinite(span)) return false;
    state.x = x;
    state.y = y;
    state.span = limitSpan(span);
    if (Number.isFinite(iterations)) state.iterations = Math.min(1000, Math.max(80, Math.round(iterations / 20) * 20));
    if (Number.isFinite(palette)) state.palette = Math.min(3, Math.max(0, Math.round(palette)));
    name(null);
    return true;
  }

  // ---- The pictures ----
  // One at a time: first a look at the view with few points, then the picture, in strips if the graphics card is slow.
  // Meanwhile the last finished picture follows the movements.
  const probe = createPicture();
  let front = createPicture();
  let back = createPicture();
  let job = null;
  let fence = null;
  let load = 2e8; // steps that the graphics card is given in one go
  let quality = 1; // width and height of a picture that moves, in those of the canvas: smaller if the graphics card is slow
  const finest = () => canvas.width * canvas.height < 2.5e6 ? 2 : 1; // two by two they are mixed into one, and the grain goes away

  const orbit = { texture: createTexture(gl.NEAREST), points: new Float32Array(mostSteps * 2), x: 0n, y: 0n, zx: 0n, zy: 0n, last: -1, out: false };
  if (modern) gl.texImage2D(gl.TEXTURE_2D, 0, modern.RG32F, orbitWidth, mostSteps / orbitWidth, 0, modern.RG, gl.FLOAT, null);

  function followOrbit(steps) {
    const away = Math.max(Math.abs(toNumber(job.x - orbit.x)), Math.abs(toNumber(job.y - orbit.y)));
    if (orbit.last < 0 || away > 30 * job.span) Object.assign(orbit, { x: job.x, y: job.y, zx: 0n, zy: 0n, last: -1, out: false });
    const first = orbit.last + 1;
    const last = Math.min(steps, mostSteps - 1);
    while (!orbit.out && orbit.last < last) {
      const x = toNumber(orbit.zx);
      const y = toNumber(orbit.zy);
      orbit.last += 1;
      orbit.points[2 * orbit.last] = x;
      orbit.points[2 * orbit.last + 1] = y;
      orbit.out = x * x + y * y > 256;
      const next = ((orbit.zx * orbit.zx - orbit.zy * orbit.zy) >> 160n) + orbit.x;
      orbit.zy = ((orbit.zx * orbit.zy) >> 159n) + orbit.y;
      orbit.zx = next;
    }
    if (orbit.last < first) return;
    const row = Math.floor(first / orbitWidth);
    const rows = Math.floor(orbit.last / orbitWidth) + 1 - row;
    gl.bindTexture(gl.TEXTURE_2D, orbit.texture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, orbitWidth, rows, modern.RG, gl.FLOAT, orbit.points.subarray(2 * row * orbitWidth, 2 * (row + rows) * orbitWidth));
  }

  function escape(picture, width, height, steps, palette) {
    const isDeep = modern && job.span < deep;
    const program = isDeep ? deepProgram : plainProgram;
    if (isDeep) followOrbit(steps);
    drawOn(picture, width, height);
    gl.useProgram(program.program);
    gl.uniform2f(program.resolution, width, height);
    gl.uniform2f(program.center, toNumber(isDeep ? job.x - orbit.x : job.x), toNumber(isDeep ? job.y - orbit.y : job.y));
    gl.uniform1f(program.span, job.span);
    gl.uniform1i(program.iterations, steps);
    gl.uniform1i(program.palette, palette);
    gl.uniform1i(program.colours, 1);
    gl.uniform1f(program.first, state.least);
    if (isDeep) {
      gl.uniform1i(program.last, orbit.last);
      gl.bindTexture(gl.TEXTURE_2D, orbit.texture);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function sent() {
    if (modern) {
      fence = modern.fenceSync(modern.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    }
    job.sent = performance.now();
  }

  function graphicsReady() {
    if (!fence) return true;
    if (modern.getSyncParameter(fence, modern.SYNC_STATUS) !== modern.SIGNALED) return false;
    modern.deleteSync(fence);
    fence = null;
    return true;
  }

  function look(steps) {
    job.looking = Math.min(steps, mostSteps - 1);
    escape(probe, probeWidth, Math.max(3, Math.round(probeWidth * canvas.height / canvas.width / 2) * 2 + 1), job.looking, -1);
    sent();
  }

  // The rule of the first version (December 2024): go to a point that needs more than half of the steps, it is close to the edge.
  // There it is the first from the top, here the nearest to the center. If there is none, the nearest of those that need the most.
  function readLook() {
    const { width, height } = probe;
    const bytes = new Uint8Array(width * height * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, probe.frame);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    let least = Infinity;
    for (let i = 0; i < bytes.length; i += 4) if (bytes[i + 2]) least = Math.min(least, bytes[i] + 256 * bytes[i + 1]);
    if (least === Infinity && job.looking < mostSteps - 1) return look(job.looking * 4); // all black: too few steps?

    state.least = least === Infinity ? 0 : least;
    state.target = null;
    let nearest = Infinity;
    let most = least;
    for (let i = 0; i < bytes.length; i += 4) {
      if (!bytes[i + 2]) continue;
      const steps = bytes[i] + 256 * bytes[i + 1];
      const x = (i / 4 % width - (width - 1) / 2) / width;
      const y = (Math.floor(i / 4 / width) - (height - 1) / 2) / width;
      const rank = steps > least + state.iterations / 2 ? Infinity : steps;
      const distance = Math.hypot(x, y);
      if (rank > most || rank === most && distance < nearest) {
        most = rank;
        nearest = distance;
        state.target = { x: job.x + toBig(x * job.span), y: job.y + toBig(y * job.span) };
      }
    }
    state.blind = least === Infinity || most < least + (state.blind ? 16 : 4); // to go forward again it takes more than to stop
    if (state.blind && job.span === widest) state.target = { x: 0n, y: 0n }; // nothing in the widest view: the set is around zero
    updateMeasurements();
    job.looking = 0;
    job.steps = Math.min(state.least + state.iterations, mostSteps - 1);
    drawStrip();
  }

  function drawStrip() {
    const rows = Math.max(1, Math.floor(load / job.width / job.steps));
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, job.row, job.width, rows);
    escape(back, job.width, job.height, job.steps, job.palette);
    gl.disable(gl.SCISSOR_TEST);
    job.row += rows;
    sent();
  }

  function startPicture(now) {
    const still = !state.auto && now - state.changed > 160;
    const size = still ? finest() : state.jumped ? quality / 2 : quality; // of a new place, at once a rough picture
    job = {
      version: state.version, still, x: state.x, y: state.y, span: state.span, palette: state.palette, row: 0, begun: now,
      width: Math.max(1, Math.round(canvas.width * size)), height: Math.max(1, Math.round(canvas.height * size))
    };
    look(state.least + state.iterations);
  }

  function finishPicture(now) {
    const time = now - job.begun;
    if (!job.still && time > 130) quality = Math.max(0.25, quality * 0.8);
    if (!job.still && time < 70) quality = Math.min(finest(), quality * 1.1);
    Object.assign(back, job);
    [front, back] = [back, front];
    state.jumped = false;
    state.dirty = true;
    job = null;
  }

  function work(now) {
    if (!graphicsReady()) return;
    if (job?.still && job.version !== state.version) job = null; // it moves again: a quick picture first
    if (job?.looking) return readLook();
    if (job) {
      const time = now - job.sent;
      if (time < 40) load = Math.min(1e11, load * 1.5);
      if (time > 60) load = Math.max(5e7, load * 0.6);
      if (job.row < job.height) return drawStrip();
      finishPicture(now);
    }
    const size = finest();
    if (front.version !== state.version || front.width !== Math.round(canvas.width * size) || front.height !== Math.round(canvas.height * size)) startPicture(now);
  }

  function show() {
    state.dirty = false;
    if (front.version < 0) return;
    // Where the last picture does not reach, wait for the next one: only a hand can pull it aside and see the empty edge
    const edge = (front.span - state.span) / 2;
    const away = Math.max(Math.abs(toNumber(state.x - front.x)), Math.abs(toNumber(state.y - front.y)) * canvas.width / canvas.height);
    const wait = state.jumped || edge < 0 || state.auto && away > edge * 1.01;
    const view = wait ? front : state;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(showProgram.program);
    gl.bindTexture(gl.TEXTURE_2D, front.texture);
    gl.uniform2f(showProgram.resolution, canvas.width, canvas.height);
    gl.uniform2f(showProgram.shift, toNumber(view.x - front.x) / front.span, toNumber(view.y - front.y) / front.span * canvas.width / canvas.height);
    gl.uniform1f(showProgram.scale, view.span / front.span);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function resize() {
    const rect = panel.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * pixelRatio));
    const height = Math.max(1, Math.round(rect.height * pixelRatio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      changed();
    }
  }

  // ---- Controls ----
  // A point of the window, from the center, in widths of the view
  function fromCenter(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return { x: (clientX - rect.left - rect.width / 2) / rect.width, y: (rect.height / 2 - clientY + rect.top) / rect.width };
  }

  // The middle of the full set is deep inside it: straight in from there, after ten times everything would be black. So the way in
  // bends to the nearest valley, and ends in the eye of a double spiral. At that point z stands still after 24 steps, on a number that
  // pushes its neighbours away: it is on the edge, the black specks around it shrink faster than the view, and the same two arms come back.
  const start = { x: parseBig(presets.overview.x), y: parseBig(presets.overview.y) };
  const eye = { x: parseBig("-0.7756837680090537974694835039347410457282465046158004"), y: parseBig("0.1364673682946901247332744096178487651977721115924677") };
  function wayIn(span) {
    const far = Math.min(1, span / presets.overview.span) ** 2; // from the middle of the full set, 1, to the eye, 0
    return { span, x: eye.x + toBig(toNumber(start.x - eye.x) * far), y: eye.y + toBig(toNumber(start.y - eye.y) * far) };
  }
  function onWayIn() {
    const { x, y } = wayIn(state.span);
    return Math.max(Math.abs(toNumber(state.x - x)), Math.abs(toNumber(state.y - y))) < state.span * 1e-4;
  }

  function zoomAt(clientX, clientY, factor) {
    const point = fromCenter(clientX, clientY);
    const span = limitSpan(state.span * factor);
    if (Math.hypot(point.x, point.y) < 0.05 && onWayIn()) Object.assign(state, wayIn(span)); // a hand does not find the exact middle
    else {
      state.x += toBig(point.x * (state.span - span));
      state.y += toBig(point.y * (state.span - span));
      state.span = span;
    }
    beginGesture();
    changed();
  }

  function setAuto(active) {
    state.auto = active;
    state.target = null;
    elements.autoDive.textContent = active ? "Stop" : "Dive";
    elements.autoDive.setAttribute("aria-pressed", String(active));
    state.lastFrame = performance.now();
  }

  function markInk() {
    for (const button of elements.inks) button.setAttribute("aria-pressed", String(Number(button.dataset.palette) === state.palette));
  }

  // The view is somewhere else: forget the picture that was being drawn
  function arrive() {
    job = null;
    state.least = 0;
    state.pointer = { x: 0, y: 0 };
    state.jumped = true;
    elements.iterations.value = String(state.iterations);
    markInk();
    setAuto(false);
    beginGesture();
    changed();
  }

  function usePreset(place) {
    const preset = presets[place] || presets.overview;
    state.x = parseBig(preset.x);
    state.y = parseBig(preset.y);
    state.span = preset.span;
    state.iterations = preset.iterations;
    name(place);
    arrive();
    serializeView();
  }

  const pointers = new Map();
  let gesture = null;

  function currentGrip() {
    const values = [...pointers.values()].slice(0, 2);
    const [a, b = a] = values;
    return { ...fromCenter((a.x + b.x) / 2, (a.y + b.y) / 2), distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)) };
  }

  // slack: how many pixels the fingers may slip before the picture follows them. Two fingers opened in the middle go straight in, like
  // the + button; one finger that has just come down, or that stays on the glass after the other has left, trembles and is not dragging
  function beginGesture(slack = 0) {
    gesture = pointers.size ? { grip: currentGrip(), x: state.x, y: state.y, span: state.span, slack } : null;
  }
  function touched() {
    beginGesture(10);
    if (pointers.size > 1) gesture.slack = Math.hypot(gesture.grip.x, gesture.grip.y) < 0.12 && onWayIn() ? canvas.clientWidth / 10 : 0;
  }

  canvas.addEventListener("pointerdown", event => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    setAuto(false);
    if (event.pointerType === "touch") touched();
    else beginGesture();
  });

  canvas.addEventListener("pointermove", event => {
    state.pointer = fromCenter(event.clientX, event.clientY);
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const grip = currentGrip();
      const span = limitSpan(gesture.span * gesture.grip.distance / grip.distance);
      if (gesture.slack && Math.hypot(grip.x - gesture.grip.x, grip.y - gesture.grip.y) * canvas.clientWidth > gesture.slack) beginGesture();
      else if (!gesture.slack) {
        state.span = span;
        state.x = gesture.x + toBig(gesture.grip.x * gesture.span - grip.x * span);
        state.y = gesture.y + toBig(gesture.grip.y * gesture.span - grip.y * span);
        changed();
      } else if (pointers.size > 1) {
        Object.assign(state, wayIn(span));
        changed();
      }
    } else {
      updateMeasurements();
    }
  });

  function endPointer(event) {
    pointers.delete(event.pointerId);
    if (event.pointerType === "touch") touched();
    else beginGesture();
    serializeView();
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("pointerleave", () => {
    if (pointers.size) return;
    state.pointer = { x: 0, y: 0 };
    updateMeasurements();
  });

  // Two fingers on a trackpad arrive as a wheel with ctrl, in small steps: the view opens as much as they do
  const pull = event => Math.exp(event.ctrlKey ? Math.max(-0.12, Math.min(0.12, event.deltaY * 0.01)) : event.deltaY * 0.0012);
  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    setAuto(false);
    zoomAt(event.clientX, event.clientY, pull(event));
    serializeView(event);
  }, { passive: false });

  canvas.addEventListener("dblclick", event => {
    setAuto(false);
    zoomAt(event.clientX, event.clientY, 0.42);
    serializeView();
  });

  // On a phone the choices are far below the glass: after a choice go back up, to see what it did
  function lookUp() {
    const rect = panel.getBoundingClientRect();
    if (rect.top + rect.height / 2 < 0) window.scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
  }
  for (const button of elements.places) button.addEventListener("click", () => {
    usePreset(button.dataset.preset);
    lookUp();
  });
  elements.iterations.addEventListener("input", () => {
    state.iterations = Number(elements.iterations.value);
    changed();
  });
  elements.iterations.addEventListener("change", serializeView);
  for (const button of elements.inks) {
    const row = Number(button.dataset.palette);
    const part = i => row < 2 ? colours.slice(192 * row + 3 * i, 192 * row + 3 * i + 3) : row === 2 ? (t => [9 * (1 - t) * t ** 3, 15 * (1 - t) ** 2 * t * t, 8.5 * (1 - t) ** 3 * t].map(v => Math.min(255, Math.round(255 * v))))(i / 63) : Array(3).fill(255 - Math.round(i * 255 / 63));
    button.style.setProperty("--ink", `linear-gradient(90deg, ${Array.from({ length: 22 }, (_, i) => `rgb(${part(3 * i)})`)})`);
    button.addEventListener("click", () => {
      state.palette = row;
      markInk();
      changed();
      serializeView();
      lookUp();
    });
  }
  elements.autoDive.addEventListener("click", () => setAuto(!state.auto));

  function zoomMiddle(factor) {
    const rect = canvas.getBoundingClientRect();
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, factor);
  }
  function zoomCentre(factor, event) {
    zoomMiddle(factor);
    serializeView(event);
  }
  document.getElementById("zoomIn").addEventListener("click", () => zoomCentre(0.55));

  // The hand wheel: one turn is ten times closer. A tap without turning starts the dive, or stops it
  let hand = null;
  const angleAt = event => {
    const rect = elements.wheel.getBoundingClientRect();
    return Math.atan2(event.clientY - rect.top - rect.height / 2, event.clientX - rect.left - rect.width / 2);
  };
  elements.wheel.addEventListener("pointerdown", event => {
    elements.wheel.setPointerCapture(event.pointerId);
    hand = { angle: angleAt(event), turned: 0, auto: state.auto, x: event.clientX, y: event.clientY, moved: false };
    setAuto(false);
  });
  elements.wheel.addEventListener("pointermove", event => {
    if (!hand) return;
    if (!hand.moved && Math.hypot(event.clientX - hand.x, event.clientY - hand.y) < 5) return;
    const angle = angleAt(event);
    const turn = Math.atan2(Math.sin(angle - hand.angle), Math.cos(angle - hand.angle));
    Object.assign(hand, { angle, moved: true });
    zoomMiddle(10 ** (-turn / (2 * Math.PI)));
  });
  for (const type of ["pointerup", "pointercancel"]) elements.wheel.addEventListener(type, () => {
    if (hand && !hand.moved && type === "pointerup") setAuto(!hand.auto);
    hand = null;
    serializeView();
  });
  elements.wheel.addEventListener("wheel", event => {
    event.preventDefault();
    setAuto(false);
    zoomCentre(pull(event), event);
  }, { passive: false });
  elements.wheel.addEventListener("keydown", event => {
    const turn = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1, PageUp: 1, PageDown: -1 }[event.key];
    if (event.key === "Enter" || event.key === " ") setAuto(!state.auto);
    else if (event.key === "Home") usePreset("overview");
    else if (turn) {
      setAuto(false);
      zoomCentre(10 ** -turn, event);
    } else return;
    event.preventDefault();
  });

  canvas.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    const factor = { "+": 0.55, "=": 0.55, "-": 1.8 }[event.key];
    if (step) {
      setAuto(false);
      state.x += toBig(step[0] * 0.08 * state.span);
      state.y += toBig(step[1] * 0.08 * state.span);
      changed();
      serializeView(event);
    } else if (factor) {
      setAuto(false);
      zoomCentre(factor, event);
    } else if (event.key === "0") usePreset("overview");
    else if (event.key.toLowerCase() === "d") setAuto(!state.auto);
    else return;
    event.preventDefault();
  });

  // Sound, only after a tap: a rumble that gets darker with the depth, and the clicks of the wheel, twenty in a turn
  const clicks = [0.302, 0.367, 0.462, 0.537, 0.597, 0.661, 0.726, 1.51, 1.569, 1.634, 1.734, 1.824, 1.894, 1.969, 2.033, 2.093]; // where they are in the recording, in seconds
  let audio = null;
  let notch = 0;
  async function fetchSound(file) {
    const answer = await fetch(`glass/${file}.mp3`);
    if (!answer.ok) throw new Error(file);
    return audio.context.decodeAudioData(await answer.arrayBuffer());
  }
  function sing(now) {
    const here = Math.floor(now * 20);
    const crossed = here !== notch;
    notch = here;
    if (!audio?.ready || !audio.on) return;
    const { context, dark, click } = audio;
    dark.frequency.setTargetAtTime(900 * 0.9 ** now + 90, context.currentTime, 0.3);
    if (!crossed || context.currentTime - audio.last < 0.045) return;
    audio.last = context.currentTime;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = click;
    gain.gain.value = 0.35;
    source.connect(gain).connect(context.destination);
    source.start(0, clicks[Math.floor(Math.random() * clicks.length)], 0.06);
  }
  elements.sound.addEventListener("click", async () => {
    if (!audio) {
      audio = { context: new (window.AudioContext || window.webkitAudioContext)(), on: false, last: 0 };
      try {
        const [deepSound, click] = await Promise.all([fetchSound("deep"), fetchSound("click")]);
        // the end is mixed into the beginning, so that it goes round without a jump
        const { context } = audio;
        const rate = deepSound.sampleRate;
        const mix = Math.floor(2 * rate);
        const skip = Math.floor(0.1 * rate);
        const length = deepSound.length - mix - skip;
        const round = context.createBuffer(deepSound.numberOfChannels, length, rate);
        for (let channel = 0; channel < deepSound.numberOfChannels; channel++) {
          const from = deepSound.getChannelData(channel);
          const to = round.getChannelData(channel);
          to.set(from.subarray(skip, skip + length));
          for (let i = 0; i < mix; i++) to[i] = to[i] * Math.sqrt(i / mix) + from[skip + length + i] * Math.sqrt(1 - i / mix);
        }
        const source = context.createBufferSource();
        const dark = context.createBiquadFilter();
        const volume = context.createGain();
        source.buffer = round;
        source.loop = true;
        dark.type = "lowpass";
        volume.gain.value = 0;
        source.connect(dark).connect(volume).connect(context.destination);
        source.start();
        Object.assign(audio, { dark, volume, click, ready: true });
      } catch (error) {
        audio.context.close();
        audio = null;
        return;
      }
    }
    if (!audio.ready) return;
    audio.on = !audio.on;
    if (audio.on) await audio.context.resume();
    audio.volume.gain.setTargetAtTime(audio.on ? 0.5 : 0, audio.context.currentTime, 0.4);
    elements.sound.setAttribute("aria-pressed", String(audio.on));
    sing(depth());
  });
  document.addEventListener("visibilitychange", () => {
    if (!audio?.ready) return;
    if (document.hidden) audio.context.suspend();
    else if (audio.on) audio.context.resume();
  });

  document.getElementById("zoomOut").addEventListener("click", () => zoomCentre(1.8));
  elements.copyLink.addEventListener("click", async () => {
    serializeView();
    try {
      await navigator.clipboard.writeText(new URL(address(), location.href).href);
      elements.copyLink.textContent = "Link copied";
    } catch {
      elements.copyLink.textContent = "In the address bar";
    }
    window.setTimeout(() => { elements.copyLink.textContent = "Copy this view"; }, 1800);
  });

  function dive(elapsed) {
    const before = state.span;
    const ahead = Math.abs(Math.log(front.span / before)); // the farther from the last picture, the slower
    const time = elapsed / 16.667 * Math.max(0, 1 - ahead);
    const zoomRate = Math.pow(0.986, time);
    state.span = limitSpan(state.blind ? before / zoomRate : before * zoomRate); // nothing to follow: back, until the edge is in sight
    if (state.target) {
      const follow = 1 - Math.pow(0.96, time);
      const room = state.blind ? Infinity : (before - state.span) / 2; // forward, a longer step would go out of the last picture
      const step = (distance, most) => toBig(Math.min(most, Math.max(-most, distance * follow)));
      state.x += step(toNumber(state.target.x - state.x), room);
      state.y += step(toNumber(state.target.y - state.y), room * canvas.height / canvas.width);
    }
    changed();
    if (state.span === deepest || !state.blind && state.least > mostSteps - 64) { // the bottom, or no steps left
      setAuto(false);
      serializeView();
    }
  }

  let inSight = true;
  if (window.IntersectionObserver) new IntersectionObserver(([entry]) => { inSight = entry.isIntersecting; }).observe(panel);

  function animate(now) {
    const elapsed = Math.min(50, now - state.lastFrame);
    if (inSight && state.auto && !state.jumped && !document.hidden) dive(Math.min(50, now - state.lastFrame));
    state.lastFrame = now;
    moveInstrument(elapsed);
    if (inSight) {
      resize();
      work(now);
      if (state.dirty) show();
    }
    requestAnimationFrame(animate);
  }

  // The graphics card was taken away, and comes back empty
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    setAuto(false);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    serializeView();
    location.reload();
  });
  window.addEventListener("hashchange", () => {
    if (loadHash()) arrive();
    else if (!location.hash) usePreset("overview"); // back to the address without a view
  });
  if (!loadHash()) name("overview");
  arrive();
  requestAnimationFrame(animate);
})();
