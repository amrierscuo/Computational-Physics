/* The film on the left follows the program on the right: every block of the program calls its own film. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, all = function (q, e) { return [].slice.call((e || document).querySelectorAll(q)); };
  var it = window.CP_LANGUAGE === 'it', two = window.TwoBodies, calm = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width:900px) and (orientation:portrait),(max-width:600px)'), stage = $('stage'), NB = '\u00a0';
  function say(en, i) { return it ? i : en; }
  function num(x, d) { var p = x.toFixed(d).split('.'); if (p[0].length > 4) p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, NB); return p.join(it ? ',' : '.'); }
  function share(e) { var x = e * 100; return (x < .0001 ? say('less than ', 'meno di ') + num(.0001, 4) : num(x, x >= 9.95 ? 0 : x >= .095 ? 1 : x >= .0095 ? 2 : x >= .00095 ? 3 : 4)) + NB + '%'; }

  /* ---- the films and their words ---- */
  var stars = { 1: 'r1', 2: 'r2', 3: 'r3' }, WORDS = {
    venus: { y1: say('one Venus year', 'un anno di Venere'), label: say('Venus goes around the Sun, computed with three methods. The Euler orbit drifts outwards.', 'Venere gira attorno al Sole, calcolata con tre metodi. L’orbita di Eulero scivola verso l’esterno.') },
    steps: { cap: say('steps in one turn', 'passi in un giro'), n100: '100', n50: '50', n37: '37', n24: '24', n12: '12', n8: '8', n6: '6', label: say('One turn of Venus with Verlet, seven times, each time with a larger step. The end no longer meets the start.', 'Un giro di Venere con Verlet, sette volte, ogni volta con un passo più grande. La fine non incontra più l’inizio.') },
    kepler: { label: say('Venus, the Earth and Mars go around the Sun: the farther, the slower.', 'Venere, la Terra e Marte girano attorno al Sole: più lontano, più piano.'), venus: say('Venus', 'Venere'), earth: say('Earth', 'Terra'), mars: say('Mars', 'Marte'), venus1: say('Venus, one turn', 'Venere, un giro'), earth1: say('Earth', 'Terra'), mars1: say('Mars', 'Marte') },
    lagrange: { label: say('Three stars turn at the corners of a triangle with equal sides, until it breaks.', 'Tre stelle girano ai vertici di un triangolo con i lati uguali, finché si rompe.'), 'break': say('the triangle breaks', 'il triangolo si rompe') },
    euler: { label: say('Three stars in a row. The middle one stays still, the other two turn around it.', 'Tre stelle in fila. Quella centrale resta ferma, le altre due le girano attorno.') },
    'euler-off': { label: say('The same row with the middle star moved a little: after one turn the row breaks.', 'La stessa fila con la stella centrale spostata di poco: dopo un giro la fila si rompe.'), 'break': say('the line breaks', 'la fila si rompe') },
    alpha: { label: say('Three stars pull one another until one is thrown out and two stay close.', 'Tre stelle si attraggono finché una viene lanciata via e due restano vicine.'), closest: say('the closest pass', 'il passaggio più stretto'), thrown: say('one is thrown out', 'una viene lanciata via') },
    mirror: { label: say('Three stars change partner several times, then one is thrown out.', 'Tre stelle cambiano compagna più volte, poi una viene lanciata via.'), closest: say('the closest pass', 'il passaggio più stretto'), thrown: say('one is thrown out', 'una viene lanciata via') },
    slower: { label: say('Two stars stay close, the third makes a wide loop and comes back.', 'Due stelle restano vicine, la terza fa un giro largo e torna.'), farthest: say('farthest', 'lontanissima'), back: say('back', 'di ritorno') },
    isosceles: { label: say('Three stars with no regular motion and close passes.', 'Tre stelle senza un moto regolare, con passaggi ravvicinati.'), closest: say('the closest pass', 'il passaggio più stretto') },
    rest: { label: say('Three stars start at rest and fall to the centre.', 'Tre stelle partono da ferme e cadono al centro.'), meet: say('they meet', 'si scontrano') },
    inwards: { label: say('Three stars pushed inwards fall to the centre sooner.', 'Tre stelle spinte verso il centro cadono prima.'), meet: say('they meet', 'si scontrano') },
    twins: { label: say('The same start twice, solid and hollow. For a while they move together, then each goes its own way.', 'La stessa partenza due volte, piena e vuota. Per un po’ si muovono insieme, poi ognuna va per conto suo.'), apart: say('5 billion km apart', 'distanti 5 miliardi di km'), cap: say('Hollow: star 1 moved by 5326 km', 'Vuote: stella 1 spostata di 5326 km') },
    sling: { cap: say('Alpha Centauri and a third star, in slow motion', 'Alpha Centauri e una terza stella, al rallentatore'), label: say('In slow motion: three stars pass close and one is thrown out.', 'Al rallentatore: tre stelle passano vicine e una viene lanciata via.'), closest: say('all three close', 'tutte e tre vicine'), thrown: say('one is thrown out', 'una viene lanciata via') },
    eight: { cap: say('Figure of eight', 'Figura a otto'), label: say('Three stars follow one another along a figure of eight.', 'Tre stelle si inseguono lungo un otto.') }
  };
  ['lagrange', 'euler', 'euler-off', 'alpha', 'mirror', 'slower', 'isosceles', 'rest', 'inwards', 'twins', 'sling', 'eight'].forEach(function (k) { Object.assign(WORDS[k], stars); });
  var three = '<span class="e">' + say('Euler', 'Eulero') + '</span><span class="c">' + say('Euler-Cromer', 'Eulero-Cromer') + '</span><span class="v">Verlet</span>';
  var film = Film($('film'), { folder: 'film/', lang: it ? 'it' : 'en', turn: true, square: true, avoid: $('cap') }), shown = '', stopped = false, asked = false;
  film.on('state', function (wants) { if (!asked) stopped = !wants; });
  function show(name, start) { /* a film the reader stopped stays stopped when the page moves on; choosing a start plays it */
    if (name === shown) { if (start && !calm.matches) film.play(); return; } var hold = stopped && !start; shown = name; asked = true; film.show(name, WORDS[name]); if (hold || calm.matches) film.pause(); asked = false; stopped = hold; caption(); broken.hidden = true;
  }
  function caption() {
    var c = $('cap'); if (shown === 'venus' || shown === '') c.innerHTML = three + (on && run && run.near ? '<small>' + say('The lines of Euler-Cromer and Verlet lie one on the other.', 'Le linee di Eulero-Cromer e Verlet sono una sopra l’altra.') + '</small>' : ''); else if (shown === 'steps') c.innerHTML = '<span class="v">Verlet</span>' + WORDS.steps.cap; else { var b = $('starts').querySelector('[data-v="' + shown + '"] strong'); c.textContent = b ? b.textContent : WORDS[shown].cap || ''; }
  }
  /* a film that does not come: its picture stays, and a line says so */
  var broken = document.createElement('p'); broken.className = 'lost'; broken.hidden = true; broken.textContent = say('The film did not load.', 'Il film non si è caricato.'); $('film').appendChild(broken);
  film.on('state', function () { if (film.failed) { if (shown === 'venus') live(true); else broken.hidden = false; } });

  /* ---- which block is being read ---- */
  var blocks = all('[data-film]'), active = null, held = null, wait, due;
  function take(b, start) { clearTimeout(wait); active = b; if (b.dataset.film !== 'venus') live(false); show(b.dataset.film, start); if (b.dataset.film === 'venus' && +dt.value !== HOME) live(true); }
  function read() {
    due = 0; var line = phone.matches ? stage.getBoundingClientRect().bottom + innerHeight * .22 : innerHeight * .5, b = blocks[0]; blocks.forEach(function (x) { if (x.getBoundingClientRect().top <= line) b = x; });
    if (held && Math.abs(scrollY - held.y) < innerHeight * .25) return; held = null; clearTimeout(wait); if (b !== active) wait = setTimeout(function () { take(b); }, active ? 130 : 0);
  }
  function soon() { if (!due) due = requestAnimationFrame(read); }
  addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon);
  blocks.forEach(function (b) { ['pointerup', 'focusin'].forEach(function (k) { b.addEventListener(k, function () { held = { y: scrollY }; if (b !== active) take(b); }); }); });

  /* ---- 1a: dt, the orbit computed at once, and its numbers ---- */
  var hours = [1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 36, 48, 60, 72, 96, 120, 144], HOME = 9, dt = $('dt'), exact = two.ellipse(), DAYS = 1124, run, box = $('live'), cv = $('orbit'), on = false;
  function name(h) { if (h < 24) return h === 1 ? say('One hour', 'Un’ora') : h + say(' hours', ' ore'); var d = h / 24; return d === 1 ? say('One day', 'Un giorno') : num(d, d % 1 ? 1 : 0) + say(' days', ' giorni'); }
  function venus() {
    var h = hours[+dt.value], s = h * 3600, n = two.steps(s), x = exact.aphelion / 1e9, far = {}; run = two.venus(s, Math.ceil(DAYS * 86400 / s)); run.year = n;
    $('dt-n').textContent = s; $('dt-c').textContent = '  # ' + name(h) + say(' in seconds', ' in secondi'); dt.setAttribute('aria-valuetext', name(h));
    ['euler', 'cromer', 'verlet'].forEach(function (k, i) { far[k] = two.farthest(run[k], n) / 1e9; $(['f-e', 'f-c', 'f-v'][i]).textContent = num(far[k], 1) + say(' million km', ' milioni di km'); });
    var v = far.verlet - x, little = v < .1; run.near = far.cromer - far.verlet < 1.2; if (on) caption();
    $('so').innerHTML = it ? 'Un anno di Venere dura 225' + NB + 'giorni: dopo ' + n + NB + 'passi Eulero è <b>' + num(far.euler - x, 1) + NB + 'milioni' + NB + 'di' + NB + 'km</b> troppo lontano dal Sole, Verlet ' + (little ? 'meno di 0,1' : num(v, 1)) + '.' : 'One Venus year is 225' + NB + 'days: after ' + n + NB + 'steps Euler is <b>' + num(far.euler - x, 1) + NB + 'million' + NB + 'km</b> too far from the Sun, Verlet ' + (little ? 'less than 0.1' : num(v, 1)) + '.';
    var e = {}; ['euler', 'cromer', 'verlet'].forEach(function (k) { var t = 0; e[k] = two.energy(run, k); e[k].top = e[k].map(function (q) { return t = Math.max(t, q); }); }); run.energy = e; var last = function (k) { return share(e[k].top[run.n]); };
    $('en').innerHTML = it ? 'Dopo 3,1' + NB + 'anni l’energia di Eulero è sbagliata del <b class="e">' + last('euler') + '</b>. Quella di Eulero-Cromer non sbaglia mai di più del <b class="c">' + last('cromer') + '</b>, quella di Verlet dello <b class="v">' + last('verlet') + '</b>.' : 'After 3.1' + NB + 'years Euler’s energy is wrong by <b class="e">' + last('euler') + '</b>. Euler-Cromer’s is never off by more than <b class="c">' + last('cromer') + '</b>, Verlet’s by <b class="v">' + last('verlet') + '</b>.';
    chart();
  }
  var INK = { euler: '#4b9eff', cromer: '#ff962e', verlet: '#46dd62' }, wide = 0, clock = 0, was = 0, raf = 0, HOLD = 1.7, PACE = 60; /* days in a second, as in the film */
  var RAD = Math.PI / 180, EYE = [-48 * RAD, 46 * RAD], A, E, R, U, N;
  function eye(a, e) { A = a; E = e; R = [-Math.sin(A), Math.cos(A), 0]; U = [-Math.sin(E) * Math.cos(A), -Math.sin(E) * Math.sin(A), Math.cos(E)]; N = [Math.cos(E) * Math.cos(A), Math.cos(E) * Math.sin(A), Math.sin(E)]; }
  eye(EYE[0], EYE[1]);
  /* the place from which the film looks at this moment (fcv, due.js): the drawing begins there and then rises to its own */
  function along(t, T) { if (t <= 0) return 0; if (t >= T) return 1; var v = 1 / (T - 2), up = function (x) { return v * (x - 2 / Math.PI * Math.sin(Math.PI * x / 2)) / 2; }; return t < 2 ? up(t) : t > T - 2 ? 1 - up(T - t) : v * (t - 1); }
  function join() { var s = (film.frame || 0) / 30, T = DAYS / 60; if (calm.matches || shown !== 'venus') eye(EYE[0], EYE[1]); else eye((-60 + 1.7 * T * along(s, T)) * RAD, (17 + 27 * along(s, 5.6)) * RAD); }
  /* the same stars as in the film, brightest first, six bytes each */
  var sky = null, night = document.createElement('canvas'), asked4 = false;
  function heaven() { if (asked4) return; asked4 = true; fetch('film/cielo.bin').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { var D = new DataView(b), n = Math.min(3000, Math.floor(b.byteLength / 6)); sky = []; for (var i = 0; i < n; i++) { var a = D.getUint16(6 * i, true) / 32768 * Math.PI, d = D.getInt16(6 * i + 2, true) / 32767 * Math.PI / 2, c = D.getUint8(6 * i + 5) / 100 - .5; sky.push([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d), D.getUint8(6 * i + 4) / 28 - 2, c < .3 ? '#c4d8ff' : c < .8 ? '#fff4e4' : '#ffd3a0']); } night.key = ''; if (on) draw(); }).catch(function () { asked4 = false; }); }
  function stars2(g, w, h, r) {
    if (!sky) return; var key = [A, E, w, h, r].join(); if (night.key !== key) { night.key = key; night.width = Math.round(w * r); night.height = Math.round(h * r); var c = night.getContext('2d'), F = h / 2 / Math.tan(20 * RAD); c.setTransform(r, 0, 0, r, 0, 0);
      sky.forEach(function (s) { var z = N[0] * s[0] + N[1] * s[1] + N[2] * s[2]; if (z > -.05) return; var x = w / 2 - F * (R[0] * s[0] + R[1] * s[1]) / z, y = h / 2 + F * (U[0] * s[0] + U[1] * s[1] + U[2] * s[2]) / z; if (x < 0 || y < 0 || x > w || y > h) return; c.globalAlpha = Math.min(.8, .62 * Math.pow(10, -.11 * s[3])); c.fillStyle = s[4]; c.beginPath(); c.arc(x, y, Math.max(.45, 1.35 - .14 * s[3]), 0, 7); c.fill(); }); }
    g.drawImage(night, 0, 0, w, h);
  }
  function live(yes) { if (yes === on) return; on = yes; box.hidden = !yes; $('film').classList.toggle('away', yes); $('cap').hidden = false; if (yes) { join(); heaven(); asked = true; film.pause(); asked = false; caption(); wide = 0; clock = 0; draw(); wake(); } else { caption(); if (!stopped && !calm.matches) film.play(); } }
  function wake() { if (!raf && on && !document.hidden) { was = 0; raf = requestAnimationFrame(tick); } }
  function tick(t) { raf = 0; if (!on || document.hidden) return; var d = was ? Math.min(.1, (t - was) / 1000) : 0; was = t; clock += d; draw(); if (!calm.matches || Math.abs(draw.goal / wide - 1) > .002) wake2(); }
  function wake2() { if (!raf) raf = requestAnimationFrame(tick); }
  function draw() {
    var w = cv.clientWidth, h = cv.clientHeight, r = Math.min(devicePixelRatio || 1, 2), g = cv.getContext('2d'); if (!w || !run) return; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    g.setTransform(r, 0, 0, r, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#0b0c0f'; g.fillRect(0, 0, w, h);
    if (calm.matches) eye(EYE[0], EYE[1]); else if (Math.abs(A - EYE[0]) + Math.abs(E - EYE[1]) > .001) eye(A + (EYE[0] - A) * .06, E + (EYE[1] - E) * .06); stars2(g, w, h, r);
    var keys = ['euler', 'cromer', 'verlet'], n = run.year, X = w / 2, Y = h * .5, top = Math.max(two.farthest(run.euler, n), exact.aphelion) / 1e9, k = Math.min(w * .43 / top, h * .42 / (top * .8)); draw.goal = k; wide = wide && !calm.matches ? wide + (k - wide) * .16 : k; k = wide; var D = 620;
    function P(q) { var x = q[0] / 1e9, y = q[1] / 1e9, z = D / (D - (N[0] * x + N[1] * y)); return [X + k * z * (R[0] * x + R[1] * y), Y - k * z * (U[0] * x + U[1] * y)]; }
    function trace(p, a, b, first) { g.beginPath(); for (var i = a; i <= b; i++) { var q = P(p[i]); g[i === a && !first ? 'moveTo' : 'lineTo'](q[0], q[1]); } }
    /* the true orbit, a thin pale line as in the film */
    g.lineCap = 'round'; g.lineWidth = 1.3; g.strokeStyle = 'rgba(201,210,220,.5)'; g.beginPath(); for (var i = 0; i <= 180; i++) { var f = i / 90 * Math.PI, q = P([exact.a * (Math.cos(f) - exact.e), exact.b * Math.sin(f)]); g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } g.stroke(); g.lineJoin = 'round';
    /* once drawn whole, then again step by step at the pace of the film */
    var year = n * run.dt / 86400, go = year / PACE, c = clock < HOLD || calm.matches ? 1 : Math.min(1, ((clock - HOLD) % (go + HOLD)) / go), at = c * n, m = Math.min(n - 1, Math.floor(at)), u = at - m, gap = 2 * Math.PI * 108 * k / n;
    g.globalCompositeOperation = 'lighter'; keys.forEach(function (key) { var p = run[key], a = P(p[m]), z = P(p[m + 1]), e = [a[0] + (z[0] - a[0]) * u, a[1] + (z[1] - a[1]) * u]; g.strokeStyle = INK[key];
      if (c < 1) { g.globalAlpha = .3; g.lineWidth = 1.4; trace(p, m, n); g.stroke(); } trace(p, 0, m); g.lineTo(e[0], e[1]); g.globalAlpha = .13; g.lineWidth = 9; g.stroke(); g.globalAlpha = .92; g.lineWidth = 2.2; g.stroke();
      if (gap > 5) { g.fillStyle = INK[key]; g.globalAlpha = 1; for (i = 0; i <= m; i++) { q = P(p[i]); g.beginPath(); g.arc(q[0], q[1], Math.min(4, gap * .3), 0, 7); g.fill(); } }
      ball(g, e[0], e[1], Math.max(6, h * .0115), INK[key], 4); });
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; sun(g, X, Y, Math.max(13, Math.min(w, h) * .038));
  }
  function sun(g, x, y, r) { var s = g.createRadialGradient(x, y, r * .8, x, y, r * 4); s.addColorStop(0, 'rgba(255,178,62,.42)'); s.addColorStop(.3, 'rgba(255,170,60,.13)'); s.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = s; g.beginPath(); g.arc(x, y, r * 4, 0, 7); g.fill(); s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, '#fff6dc'); s.addColorStop(.55, '#ffe9a8'); s.addColorStop(.86, '#ffcf6a'); s.addColorStop(1, '#f3ac40'); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function ball(g, x, y, r, colour, glow) { g.globalAlpha = 1; var s = g.createRadialGradient(x, y, r * .5, x, y, r * glow); s.addColorStop(0, colour + '80'); s.addColorStop(.35, colour + '2a'); s.addColorStop(1, colour + '00'); g.fillStyle = s; g.beginPath(); g.arc(x, y, r * glow, 0, 7); g.fill(); s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, '#ffffff'); s.addColorStop(.45, '#ffffff'); s.addColorStop(1, colour); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  $('livenow').textContent = say('One Venus year', 'Un anno di Venere');
  dt.addEventListener('input', function () { venus(); if (shown !== 'venus') take(blocks[0]); live(true); clock = 0; draw(); wake(); });
  dt.addEventListener('change', function () { if (+dt.value === HOME && !film.failed) live(false); });
  $('back').addEventListener('click', function () { dt.value = HOME; venus(); if (film.failed) shown = ''; live(false); show('venus', true); if (!calm.matches) film.play(); });
  document.addEventListener('visibilitychange', wake);

  /* ---- 1a: the error in the energy, in step with the film ---- */
  var paper = $('chart'), marks = null, NS = 'http://www.w3.org/2000/svg';
  function chart() {
    var W = paper.clientWidth, H = paper.clientHeight, em = parseFloat(getComputedStyle(paper).fontSize); if (!W) return; var x0 = em * 4.95, x1 = W - em * 5, y0 = em * .8, y1 = H - em * 1.7, lo = -7, n = run.n;
    var Y = function (e) { return y1 - (Math.max(lo, Math.log10(e || 1e-99)) - lo) / -lo * (y1 - y0); }, s = '', at = function (days) { return x0 + days / DAYS * (x1 - x0); };
    [1, 1e-2, 1e-4, 1e-6].forEach(function (g) { s += '<path class="grid" d="M' + x0 + ' ' + Y(g).toFixed(1) + 'H' + x1.toFixed(1) + '"/><text x="' + (x0 - em * .55).toFixed(1) + '" y="' + (Y(g) + em * .34).toFixed(1) + '" text-anchor="end">' + num(g * 100, g < 1e-5 ? 4 : g < 1e-3 ? 2 : 0) + NB + '%</text>'; });
    [1, 2, 3].forEach(function (a) { s += '<path class="grid" d="M' + at(a * 365).toFixed(1) + ' ' + y1.toFixed(1) + 'v6"/><text x="' + at(a * 365).toFixed(1) + '" y="' + (H - em * .3).toFixed(1) + '" text-anchor="middle">' + a + (a === 3 ? say(' years', ' anni') : '') + '</text>'; });
    s += '<path class="grid" d="M' + x0 + ' ' + y1.toFixed(1) + 'H' + x1.toFixed(1) + '"/>'; marks = [];
    ['euler', 'cromer', 'verlet'].forEach(function (k, j) {
      var e = run.energy[k], b = '', hop = Math.max(1, Math.floor(n / 600)), end = Y(e.top[n]); for (var i = 1; i <= n; i += hop) b += (b ? 'L' : 'M') + (x0 + i / n * (x1 - x0)).toFixed(1) + ' ' + Y(e.top[i]).toFixed(1);
      s += '<g class="' + 'ecv'[j] + '"><path d="' + b + '" stroke-width="1" opacity=".5"/><path clip-path="url(#till)" d="' + b + '" stroke-width="3"/><circle r="5"/><text class="n" x="' + (x0 + em * 3).toFixed(1) + '" y="' + (Math.max(end, y0) + em * (end < em * 2.4 ? 1.9 : -.6)).toFixed(1) + '">' + [say('Euler', 'Eulero'), say('Euler-Cromer', 'Eulero-Cromer'), 'Verlet'][j] + '</text><text class="n val" x="' + W + '" text-anchor="end"></text></g>'; marks.push({ top: e.top, Y: Y });
    });
    paper.innerHTML = '<svg xmlns="' + NS + '" aria-hidden="true"><defs><clipPath id="till"><rect x="0" y="0" height="' + H + '" width="0"/></clipPath></defs>' + s + '</svg>'; marks.x0 = x0; marks.x1 = x1; marks.em = em; marks.rect = paper.querySelector('rect'); marks.dots = all('circle', paper); marks.vals = all('.val', paper); marks.said = [];
    now(on || calm.matches || shown !== 'venus' ? 1e9 : film.time);
  }
  function now(years) { if (!marks) return; var p = Math.min(1, years * 365 / DAYS), i = Math.max(1, Math.round(p * run.n)), x = marks.x0 + i / run.n * (marks.x1 - marks.x0); marks.rect.setAttribute('width', x.toFixed(1)); marks.forEach(function (m, j) { var e = m.top[i], y = m.Y(e), t = share(e).replace(/^\D+/, '< '); marks.dots[j].setAttribute('cx', x.toFixed(1)); marks.dots[j].setAttribute('cy', y.toFixed(1)); if (marks.said[j] !== t) { marks.said[j] = t; marks.vals[j].textContent = t; } marks.vals[j].setAttribute('y', (Math.max(y, marks.em * .7) + marks.em * .34).toFixed(1)); }); }

  /* ---- numbers that run with the film ---- */
  var APART = [3.73,3.73,3.75,3.79,3.86,4.04,4.03,4.27,4.46,4.6,4.7,4.77,4.83,4.92,5.18,4.89,4.85,4.92,4.99,5.06,5.16,5.5,5.13,5.04,5.09,5.16,5.24,5.34,5.7,5.39,5.56,5.77,5.95,5.87,6.04,6.27,6.32,6.1,6.14,6.17,6.2,6.32,6.5,6.44,6.3,6.31,6.33,6.35,6.48,6.69,6.47,6.43,6.45,6.48,6.52,6.59,6.78,6.71,6.87,6.97,7.02,7.06,7.14,7.23,7.3,7.38,7.48,7.59,7.69,7.79,7.89,8.01,8.15,8.15,8.28,8.36,8.47,8.66,8.77,8.85,8.94,9.04,9.11,9.17,9.21,9.28,9.46,9.52,9.47,9.48,9.42,9.51,9.63,9.69,9.74,9.78,9.82,9.84,9.86,9.87,9.88,9.88,9.89,9.95,9.98,9.97,9.96,9.97,9.98,9.99,10,10,10,10.01,10,9.99,9.93,9.9,9.89,9.88,9.88,9.89,9.91,9.92,9.92,9.91,9.88,9.83,9.78,9.71,9.64,9.63,9.64,9.63,9.61,9.54,9.64,9.65,9.62,9.67,9.7,9.71,9.7,9.75,9.76,9.71,9.7,9.73,9.77,9.82,9.87,9.92,9.96,10,10.02,10.02,10.01,9.97,9.92,9.86,9.9,9.93,9.94,9.95,9.95,9.94,9.92,9.89,9.84,9.76,9.64,9.46,9.44,9.36,9.17,9.37,9.49,9.61,9.68,9.76,9.85,9.86,9.89,9.92,9.95,9.98,10,10.03,10.07,10.1,10.11], FAR = 4, apart = $('apart');
  function gap(years) { if (!APART.length) return; var k = Math.max(0, Math.min(APART.length - 1.001, years / APART.step)), i = Math.floor(k), km = Math.pow(10, APART[i] + (APART[i + 1] - APART[i]) * (k - i)), d = Math.pow(10, Math.max(0, Math.floor(Math.log10(km)) - (km < 1e4 ? 3 : 1))), t = num(Math.round(km / d) * d, 0) + NB + 'km'; if (apart.textContent !== t) apart.textContent = t; }
  APART.step = 4.0758;
  film.on('time', function (t) { if (shown === 'venus') now(calm.matches && !film.playing ? 1e9 : t); else if (shown === 'twins') gap(t); });

  /* ---- 1b: one line for each step tried; the film knows where each begins ---- */
  var tries = all('.tries button');
  tries.forEach(function (b) { b.addEventListener('click', function () { show('steps'); var go = function () { var e = (film.data && film.data.events || []).filter(function (q) { return q.id === b.dataset.at; })[0]; if (e) { film.go(e.frame); if (!calm.matches) film.play(); } else if (!film.data) setTimeout(go, 120); }; go(); }); });
  film.on('event', function (e) { if (shown === 'steps') tries.forEach(function (b) { var is = !!e && b.dataset.at === e.id; b.classList.toggle('now', is); if (is) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); });

  /* ---- 2a: the # that switches a start on ---- */
  var starts = all('.start'), nine = $('nine');
  function choose(s) { var b = s.querySelector('button'), y = b.getBoundingClientRect().top; starts.forEach(function (o) { var is = o === s; o.classList.toggle('on', is); o.querySelector('button').setAttribute('aria-pressed', String(is)); }); scrollBy(0, b.getBoundingClientRect().top - y); held = { y: scrollY }; nine.dataset.film = s.dataset.v; take(nine, true); }
  starts.forEach(function (s) { s.querySelector('button').addEventListener('click', function () { choose(s); }); });

  venus(); if (APART.length) gap(300); read(); if (!active) take(blocks[0]);
  new ResizeObserver(function () { chart(); if (on) draw(); }).observe(paper); new ResizeObserver(function () { if (on) draw(); }).observe(cv); if (document.fonts) document.fonts.ready.then(chart);
  addEventListener('load', function () { setTimeout(function () { ['steps', 'kepler', 'lagrange'].forEach(function (n) { new Image().src = 'film/' + n + '-q.webp'; }); }, 1500); });
  window.FC = { film: film, state: function () { return { shown: shown, live: on, playing: film.playing, time: film.time, frame: film.frame, failed: film.failed, active: active && (active.id || 'first') }; } };
})();
