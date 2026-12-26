// Lorenz-96 and the project's own networks, without libraries. The same file is the page's worker and is read by the test script.
(function (g) {
  'use strict';
  const N = 40, F = 8, DT = .01, w = [0, 1, 2, 3].map(() => new Float64Array(N)), y = new Float64Array(N);
  // dX_k/dt = (X_{k+1} - X_{k-2}) X_{k-1} - X_k + F,  as in src/lorenz_systems.py
  const slope = (x, o) => { for (let k = 0; k < N; k++) o[k] = (x[(k + 1) % N] - x[(k + N - 2) % N]) * x[(k + N - 1) % N] - x[k] + F };
  function step(x, o = new Float64Array(N)) {
    const [a, b, c, d] = w; let k;
    slope(x, a); for (k = 0; k < N; k++) y[k] = x[k] + .5 * DT * a[k];
    slope(y, b); for (k = 0; k < N; k++) y[k] = x[k] + .5 * DT * b[k];
    slope(y, c); for (k = 0; k < N; k++) y[k] = x[k] + DT * c[k];
    slope(y, d); for (k = 0; k < N; k++) o[k] = x[k] + DT / 6 * (a[k] + 2 * b[k] + 2 * c[k] + d[k]);
    return o;
  }
  const apart = (a, b) => { let s = 0; for (let k = 0; k < N; k++) s += (a[k] - b[k]) ** 2; return Math.sqrt(s / N) };

  // A .pt file is a zip whose parts are not compressed: data/0, data/1 … are the weights and biases, layer by layer.
  function weights(buf) {
    const v = new DataView(buf), out = []; let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw Error('not a model file');
    for (let i = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true); i--;) {
      const n = v.getUint16(p + 28, true), size = v.getUint32(p + 24, true), at = v.getUint32(p + 42, true);
      const m = /\/data\/(\d+)$/.exec(String.fromCharCode(...new Uint8Array(buf, p + 46, n)));
      if (m) { const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true); out[+m[1]] = new Float32Array(buf.slice(s, s + size)) }
      p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return out;
  }
  // next: the net gives the state after one step.  change: it gives the rate of change, and one step adds DT times that.
  function net(buf, change) {
    const W = weights(buf), mlp = W[0].length === N * 256, H = mlp ? 256 : 64;
    if (W.length !== 8 || W[0].length !== (mlp ? N * H : 5 * H) || W[2].length !== (mlp ? H * H : 5 * H * H) || W[6].length !== (mlp ? H * N : H)) throw Error('unexpected model');
    // v: a small difference carried through the same layers (for the Lyapunov exponent)
    function dense(x, t, l, nin, nout, last) {
      const A = W[2 * l], B = W[2 * l + 1], o = new Float32Array(nout), q = t && new Float32Array(nout);
      for (let i = 0; i < nout; i++) { let s = B[i], u = 0; for (let j = 0, p = i * nin; j < nin; j++) { s += A[p + j] * x[j]; if (t) u += A[p + j] * t[j] } if (last || s > 0) { o[i] = s; if (t) q[i] = u } }
      return [o, q];
    }
    function conv(x, t, l, nin, nout, K, last) { // channel by channel, the ring closed on itself
      const A = W[2 * l], B = W[2 * l + 1], h = K >> 1, o = new Float32Array(nout * N), q = t && new Float32Array(nout * N);
      for (let c = 0; c < nout; c++) {
        const O = c * N; for (let k = 0; k < N; k++) o[O + k] = B[c];
        for (let d = 0; d < nin; d++) for (let j = 0; j < K; j++) { const a = A[(c * nin + d) * K + j], I = d * N; for (let k = 0, r = (j - h + N) % N; k < N; k++) { o[O + k] += a * x[I + r]; if (t) q[O + k] += a * t[I + r]; if (++r === N) r = 0 } }
        if (!last) for (let k = 0; k < N; k++) if (!(o[O + k] > 0)) { o[O + k] = 0; if (t) q[O + k] = 0 }
      }
      return [o, q];
    }
    function pass(x, t) {
      let r = [Float32Array.from(x), t && Float32Array.from(t)];
      r = mlp ? dense(...r, 0, N, H) : conv(...r, 0, 1, H, 5); for (const l of [1, 2]) r = mlp ? dense(...r, l, H, H) : conv(...r, l, H, H, 5);
      r = mlp ? dense(...r, 3, H, N, 1) : conv(...r, 3, H, 1, 1, 1);
      if (change) for (let k = 0; k < N; k++) { r[0][k] = Math.fround(x[k] + DT * r[0][k]); if (t) r[1][k] = t[k] + DT * r[1][k] }
      return r;
    }
    return { step: x => pass(x)[0], pass, size: W.reduce((s, a) => s + a.length, 0) };
  }
  const FILES = { mlp: ['mlp_l96_next_small.pt', 0], cnn: ['cnn_l96_next_small.pt', 0], change: ['cnn_l96_tendency_small.pt', 1] };
  g.L96 = { N, F, DT, step, apart, net, FILES };

  if (typeof WorkerGlobalScope === 'undefined' || !(g instanceof WorkerGlobalScope)) return;
  // ask: {id, who, from, steps}  answers, a few steps at a time: {id, at, rows}   a newer id for the same tag ends the older one
  const nets = {}, last = {};
  const open = who => nets[who] ??= fetch('../models/' + FILES[who][0]).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer() }).then(b => net(b, FILES[who][1])).catch(e => { delete nets[who]; throw e });
  g.onmessage = async ({ data: { id, tag, who, from, steps } }) => {
    last[tag] = id;
    try {
      const go = who === 'equations' ? step : (await open(who)).step; let x = who === 'equations' ? Float64Array.from(from) : Float32Array.from(from);
      for (let at = 0; at < steps && last[tag] === id;) { const n = Math.min(20, steps - at), rows = new Float32Array(n * N); for (let i = 0; i < n; i++) { x = go(x); rows.set(x, i * N) } postMessage({ id, tag, at, rows, end: Array.from(x) }, [rows.buffer]); at += n; await new Promise(r => setTimeout(r)) }
    } catch (e) { postMessage({ id, tag, error: String(e.message || e) }) }
  };
})(typeof self === 'undefined' ? globalThis : self);
