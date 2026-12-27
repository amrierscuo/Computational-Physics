// the real sky, as whoever moves at v sees it: aberration, Doppler shift, a metre and a clock
(() => {
  const R = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], it = window.CP_LANGUAGE === 'it';
  const fermo = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // indices as in print: u_x, A^μ, g_μν. In a formula no line ends after the bar of a fraction, before a unit or inside a short bracket. A solution is set when it is opened
  const insieme = /(?:\/ ?)?[^\s()/]*\((?:[^()]|\([^()]*\)){1,15}\)(?: (?:[Gk]e?V|[ckn]?m|μ?s)(?![\w'(]))?|\/ ?\S|\S+ (?:[Gk]e?V|[ckn]?m|μ?s)(?![\w'(])/g, formula = n => n.parentNode.className === 'formula';
  const stampa = e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), righe = []; while (w.nextNode()) if (formula(w.currentNode) || /[_^][A-Za-zμ⊥2(]|[ₓᵧ]/.test(w.currentNode.data)) righe.push(w.currentNode);
  righe.forEach(n => { const s = document.createElement('span'); s.textContent = n.data; s.innerHTML = (formula(n) ? s.innerHTML.replace(insieme, '<span>$&</span>') : s.innerHTML).replace(/ₓ/g, '_x').replace(/ᵧ/g, '_y').replace(/([_^])([A-Za-z]+|[μν⊥2]+|\([^)]*\))/g, (m, a, x) => a === '_' ? `<sub>${x}</sub>` : `<sup>${x}</sup>`); n.replaceWith(...s.childNodes) }) };
  $$('.testo-esercizio').forEach(e => stampa(e));

  // solutions
  const parole = it ? ['Mostra Soluzione', 'Nascondi Soluzione'] : ['Show Solution', 'Hide Solution'];
  $$('.soluzione-toggle').forEach(b => { b.setAttribute('aria-expanded', 'false'); b.addEventListener('click', () => stampa(b.nextElementSibling), { once: true }); b.addEventListener('click', () => { const o = b.nextElementSibling.classList.toggle('open'); b.textContent = parole[+o]; b.setAttribute('aria-expanded', o); guarda(true) }) });

  // speed: kept as rapidity, so c is never reached
  let ora = 0, meta = 0, mano = false, qui = null, aperto = null;
  const MAX = Math.atanh(.998), metro = $('.metro'), dice = $$('.misura span'), detto = $('.detto');
  const scrivi = () => { const b = Math.tanh(ora), g = Math.cosh(ora), c = n => it ? n.replace('.', ',') : n; R.style.setProperty('--corto', (1 / g).toFixed(5)); dice[0].textContent = 'v = ' + c(b < .0005 && b > 0 ? b.toFixed(4) : String(+b.toFixed(3))) + ' c'; dice[1].textContent = 'γ = ' + c(String(+g.toFixed(2))); metro.setAttribute('aria-valuenow', b.toFixed(3)); metro.setAttribute('aria-valuetext', dice[0].textContent);
    // at rest the gesture, in motion what it does to a metre and to a second
    const cm = c(String(+(100 / g).toFixed(g > 10 ? 1 : 0))), s = dice[1].textContent.slice(4);
    detto.textContent = ora ? it ? `Un metro è ${cm} cm, un secondo dura ${s} s` : `A metre is ${cm} cm, a second lasts ${s} s` : !gl ? metro.getAttribute('aria-label') : it ? 'Trascina il metro e vedi il cielo a velocità v' : 'Drag the metre to see the sky at speed v' };
  const va = r => { meta = Math.max(0, Math.min(MAX, r)); sveglia() };
  const tira = e => { const q = metro.getBoundingClientRect(), l = (e.clientX - q.left - q.width * .0205) / (q.width * .963); mano = true; ora = meta = Math.min(MAX, Math.acosh(1 / Math.max(.0633, Math.min(1, l)))); scrivi(); sveglia() };
  metro.addEventListener('pointerdown', e => { metro.setPointerCapture(e.pointerId); tira(e) });
  metro.addEventListener('pointermove', e => { if (metro.hasPointerCapture(e.pointerId)) tira(e) });
  metro.addEventListener('keydown', e => { const k = { ArrowRight: .1, ArrowUp: .1, ArrowLeft: -.1, ArrowDown: -.1, Home: -9, End: 9 }[e.key]; if (k) { e.preventDefault(); mano = true; va(meta + k) } });

  // the exercise in front of the reader decides what is in the sky and how fast we go
  const es = $$('.esercizio'), fine = $('footer');
  function guarda(tocco) {
    const m = innerHeight * .4; let q = null; for (const e of [...es, fine]) { const r = e.getBoundingClientRect(); if (r.top < m && r.bottom > m) q = e }
    R.classList.toggle('oltre', scrollY > innerHeight * .45);
    if (q !== qui) { qui = q; $$('.vista').forEach(v => v.classList.toggle('ora', v.parentElement === q)); R.classList.toggle('figura', !!q && !!$('.vista', q)) }
    const s = q && $('.soluzione.open', q) ? q : null; if (s !== aperto || tocco) { if (s !== aperto) mano = false; aperto = s; if (!mano) va(s ? Math.atanh(+s.dataset.v || 0) : 0) }
  }
  addEventListener('scroll', () => guarda(), { passive: true }); addEventListener('resize', () => { misura(); guarda(); sveglia() });

  // clocks: the station's shows the time of day, the chronometer lives at the speed of the page
  const lanc = $$('.orologio img'), sec = $('.crono img+img'), crono = $('.crono'); let proprio = 0, tac = 0, audio, colpo;
  const suona = () => { if (!colpo) return; const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = colpo[0]; g.gain.value = .5; s.connect(g).connect(audio.destination); s.start(0, colpo[1], .2) };
  crono.addEventListener('click', async () => { if (crono.getAttribute('aria-pressed') === 'true') { colpo = null; crono.setAttribute('aria-pressed', 'false'); return } crono.setAttribute('aria-pressed', 'true');
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); const b = await fetch('cielo/battito.mp3').then(r => r.arrayBuffer()), d = await new Promise((si, no) => audio.decodeAudioData(b, si, no)), x = d.getChannelData(0); let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); let i = 0; while (Math.abs(x[i]) < p * .4) i++; if (crono.getAttribute('aria-pressed') === 'true') colpo = [d, Math.max(0, i / d.sampleRate - .006)] } catch { crono.setAttribute('aria-pressed', 'false') } });
  function orologi(dt) { proprio += dt / Math.cosh(ora); const t = Math.floor(proprio * 2); if (t !== tac) { tac = t; sec.style.transform = `rotate(${t * 3}deg)`; suona() } const d = new Date, h = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; if (lanc[1]) { lanc[1].style.transform = `rotate(${h / 2}deg)`; lanc[2].style.transform = `rotate(${h * 6}deg)` } }

  // the sky
  const cv = $('#cielo'), gl = cv.getContext('webgl', { antialias: false, alpha: false }); let cielo = null, w = 0, h = 0, centro = [.5, .5], giro = 0;
  const COMUNE = `precision highp float;uniform float b,g;uniform vec2 c,s;uniform mat3 M;
   vec3 bb(float t){t=clamp(t,900.,60000.)/100.;float r=t<66.?1.:clamp(1.293*pow(t-60.,-.1332),0.,1.);float v=t<66.?clamp(.39*log(t)-.632,0.,1.):clamp(1.13*pow(t-60.,-.0755),0.,1.);float a=t>=66.?1.:t<=19.?0.:clamp(.543*log(t-10.)-1.196,0.,1.);return vec3(r,v,a);}
   float vis(float t){return 1./(exp(min(26160./t,60.))-1.);}`;
  function programma(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, COMUNE + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); gl.attachShader(p, o) } gl.linkProgram(p); return p }
  function misura() { const d = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight; cv.width = w * d; cv.height = h * d; centro = w > 1000 ? [.785, .4] : [.5, .2] }
  async function apri() {
    if (!gl) return; const dati = new DataView(await fetch('cielo/stelle.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer() })), n = dati.byteLength / 6, a = new Float32Array(n * 5), G = Math.PI / 180;
    for (let i = 0; i < n; i++) { const ra = dati.getUint16(i * 6, true) / 100 * G, de = dati.getInt16(i * 6 + 2, true) / 100 * G, m = dati.getInt8(i * 6 + 4) / 16, bv = dati.getInt8(i * 6 + 5) / 50; a.set([Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de), 10 ** (-.4 * m), 4600 * (1 / (.92 * bv + 1.7) + 1 / (.92 * bv + .62))], i * 5) }
    const stelle = programma(`attribute vec3 p;attribute vec2 q;uniform float px;varying vec4 k;void main(){vec3 n=M*p;float D=g*(1.+b*n.z),z=(n.z+b)/(1.+b*n.z);vec2 e=n.xy/D;
      float f=1.7*q.x*vis(q.y*D)/vis(q.y)/(D*D),l=pow(f,.34);gl_Position=vec4(c*(1.+z)+e*s,0.,1.+z);if(z<-.6)gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=clamp(1.4+9.*l,1.5,20.)*px;k=vec4(bb(q.y*D),clamp(l*2.1,.05,1.));}`,
      `varying vec4 k;void main(){float r=length(gl_PointCoord-.5)*2.,a=exp(-r*r*7.)+.12*max(0.,1.-r);gl_FragColor=vec4(mix(k.rgb,vec3(1.),.45*exp(-r*r*18.))*a*k.a,1.);}`);
    const fondo = programma(`attribute vec2 p;varying vec2 x;void main(){x=p;gl_Position=vec4(p,0.,1.);}`,
      `varying vec2 x;uniform sampler2D T;void main(){vec2 e=(x-c)/s;float r=dot(e,e),z=(1.-r)/(1.+r);vec3 o=vec3(e*(1.+z),z);float D=1./(g*(1.-b*z)),y=(z-b)/(1.-b*z);vec3 n=vec3(o.xy*D,y)*M;
       vec3 t=texture2D(T,vec2(fract(.5-atan(n.y,n.x)/6.2831853),.5-asin(clamp(n.z,-1.,1.))/3.14159265)).rgb;float u=vis(5200.*D)/vis(5200.);t*=bb(5200.*D)/bb(5200.)*u*.62;gl_FragColor=vec4(t/(1.+max(max(t.r,t.g),t.b)*.95)+vec3(.012,.015,.03),1.);}`);
    const A = gl.createBuffer(), B = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, A); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, B); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
    const im = new Image; im.onload = () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); sveglia() }; im.src = 'cielo/vialattea.webp'; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    cielo = { stelle, fondo, A, B, n }; sveglia();
  }
  function disegna() {
    if (!cielo || gl.isContextLost()) return; const be = Math.tanh(ora), ga = Math.cosh(ora), k = 2.15 * (w > 1000 ? 1 : 1.25), H = Math.max(h, w * .55), s = [k * H / w, k * H / h], c = [centro[0] * 2 - 1, 1 - centro[1] * 2];
    // forward = Orion's belt, up = north, then a slow roll
    const ra = 84 * Math.PI / 180, de = -.02, f = [Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)], r0 = [Math.sin(ra), -Math.cos(ra), 0], u0 = [r0[1] * f[2] - r0[2] * f[1], r0[2] * f[0] - r0[0] * f[2], r0[0] * f[1] - r0[1] * f[0]], C = Math.cos(giro), S = Math.sin(giro), r = r0.map((x, i) => C * x + S * u0[i]), u = u0.map((x, i) => C * x - S * r0[i]);
    const M = [r[0], u[0], f[0], r[1], u[1], f[1], r[2], u[2], f[2]]; gl.viewport(0, 0, cv.width, cv.height);
    for (const [p, uno] of [[cielo.fondo, 1], [cielo.stelle, 0]]) { gl.useProgram(p); const U = n => gl.getUniformLocation(p, n); gl.uniform1f(U('b'), be); gl.uniform1f(U('g'), ga); gl.uniform2fv(U('c'), c); gl.uniform2fv(U('s'), s); gl.uniformMatrix3fv(U('M'), false, M);
      const P = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(P);
      if (uno) { gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, cielo.B); gl.vertexAttribPointer(P, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3) }
      else { gl.uniform1f(U('px'), cv.width / w); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindBuffer(gl.ARRAY_BUFFER, cielo.A); gl.vertexAttribPointer(P, 3, gl.FLOAT, false, 20, 0); const Q = gl.getAttribLocation(p, 'q'); gl.enableVertexAttribArray(Q); gl.vertexAttribPointer(Q, 2, gl.FLOAT, false, 20, 12); gl.drawArrays(gl.POINTS, 0, cielo.n); gl.disableVertexAttribArray(Q) } }
  }
  let prima = 0, ultimo = 0, sporco = true; const sveglia = () => { sporco = true };
  function passo(t) {
    requestAnimationFrame(passo); const dt = Math.min(.25, (t - prima) / 1000 || 0); prima = t; orologi(dt);
    if (Math.abs(meta - ora) > 1e-5) { ora = fermo ? meta : ora + (meta - ora) * (1 - Math.exp(-dt * 3.4)); if (Math.abs(meta - ora) < (meta && meta < .01 ? 1e-5 : .0015)) ora = meta; scrivi(); sporco = true }
    if (!fermo) giro += dt * 2 * Math.PI / 540; if (sporco || !fermo && t - ultimo > 48) { sporco = false; ultimo = t; disegna() }
  }
  // a device short of memory can take the sky away: when it gives it back, the sky is built again
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cielo = null }); cv.addEventListener('webglcontextrestored', () => apri().catch(() => { }));
  misura(); scrivi(); guarda(); apri().catch(() => { }); requestAnimationFrame(passo);
})();
