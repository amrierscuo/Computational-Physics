(() => {
  "use strict";

  const canvas = document.getElementById("fractalCanvas");
  const panel = document.getElementById("renderPanel");
  const fallback = document.getElementById("fallbackMessage");
  const options = { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" };
  const modern = canvas.getContext("webgl2", options);
  const gl = modern || canvas.getContext("webgl", options);

  if (!gl) {
    fallback.classList.add("is-visible");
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
    ${steps === deepSteps ? "uniform highp sampler2D u_orbit; uniform int u_last;" : ""}

    vec3 palette(float t) {
      float a = 6.28318530718 * t;
      if (u_palette == 1) {
        return 0.50 + 0.50 * cos(a + vec3(0.10, 1.35, 2.65));
      }
      if (u_palette == 2) {
        return 0.48 + 0.52 * cos(a + vec3(2.10, 0.85, 0.10));
      }
      if (u_palette == 3) {
        float value = 0.12 + 0.88 * t;
        return vec3(value);
      }
      return 0.48 + 0.52 * cos(a + vec3(3.05, 1.02, 0.25));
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
        color = vec4(0.006, 0.018, 0.016, 1.0);
      } else {
        float smoothIteration = float(steps) - log2(log2(sqrt(magnitude)));
        float band = 0.5 + 0.5 * cos(smoothIteration * 0.19);
        float t = fract(smoothIteration * 0.027 + 0.06 * band);
        float exposure = 0.34 + 0.72 * (1.0 - exp(-smoothIteration * 0.035));
        color = vec4(palette(t) * exposure, 1.0);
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
      color = outside ? vec4(0.006, 0.018, 0.016, 1.0) : texture(u_picture, p);
    }
  `;

  function compileShader(type, source) {
    const old = type === gl.VERTEX_SHADER ? "#define in attribute\n" : "precision highp float;\nprecision highp int;\n#define color gl_FragColor\n#define texture texture2D\n";
    const now = `#version 300 es\n${type === gl.VERTEX_SHADER ? "" : "precision highp float;\nprecision highp int;\nout vec4 color;\n"}`;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, (modern ? now : old) + source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || "Shader compilation failed");
    }
    return shader;
  }

  function createProgram(source) {
    const program = gl.createProgram();
    gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, source));
    gl.bindAttribLocation(program, 0, "a_position");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const names = ["resolution", "center", "span", "iterations", "palette", "last", "shift", "scale"];
    return { program, ...Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, `u_${name}`)])) };
  }

  let plainProgram, deepProgram, showProgram;
  try {
    plainProgram = createProgram(escapeSource(plainSteps));
    if (modern) deepProgram = createProgram(escapeSource(deepSteps));
    showProgram = createProgram(showSource);
  } catch (error) {
    console.error(error);
    fallback.textContent = "The GPU renderer could not be initialized on this device.";
    fallback.classList.add("is-visible");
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
  const paletteMap = { tidal: 0, ember: 1, violet: 2, mono: 3 };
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
    preset: document.getElementById("preset"),
    iterations: document.getElementById("iterations"),
    iterationValue: document.getElementById("iterationValue"),
    palette: document.getElementById("palette"),
    autoDive: document.getElementById("autoDive"),
    zoomValue: document.getElementById("zoomValue"),
    spanValue: document.getElementById("spanValue"),
    realValue: document.getElementById("realValue"),
    imagValue: document.getElementById("imagValue"),
    pointerCoordinate: document.getElementById("pointerCoordinate"),
    copyLink: document.getElementById("copyLink")
  };

  const limitSpan = span => Math.min(widest, Math.max(deepest, span));
  const usefulDigits = () => Math.ceil(-Math.log10(state.span));

  function formatNumber(value, digits) {
    if (Math.abs(value) > 0 && Math.abs(value) < 0.00001) return value.toExponential(5);
    return value.toFixed(digits);
  }

  function updateMeasurements() {
    const zoom = 3.2 / state.span;
    const digits = Math.max(8, usefulDigits() + 3);
    elements.zoomValue.textContent = zoom < 1e7 ? `${zoom.toLocaleString(undefined, { maximumFractionDigits: 1 })}x` : `${zoom.toExponential(2).replace("+", "")}x`;
    elements.spanValue.textContent = formatNumber(state.span, state.span < 0.001 ? 7 : 5);
    elements.realValue.textContent = formatBig(state.x, digits);
    elements.imagValue.textContent = formatBig(state.y, digits);
    const [real, imaginary] = [state.x + toBig(state.pointer.x * state.span), state.y + toBig(state.pointer.y * state.span)].map(big => formatBig(big, digits - 2));
    elements.pointerCoordinate.textContent = `c = ${real} ${imaginary.startsWith("-") ? "-" : "+"} ${imaginary.replace("-", "")}i`;
    elements.iterationValue.textContent = state.least > 0 ? `${state.iterations} + ${state.least}` : String(state.iterations);
  }

  function changed() {
    state.version += 1;
    state.dirty = true;
    state.changed = performance.now();
    updateMeasurements();
  }

  function serializeView() {
    const digits = Math.max(12, usefulDigits() + 5);
    history.replaceState(null, "", `#${[formatBig(state.x, digits), formatBig(state.y, digits), state.span.toPrecision(12), state.iterations, state.palette].join(",")}`);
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
    elements.preset.value = "";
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

  function zoomAt(clientX, clientY, factor) {
    const point = fromCenter(clientX, clientY);
    const span = limitSpan(state.span * factor);
    state.x += toBig(point.x * (state.span - span));
    state.y += toBig(point.y * (state.span - span));
    state.span = span;
    beginGesture();
    changed();
  }

  function setAuto(active) {
    state.auto = active;
    state.target = null;
    elements.autoDive.textContent = active ? "Pause auto dive" : "Start auto dive";
    elements.autoDive.classList.toggle("is-active", active);
    state.lastFrame = performance.now();
  }

  // The view is somewhere else: forget the picture that was being drawn
  function arrive() {
    job = null;
    state.least = 0;
    state.pointer = { x: 0, y: 0 };
    state.jumped = true;
    elements.iterations.value = String(state.iterations);
    elements.palette.value = Object.keys(paletteMap).find(key => paletteMap[key] === state.palette) || "tidal";
    setAuto(false);
    beginGesture();
    changed();
  }

  function usePreset(name) {
    const preset = presets[name] || presets.overview;
    state.x = parseBig(preset.x);
    state.y = parseBig(preset.y);
    state.span = preset.span;
    state.iterations = preset.iterations;
    elements.preset.value = name;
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

  function beginGesture() {
    gesture = pointers.size ? { grip: currentGrip(), x: state.x, y: state.y, span: state.span } : null;
  }

  canvas.addEventListener("pointerdown", event => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    setAuto(false);
    beginGesture();
  });

  canvas.addEventListener("pointermove", event => {
    state.pointer = fromCenter(event.clientX, event.clientY);
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const grip = currentGrip();
      state.span = limitSpan(gesture.span * gesture.grip.distance / grip.distance);
      state.x = gesture.x + toBig(gesture.grip.x * gesture.span - grip.x * state.span);
      state.y = gesture.y + toBig(gesture.grip.y * gesture.span - grip.y * state.span);
      changed();
    } else {
      updateMeasurements();
    }
  });

  function endPointer(event) {
    pointers.delete(event.pointerId);
    beginGesture();
    serializeView();
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    setAuto(false);
    zoomAt(event.clientX, event.clientY, Math.exp(event.deltaY * 0.0012));
    serializeView();
  }, { passive: false });

  canvas.addEventListener("dblclick", event => {
    setAuto(false);
    zoomAt(event.clientX, event.clientY, 0.42);
    serializeView();
  });

  elements.preset.addEventListener("change", () => usePreset(elements.preset.value));
  elements.iterations.addEventListener("input", () => {
    state.iterations = Number(elements.iterations.value);
    changed();
  });
  elements.iterations.addEventListener("change", serializeView);
  elements.palette.addEventListener("change", () => {
    state.palette = paletteMap[elements.palette.value] ?? 0;
    changed();
    serializeView();
  });
  elements.autoDive.addEventListener("click", () => setAuto(!state.auto));
  document.getElementById("resetView").addEventListener("click", () => usePreset("overview"));
  document.getElementById("zoomIn").addEventListener("click", () => {
    const rect = canvas.getBoundingClientRect();
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 0.55);
    serializeView();
  });
  document.getElementById("zoomOut").addEventListener("click", () => {
    const rect = canvas.getBoundingClientRect();
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 1.8);
    serializeView();
  });
  elements.copyLink.addEventListener("click", async () => {
    serializeView();
    try {
      await navigator.clipboard.writeText(location.href);
      elements.copyLink.textContent = "View copied";
    } catch {
      elements.copyLink.textContent = "Link ready in address bar";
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

  function animate(now) {
    if (state.auto && !state.jumped && !document.hidden) dive(Math.min(50, now - state.lastFrame));
    state.lastFrame = now;
    resize();
    work(now);
    if (state.dirty) show();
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
  loadHash();
  arrive();
  requestAnimationFrame(animate);
})();
