/* vivo.js: from the name of a film to its living scene, for the hand that turns it. Asked for by player.js only when somebody drags.
   Vivo(folder, 'venus', shape) -> promise of { scene, start(canvas, options) }     shape '' = wide, 'q' = square
   In `folder`: cinema.js, cielo.bin, calcoli.js and, for two bodies, duecorpi.js, due.js, perle.js; for three, tre.js (its numbers are worked out in a worker) */
(function (root) {
  'use strict';
  var TWO = ['venus', 'steps', 'kepler'], kept = {};
  function once(key, make) { return kept[key] || (kept[key] = make().catch(function (e) { delete kept[key]; throw e; })); }
  function script(u) { return once(u, function () { return new Promise(function (ok, no) { var s = document.createElement('script'); s.onload = ok; s.onerror = function () { no(Error(u)); }; s.src = u; document.head.appendChild(s); }); }); }
  function load(u, how) { return once(u + how, function () { return fetch(u).then(function (r) { if (!r.ok) throw Error(u + ' ' + r.status); return r[how](); }); }); }
  function three(dir, name) { /* ~ .3 s of sums: not on the page's own thread */
    return once('three ' + name, function () { return Promise.all([load(dir + 'tre.js', 'text'), load(dir + 'calcoli.js', 'text')]).then(function (t) {
      var code = t[0] + '\nself.onmessage=function(m){var s=Tre.scene(m.data.name,Tre.open(m.data.text)),o={};Object.keys(s).forEach(function(k){if(typeof s[k]!=="function")o[k]=s[k]});postMessage(o)}', u = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), w = new Worker(u);
      return new Promise(function (ok, no) { w.onmessage = function (m) { ok(m.data); w.terminate(); URL.revokeObjectURL(u); }; w.onerror = function (e) { no(Error(e.message || 'worker')); w.terminate(); }; w.postMessage({ name: name, text: t[1] }); }); }); });
  }
  root.Vivo = function (dir, name, shape) {
    var two = TWO.indexOf(name) >= 0, sky = load(dir + 'cielo.bin', 'arrayBuffer'), code = script(dir + 'cinema.js'), data = two ? script(dir + 'calcoli.js').then(function () { return script(dir + 'duecorpi.js'); }).then(function () { return Promise.all([script(dir + 'due.js'), script(dir + 'perle.js')]); }).then(function () { return Due(DueCorpi(Calc)).scenes[name](); }) : three(dir, name);
    return Promise.all([data, sky, code]).then(function (r) { var sc = Object.assign({}, r[0]); if (sc.sky === undefined) sc.sky = r[1]; Object.assign(sc, sc[shape || 'wide']); return { scene: sc, start: function (canvas, o) { var c = Cinema(canvas, sc, o); if (!c) throw Error('no WebGL2'); return root.Perle ? Perle(c, sc) : c; } }; });
  };
})(window);
