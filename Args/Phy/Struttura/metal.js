// The parts of the recorder, shared by the page and by the game: painted metal around real buttons, letters made of dots.
// The graphics card draws a plate as large as the host: rivets, bevels, worn paint,
// a hole behind every [data-cut], a raised key under every [data-key]. The light of the page follows the pointer.
// Without WebGL nothing happens and the plain style of the page stays.
window.Metal = (() => {
  const PAINT = { blue: [.040, .076, .270], orange: [.560, .080, .014], yellow: [.800, .300, .016], steel: [.110, .135, .230], red: [.430, .010, .020], pink: [.62, .02, .22] };
  const N = 9;
  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `precision highp float;
uniform vec2 S;uniform float D;uniform vec4 B[${N}];uniform vec4 K[${N}];uniform vec3 T[${N}];uniform vec3 L;uniform vec3 C;uniform float F;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+17.;a*=.5;}return v;}
float box(vec2 p,vec4 r,float k){vec2 h=r.zw*.5,q=abs(p-r.xy-h)-h+k;return length(max(q,0.))+min(max(q.x,q.y),0.)-k;}
// distance from the nearest rivet of the frame
vec2 rivet(vec2 p){float m=F*.5;vec2 n=max(floor((S-2.*m)/54.+.5),1.),s=(S-2.*m)/n,o=mod(p-m+s*.5,s)-s*.5,e=vec2(p.x<S.x*.5?p.x-m:p.x-S.x+m,p.y<S.y*.5?p.y-m:p.y-S.y+m),a=vec2(o.x,e.y),b=vec2(e.x,o.y);return dot(a,a)<dot(b,b)?a:b;}
float height(vec2 p){
  float d=box(p,vec4(0,0,S),11.),h=4.5*smoothstep(0.,5.,-d),f=box(p,vec4(F,F,S-2.*F),6.);
  h-=2.6*smoothstep(1.6,-1.6,f);h-=.9*smoothstep(1.1,0.,abs(f+5.));
  vec2 r=rivet(p);float q=dot(r,r);h+=2.9*sqrt(max(0.,1.-q/20.))-.8*smoothstep(3.,0.,abs(sqrt(q)-5.4));
  for(int i=0;i<${N};i++){float u=box(p,B[i],K[i].w);
    if(K[i].x>1.5){u=max(u,(B[i].x-p.x+(p.y-B[i].y)*.55)*.88);h=mix(h,4.9,smoothstep(.6,-.6,u))+1.5*smoothstep(0.,-1.8,u);vec2 c=p-B[i].xy-vec2(B[i].z-11.,B[i].w*.5);h+=1.9*sqrt(max(0.,1.-dot(c,c)/11.));}
    else if(K[i].x>.5){h-=4.2*smoothstep(4.2,2.2,u)*smoothstep(-1.,.6,u);h=mix(h,1.9,smoothstep(.6,-.6,u));h+=(5.2-4.4*K[i].y)*smoothstep(0.,-3.4,u)-.9*smoothstep(-5.,-60.,u);}
    else if(K[i].x>-.5)h-=5.5*smoothstep(1.4,-2.4,u);}
  return h+.16*noise(p*.55);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y*D-gl_FragCoord.y)/D;float e=.6,h=height(p),x1=height(p+vec2(e,0)),x0=height(p-vec2(e,0)),y1=height(p+vec2(0,e)),y0=height(p-vec2(0,e));
  vec2 g=vec2(x1-x0,y1-y0)/(2.*e);float lap=(x1+x0+y1+y0-4.*h)/(e*e),slope=length(g);
  vec3 n=normalize(vec3(-g*.72,1.)),paint=vec3(${PAINT.blue});float up=0.;
  for(int i=0;i<${N};i++)if(K[i].x>.5){float u=box(p,B[i],K[i].w);if(K[i].x>1.5)u=max(u,(B[i].x-p.x+(p.y-B[i].y)*.55)*.88);float k=smoothstep(.5,-.5,u);paint=mix(paint,T[i],k);up=max(up,k);paint*=1.-k*.30*K[i].y;}
  float m=fbm(p*.045+3.),s=fbm(p*vec2(.42,.36)+9.);
  paint*=.72+.62*m;paint=mix(paint,paint*vec3(.62,.72,.9),smoothstep(.52,.8,fbm(p*.11+40.))*.6*(1.-up));
  // the paint goes first on the edges, then along a few scratches
  float zone=smoothstep(.40,.66,fbm(p*.052+20.)),wear=smoothstep(.60,.76,s*.56+clamp(-lap*.30,0.,.46)*(.18+.82*zone)+.10*zone),a=.42,ca=cos(a),sa=sin(a);vec2 z=mat2(ca,-sa,sa,ca)*p;
  float cut=smoothstep(.962,.985,noise(vec2(z.x*.020+4.,z.y*.92)))*smoothstep(.50,.68,noise(p*.031+7.));z=mat2(ca,sa,-sa,ca)*p;
  cut+=smoothstep(.970,.988,noise(vec2(z.x*.026+31.,z.y*1.10)))*smoothstep(.55,.70,noise(p*.027+70.));
  wear=clamp(wear+cut*.6*(1.-.7*up),0.,1.);
  float dirt=clamp(lap*.34,0.,1.)*.8+smoothstep(.58,.30,m)*.34;
  vec3 steel=vec3(.40,.43,.47)*(.7+.5*s),base=mix(paint,steel,wear*.85)*(1.-dirt*.8);
  vec3 l=normalize(vec3(-.42,-.72,.62)),v=vec3(0,0,1),q=normalize(l+v);
  float df=max(dot(n,l),0.),sp=pow(max(dot(n,q),0.),mix(30.,14.,wear))*mix(.10,.42,wear);
  float in_=smoothstep(1.,-1.,box(p,vec4(F,F,S-2.*F),6.))*(1.-up);base*=1.-.34*in_;vec3 o=base*(.30+1.75*df)+vec3(.80,.88,1.)*sp;
  // what the glossy paint sees above it: a pale window and the dark of the room
  float r=reflect(-v,n).y;o+=base*.7*smoothstep(-.15,-.75,r)+vec3(.05,.06,.10)*smoothstep(-.35,-.62,r);
  vec3 w=vec3(L.xy-p,46.);float at=L.z/(1.+dot(w,w)/9000.);w=normalize(w);o+=C*at*(base*3.2*max(dot(n,w),0.)+.75*pow(max(dot(n,normalize(w+v)),0.),36.));
  float al=smoothstep(.6,-.6,box(p,vec4(0,0,S),11.));o=pow(o/(1.+o*.18),vec3(1./2.2));gl_FragColor=vec4(o*al,al);
}`;
  // one drawing board for every plate of the page
  let gl, prog, board, at = {}, lives = 3, ready = false;
  const plates = [];
  function open() {
    if (gl !== undefined) return ready && gl;
    try {
      board = document.createElement('canvas');
      gl = board.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }) || null;
      if (!gl) return gl;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
      const card = gl, done = gl.getExtension('KHR_parallel_shader_compile')?.COMPLETION_STATUS_KHR, t0 = performance.now();
      (function look() { if (gl !== card) return; const t = performance.now() - t0; if (done ? t < 9000 && !gl.getProgramParameter(prog, done) : t < 500) return setTimeout(look, 40); try { begin(); ready = true; plates.forEach(f => f()); } catch (e) { console.warn('metal:', e.message); gl = null; } })();
      // the card can be taken away: the painting is wiped, the plain style is back, and a new board is tried a little later
      board.addEventListener('webglcontextlost', () => { ready = false; gl = lives-- > 0 ? undefined : null; document.querySelectorAll('canvas.metal').forEach(c => { c.width = c.width; }); document.querySelectorAll('.lit').forEach(h => h.classList.remove('lit')); setTimeout(() => plates.forEach(f => f()), 900); });
    } catch (e) { console.warn('metal:', e.message); gl = null; }
    return ready && gl;
  }
  function begin() {
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog) || gl.getAttachedShaders(prog).map(o => gl.getShaderInfoLog(o)).join(' '));
      gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
      for (const n of ['S', 'D', 'B', 'K', 'T', 'L', 'C', 'F']) at[n] = gl.getUniformLocation(prog, n);
  }
  function Metal(host, { frame = 16, light = () => [1, .17, .75] } = {}) {
    const face = document.createElement('canvas'), pen = face.getContext('2d'); face.className = 'metal'; face.setAttribute('aria-hidden', 'true'); host.prepend(face);
    let parts = [], W = 0, H = 0, x = -400, y = -400, near = 0, due = 0;
    function measure() {
      const o = host.getBoundingClientRect(); W = host.offsetWidth; H = host.offsetHeight; if (!W || !H) return; const z = W / o.width;
      parts = [...host.querySelectorAll('[data-cut],[data-key],[data-plate]')].slice(0, N).map(e => { const r = e.getBoundingClientRect(); return { e, r: [(r.left - o.left) * z, (r.top - o.top) * z, r.width * z, r.height * z], kind: 'cut' in e.dataset ? 0 : 'key' in e.dataset ? 1 : 2, round: +(e.dataset.round || 6) }; });
    }
    function draw() {
      due = 0; if (!W || !H || !open()) return; const D = Math.min(2, devicePixelRatio || 1), w = Math.round(W * D), h = Math.round(H * D);
      if (board.width < w || board.height < h) { board.width = Math.max(board.width, w); board.height = Math.max(board.height, h); }
      const b = [], k = [], t = [];
      for (let i = 0; i < N; i++) { const p = parts[i]; if (!p || !p.r[2]) { b.push(-99, -99, 1, 1); k.push(-1, 0, 0, 0); t.push(0, 0, 0); continue; } b.push(...p.r); k.push(p.kind, p.e.classList.contains('down') ? 1 : 0, 0, p.round); t.push(...(PAINT[p.e.dataset.key || p.e.dataset.plate] || PAINT.orange)); }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(at.S, w / D, h / D); gl.uniform1f(at.D, D); gl.uniform1f(at.F, frame); gl.uniform4fv(at.B, b); gl.uniform4fv(at.K, k); gl.uniform3fv(at.T, t); gl.uniform3f(at.L, x, y, near); gl.uniform3fv(at.C, light());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (face.width !== w || face.height !== h) { face.width = w; face.height = h; } pen.clearRect(0, 0, w, h); pen.drawImage(board, 0, board.height - h, w, h, 0, 0, w, h); host.classList.add('lit');
    }
    const ask = () => { due ||= requestAnimationFrame(draw); }; plates.push(ask);
    new ResizeObserver(() => { measure(); ask(); }).observe(host);
    if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { const r = host.getBoundingClientRect(), was = near; x = e.clientX - r.left; y = e.clientY - r.top; near = x > -160 && y > -160 && x < r.width + 160 && y < r.height + 160 ? 1 : 0; if (near || was) ask(); }, { passive: true });
    measure(); ask();
    return { draw: ask, measure: () => { measure(); ask(); } };
  }

  // ---------- letters of 5 x 7 dots, as recorders write them ----------
  const FONT = {};
  'Aehhvhhh Buhhuhhu Cehggghe Duhhhhhu Evgguggv Fvgguggg Gehgnhhe Hhhhvhhh Ie44444e J72222ic Khikokih Lggggggv Mhrllhhh Nhpljhhh Oehhhhhe Puhhuggg Qehhhlid Ruhhukih Sfgge11u Tv444444 Uhhhhhhe Vhhhhha4 Whhhllrh Xhha4ahh Yhha4444 Zv1248gv 0ehjlphe 14c4444e 2eh168gv 3eh161he 426aiv22 5vgu11he 668guhhe 7v124888 8ehhehhe 9ehhf12c :0440440 /122488g -000v000 .00000cc +044v440 >gosusog <137f731 |rrrrrrr *0evvve0'
    .split(' ').forEach(g => { FONT[g[0]] = [...g.slice(1)].map(c => parseInt(c, 32)); });
  function dots(text) {
    let d = '';
    [...text].forEach((c, i) => (FONT[c] || []).forEach((row, y) => { for (let x = 0; x < 5; x++) if (row >> 4 - x & 1) { let n = 1; while (x + n < 5 && row >> 4 - x - n & 1) n++; d += `M${i * 6 + x} ${y}h${n}v1h-${n}z`; x += n; } }));
    return `<svg viewBox="-1 -1 ${text.length * 6 + 1} 9" preserveAspectRatio="xMinYMid" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  const write = (e, text) => { if (e.dataset.text !== text) { e.dataset.text = text; e.innerHTML = text ? dots(text) : ''; } };
  return Object.assign(Metal, { dots, write });
})();
