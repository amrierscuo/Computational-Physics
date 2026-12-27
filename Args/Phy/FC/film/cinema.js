/* cinema.js: stars moving in real space, drawn at any instant and in any shape of frame. WebGL2, no dependencies.
   var c = Cinema(canvas, scene, options): c.play(), c.pause(), c.seek(seconds), c.turn(azimuth, elevation), c.zoom(factor), c.home(), c.resize(), c.destroy()
   The scene, the camera and the numbers it gives back are described in LEGGIMI.md. */
(function (root) {
  'use strict';
  var RAD = Math.PI / 180, FPS = 30, HOLD = 1, FADE = .4, FLOOR = .1, FASTEST = 7.9; /* seconds, seconds, darkest moment of the fades, degrees a second */

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function rgb(c) { var n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  /* ---- numbers ---- */

  /* a smooth curve (cubic Hermite, parabolic slopes) through samples of d numbers at unequal times */
  function curve(T, X, d, straight) {
    var n = T.length, last = 0;
    function find(t) {
      if (n < 2 || t <= T[0]) return 0; if (t >= T[n - 1]) return n - 2;
      if (T[last] <= t && t < T[last + 1]) return last;
      var a = 0, b = n - 1; while (b - a > 1) { var m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } return last = a;
    }
    function slope(i, q) {
      var h, g, p = i * d + q; if (i === 0) return (X[p + d] - X[p]) / (T[1] - T[0]); if (i === n - 1) return (X[p] - X[p - d]) / (T[i] - T[i - 1]);
      h = T[i] - T[i - 1]; g = T[i + 1] - T[i]; return ((X[p] - X[p - d]) / h * g + (X[p + d] - X[p]) / g * h) / (h + g);
    }
    return function (t, out) {
      out = out || []; var i = find(t), q; if (n < 2) { for (q = 0; q < d; q++) out[q] = X[q]; return out; }
      var h = T[i + 1] - T[i], s = clamp((t - T[i]) / h, 0, 1), s2 = s * s, s3 = s2 * s;
      for (q = 0; q < d; q++) { var a = X[i * d + q], b = X[i * d + d + q]; out[q] = straight ? a + (b - a) * s : (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * h * slope(i, q) + (3 * s2 - 2 * s3) * b + (s3 - s2) * h * slope(i + 1, q); }
      return out;
    };
  }

  /* the samples a drawn line needs: one every `angle` degrees of turning, and never a long gap in time. Rows of x y z t */
  function thin(T, X, angle, gap) {
    var n = T.length, keep = [0], turned = 0, px = 0, py = 0, pz = 0, i, was = T[0];
    for (i = 1; i < n - 1; i++) {
      var a = X[3 * i + 3] - X[3 * i], b = X[3 * i + 4] - X[3 * i + 1], c = X[3 * i + 5] - X[3 * i + 2], l = Math.sqrt(a * a + b * b + c * c);
      if (l > 1e-12) { a /= l; b /= l; c /= l; if (px || py || pz) turned += Math.acos(clamp(a * px + b * py + c * pz, -1, 1)); px = a; py = b; pz = c; }
      if (turned > angle * RAD || T[i] - was > gap) { keep.push(i); turned = 0; was = T[i]; }
    }
    if (n > 1) keep.push(n - 1);
    var out = new Float32Array(4 * keep.length); keep.forEach(function (k, j) { out[4 * j] = X[3 * k]; out[4 * j + 1] = X[3 * k + 1]; out[4 * j + 2] = X[3 * k + 2]; out[4 * j + 3] = T[k]; });
    return out;
  }

  /* the average over a bell of w frames on each side */
  function bell(v, w, round) {
    var n = v.length, b = [], sum = 0, out = new Float64Array(n), i, j, m; for (j = -w; j <= w; j++) { m = Math.pow(Math.cos(j / (w + 1) * Math.PI / 2), 2); b.push(m); sum += m; }
    for (i = 0; i < n; i++) { m = 0; for (j = -w; j <= w; j++) m += b[j + w] * v[round ? (((i + j) % n) + n) % n : clamp(i + j, 0, n - 1)]; out[i] = m / sum; } return out;
  }
  /* a slow curve never below v: the average, lifted where v stands out, then once more the largest value and the average, over a quarter of the time */
  function calm(v, w, round) {
    var n = v.length, y = bell(v, w, round), q = Math.max(2, w >> 2), at = function (i) { return round ? ((i % n) + n) % n : clamp(i, 0, n - 1); }, z = new Float64Array(n), top = new Float64Array(n), i, j, m, k;
    for (i = 0; i < n; i++) { m = 0; for (j = -w; j <= w; j++) { k = at(i + j); m = Math.max(m, (v[k] - y[k]) * Math.pow(Math.cos(j / (w + 1) * Math.PI / 2), 2)); } z[i] = y[i] + m; }
    for (i = 0; i < n; i++) { m = -Infinity; for (j = -q; j <= q; j++) m = Math.max(m, z[at(i + j)]); top[i] = m; } return bell(top, q, round);
  }

  /* share of a way covered after t of T seconds, when the speed rises over a seconds and falls over b */
  function way(t, T, a, b) {
    if (t <= 0) return 0; if (t >= T) return 1; var k = Math.min(1, T / (a + b)), v; a *= k; b *= k; v = 1 / (T - (a + b) / 2);
    function ramp(x, r) { return v * (x - r / Math.PI * Math.sin(Math.PI * x / r)) / 2; } return t < a ? ramp(t, a) : t > T - b ? 1 - ramp(T - t, b) : v * (t - a / 2);
  }

  /* right, up and towards the camera, for an elevation and an azimuth as in matplotlib's view_init */
  function axes(el, az) { var e = el * RAD, a = az * RAD, s = Math.sin, c = Math.cos; return [-s(a), c(a), 0, -s(e) * c(a), -s(e) * s(a), c(e), c(e) * c(a), c(e) * s(a), s(e)]; }
  function dot(R, i, p) { return R[3 * i] * p[0] + R[3 * i + 1] * p[1] + R[3 * i + 2] * p[2]; }

  /* the direction in which a cloud of vectors is thinnest (Jacobi rotations of its 3x3 covariance) */
  function thinnest(P) {
    var A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], i, j, k, p, q; P.forEach(function (v) { for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) A[i][j] += v[i] * v[j]; });
    for (var n = 0; n < 24; n++) for (p = 0; p < 2; p++) for (q = p + 1; q < 3; q++) {
      if (Math.abs(A[p][q]) < 1e-14) continue; var th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c, x, y;
      for (k = 0; k < 3; k++) { x = A[k][p]; y = A[k][q]; A[k][p] = c * x - s * y; A[k][q] = s * x + c * y; }
      for (k = 0; k < 3; k++) { x = A[p][k]; y = A[q][k]; A[p][k] = c * x - s * y; A[q][k] = s * x + c * y; x = V[k][p]; y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y; }
    }
    k = A[0][0] < A[1][1] ? 0 : 1; if (A[2][2] < A[k][k]) k = 2; return [V[0][k], V[1][k], V[2][k]];
  }

  /* ---- the scene made ready: clock, bodies, and the camera's own track ---- */

  function prepare(sc) {
    var T = sc.times || (sc.bodies[0] && sc.bodies[0].times), move = sc.seconds, n = Math.round(move * FPS), S = { move: move, loop: !!sc.loop, total: move + (sc.loop || sc.fade === false ? 0 : HOLD + FADE), all: [] }, t0 = sc.from === undefined ? T[0] : sc.from, t1 = sc.to === undefined ? T[T.length - 1] : sc.to;
    S.now = function (s) {
      s = S.loop ? ((s % move) + move) % move : clamp(s, 0, move); if (!sc.clock) return t0 + (t1 - t0) * s / move;
      var x = s * FPS, i = Math.min(Math.floor(x), sc.clock.length - 2); return sc.clock[i] + (sc.clock[i + 1] - sc.clock[i]) * clamp(x - i, 0, 1);
    };
    S.rate = (S.now(S.loop ? move - 1e-6 : move) - S.now(0)) / move; /* physical time in a second of film, on the average */
    function add(b, ghost) { var bt = b.times || T; S.all.push({ id: b.id, colour: rgb(b.colour), size: b.size || 1, ghost: !!ghost, follow: b.follow !== false, still: b.at, times: bt, xyz: b.xyz, trail: b.trail || {}, straight: !!b.straight, place: b.at ? function (t, o) { o = o || []; o[0] = b.at[0]; o[1] = b.at[1]; o[2] = b.at[2]; return o; } : curve(bt, b.xyz, 3, b.straight) }); }
    (sc.still || []).forEach(function (b) { add(b); }); (sc.bodies || []).forEach(function (b) { add(b); }); (sc.ghosts || []).forEach(function (b) { add(b, true); });
    S.lately = function (s) { var a = clamp(s - 1.1, 0, Math.max(0, move - 1.1)); return sc.trail && sc.trail.recent || S.now(Math.min(a + 1.1, move - 1e-9)) - S.now(a); }; /* the light of a trail falls in 1.1 s of film, whatever the pace of the clock */
    S.trail = Object.assign({ recent: 0, dim: .25, width: 1, rim: 1, angle: 1.5 }, sc.trail); S.n = n;
    return S;
  }

  function plan(sc, S, aspect) {
    var o = sc.camera && sc.camera !== 'auto' ? sc.camera : {}, N = S.n + 1, fov = (o.fov || 46) * RAD, k = Math.tan(fov / 2), fill = o.fill || [], kh = k * aspect * (fill[0] || .84), kv = k * (fill[1] || .78);
    var from = o.from || [8, -60], to = o.to, i, j, p = [], bodies = S.all.filter(function (b) { return b.follow; }), back = o.recent === undefined ? null : o.recent, cam = { fov: fov, n: N, az: new Float64Array(N), el: new Float64Array(N), x: new Float64Array(N), y: new Float64Array(N), z: new Float64Array(N), dist: new Float64Array(N) };
    if (o.keys) { var kt = o.keys.map(function (q) { return q[0]; }), kx = []; o.keys.forEach(function (q) { kx = kx.concat(q.slice(1, 7)); }); var track = curve(kt, kx, 6); for (i = 0; i < N; i++) { track(i / FPS, p); cam.el[i] = p[0]; cam.az[i] = p[1]; cam.x[i] = p[2]; cam.y[i] = p[3]; cam.z[i] = p[4]; cam.dist[i] = p[5]; } return cam; }
    if (!to) { /* face the plane in which most of the motion lies, 34 degrees off, on the side of the first view */
      var cloud = []; for (i = 0; i < N; i += 3) { var P = bodies.map(function (b) { return b.place(S.now(i / FPS), []); }), m = [0, 1, 2].map(function (q) { return P.reduce(function (s, v) { return s + v[q]; }, 0) / P.length; }); P.forEach(function (v) { var w = [v[0] - m[0], v[1] - m[1], v[2] - m[2]], l = Math.hypot(w[0], w[1], w[2]); if (l > 1e-9) cloud.push([w[0] / Math.sqrt(l), w[1] / Math.sqrt(l), w[2] / Math.sqrt(l)]); }); }
      var nn = thinnest(cloud), c0 = axes(from[0], from[1]).slice(6), d = nn[0] * c0[0] + nn[1] * c0[1] + nn[2] * c0[2]; if (d < -.02 || (Math.abs(d) <= .02 && nn[2] < 0)) { nn = nn.map(function (v) { return -v; }); d = -d; }
      var s = c0.map(function (v, q) { return v - d * nn[q]; }), sl = Math.hypot(s[0], s[1], s[2]) || 1, tilt = (o.tilt === undefined ? 34 : o.tilt) * RAD, v = nn.map(function (x, q) { return x * Math.cos(tilt) + s[q] / sl * Math.sin(tilt); });
      to = [Math.asin(clamp(v[2], -1, 1)) / RAD, Math.atan2(v[1], v[0]) / RAD]; while (to[1] - from[1] > 180) to[1] -= 360; while (to[1] - from[1] < -180) to[1] += 360;
    }
    var da = to[1] - from[1], de = to[0] - from[0], cs = Math.cos((from[0] + to[0]) / 2 * RAD), drift = o.drift === undefined ? (da < 0 ? -2.2 : 2.2) : o.drift, going = Math.sqrt(de * de + da * da * cs * cs), turn = o.over || Math.min(Math.max(going / (FASTEST - Math.abs(drift) * cs) + 1.35, 3.2), S.move);
    for (i = 0; i < N; i++) {
      var sec = i / FPS;
      if (S.loop) { var g = 2 * Math.PI * i / S.n, sw = o.swing || [16, 9]; cam.az[i] = to[1] + sw[0] * Math.sin(g); cam.el[i] = to[0] + sw[1] * Math.cos(g); } /* a closed path: the end is the beginning */
      else { var u = way(sec, turn, .7, 2); cam.az[i] = from[1] + da * u + drift * (S.move - 1.35) * way(sec, S.move, .7, 2); cam.el[i] = from[0] + de * u; }
    }
    /* what must be in view: the followed bodies and their recent paths, in the camera's axes */
    var wide = Math.round((o.calm || 1.4) * FPS), M = S.loop ? S.n : N, seen = [], depth = [], A = [[], [], [], []], small = function (v, w) { return calm(v, w, S.loop); }; for (i = 0; i < M; i++) {
      var R = axes(cam.el[i], cam.az[i]), t = S.now(i / FPS), q = [-Infinity, -Infinity, -Infinity, -Infinity], sum = 0, P3 = []; bodies.forEach(function (b) {
        for (j = 0; j < (b.still ? 1 : 12); j++) { b.place(b.still ? 0 : back === null ? S.now(i / FPS - 1.6 * j / 11) : Math.max(t - back * j / 11, b.times[0]), p); var x = dot(R, 0, p), y = dot(R, 1, p), z = dot(R, 2, p); if (!j) sum += z; P3.push(x, y, z); q[0] = Math.max(q[0], x + kh * z); q[1] = Math.max(q[1], kh * z - x); q[2] = Math.max(q[2], y + kv * z); q[3] = Math.max(q[3], kv * z - y); }
      }); q.forEach(function (v, j) { A[j].push(v); }); seen.push(P3); depth.push(sum / bodies.length);
    }
    /* the closest camera that has them all inside has a formula: "inside" is linear in the camera's place and distance */
    A = A.map(function (v) { return small(v, wide); }); var mid = bell(depth, wide, S.loop), D = new Float64Array(M), CX = [], CY = [];
    for (i = 0; i < M; i++) {
      var H = (A[0][i] + A[1][i]) / 2 / kh, V = (A[2][i] + A[3][i]) / 2 / kv, near = mid[i] + (o.least || .3) / kv, base = Math.min(H, V, near) - 1; D[i] = base + Math.pow(Math.pow(H - base, 8) + Math.pow(V - base, 8) + Math.pow(near - base, 8), 1 / 8);
      [0, 1].forEach(function (k) { /* the place from which the picture has the same margin on both sides */
        var lo = Infinity, hi = -Infinity, u; for (u = k; u < seen[i].length; u += 3) { lo = Math.min(lo, seen[i][u]); hi = Math.max(hi, seen[i][u]); }
        for (var n = 0; n < 18; n++) { var c = (lo + hi) / 2, up = -Infinity, down = -Infinity; for (u = 0; u < seen[i].length; u += 3) { var r = (seen[i][u + k] - c) / (D[i] - seen[i][u + 2]); up = Math.max(up, r); down = Math.max(down, -r); } if (up > down) lo = c; else hi = c; } (k ? CY : CX).push((lo + hi) / 2);
      });
    }
    CX = bell(CX, wide, S.loop); CY = bell(CY, wide, S.loop);
    /* and once more the distance, for the slowly moving place */
    D = small(D.map(function (d, i) { for (var u = 0; u < seen[i].length; u += 3) d = Math.max(d, seen[i][u + 2] + Math.abs(seen[i][u] - CX[i]) / kh / 1.04, seen[i][u + 2] + Math.abs(seen[i][u + 1] - CY[i]) / kv / 1.06); return d; }), wide >> 1);
    for (i = 0; i < N; i++) { j = i % M; R = axes(cam.el[i], cam.az[i]); cam.x[i] = R[0] * CX[j] + R[3] * CY[j] + R[6] * mid[j]; cam.y[i] = R[1] * CX[j] + R[4] * CY[j] + R[7] * mid[j]; cam.z[i] = R[2] * CX[j] + R[5] * CY[j] + R[8] * mid[j]; cam.dist[i] = D[j] - mid[j]; }
    return cam;
  }

  /* ---- drawing ---- */

  var HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
  /* lines: one capsule for every pair of samples. K = focal length in pixels, camera distance, half width in pixels, margin */
  var LINE_V = HEAD + 'layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform mat3 R;uniform vec3 C;uniform vec2 S;uniform vec4 K;uniform float now;flat out vec4 P;flat out vec4 Q;\n' +
    'void main(){vec4 e=b.w>now?mix(a,b,clamp((now-a.w)/max(b.w-a.w,1e-9),0.,1.)):b;vec3 p=(a.xyz-C)*R,q=(e.xyz-C)*R;float za=-p.z,zb=-q.z,n=K.y*.03,ta=a.w,tb=e.w;P=vec4(0.);Q=vec4(1.);gl_Position=vec4(2.,2.,2.,1.);if(max(za,zb)<=n)return;\n' +
    'if(za<n){float k=(n-za)/(zb-za);p=mix(p,q,k);ta=mix(ta,tb,k);za=n;}else if(zb<n){float k=(n-zb)/(za-zb);q=mix(q,p,k);tb=mix(tb,ta,k);zb=n;}\n' +
    'vec2 s=S*.5+K.x*p.xy/za,t=S*.5+K.x*q.xy/zb,d=t-s;float l=length(d);d=l>1e-3?d/l:vec2(1.,0.);float m=K.z*clamp(K.y/min(za,zb),.35,3.)*K.w+2.;\n' +
    'vec2 g=(gl_VertexID<2?s-d*m:t+d*m)+vec2(-d.y,d.x)*(gl_VertexID%2==0?-m:m);gl_Position=vec4(g/S*2.-1.,0.,1.);P=vec4(s,t);Q=vec4(za,zb,ta,tb);}';
  /* M = recent time, light of the old part, dash in time, depth of the picture; N = brightness, rim, first and last time drawn */
  var LINE_F = HEAD + 'uniform vec3 col,ground;uniform vec4 K,M,N;uniform vec3 hole;uniform float now,glow;flat in vec4 P;flat in vec4 Q;out vec4 o;\n' +
    'float hash(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}\n' +
    'void main(){vec2 p=gl_FragCoord.xy,d=P.zw-P.xy;float l2=max(dot(d,d),1e-6),u=dot(p-P.xy,d)/l2,h=clamp(u,0.,1.),r=distance(p,P.xy+d*h),z=1./mix(1./Q.x,1./Q.y,h),t=mix(Q.z/Q.x,Q.w/Q.y,h)*z,age=M.x>0.?max(now-t,0.)/M.x:9.,close=clamp(K.y/z,.35,3.);\n' +
    'if((M.z>0.&&fract(t/M.z)>.56)||distance(p,hole.xy)<hole.z)discard;float young=exp(-age*1.25),mid=exp(-age*.22),w=K.z*close*(.55+.2*mid+1.3*young),soft=max(w,.8),light=N.x*(M.y+(1.-M.y)*(.34*mid+.66*young))*mix(1.,pow(close,1.15),.9);\n' +
    'if(glow>0.){float g=K.z*close*8.,v=glow*(young*.85+.15*mid)*light*pow(max(1.-r/g,0.),2.4);if(v<.004)discard;o=vec4(ground+col*v+(hash(p)-.5)/255.,1.);return;}\n' +
    /* no hard edge: the light falls off across the line, and the line still hides what is behind a little beyond it, so that crossings read */
    'float x=r/soft,reach=soft*(1.35+.5*N.y)+.6,cover=clamp(reach-r+.5,0.,1.);if(cover<=.02)discard;float body=exp(-1.5*x*x)*min(w/soft,1.),core=exp(-4.5*x*x-age*2.4);\n' +
    'vec3 c=mix(col,vec3(1.),.85*core)*min(light,1.15)*body;o=vec4(max(ground,ground*(1.-body)+c),cover);\n' +
    /* past its ends a piece keeps the slope of the line in depth, so that it never hides the next piece */
    'float px=z/K.x,far=1./max(mix(1./Q.x,1./Q.y,u),1e-6);far=clamp(far,z-12.*reach*px,z+12.*reach*px);\n' +
    /* the dark border hides only what lies clearly behind */
    'gl_FragDepth=clamp((far+px*soft*(.4*x+22.*smoothstep(.55,1.3,x)-(N.w>N.z?(t-N.z)/(N.w-N.z):0.)))/M.w,0.,1.);}';
  /* bodies: B = centre and radius in pixels, depth; kind 0 disc, 1 halo, 2 ring, 3 ring's halo */
  var BODY_V = HEAD + 'uniform vec2 S;uniform vec4 B;uniform float reach;out vec2 q;void main(){vec2 c=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.);q=c*reach;gl_Position=vec4((B.xy+c*reach*B.z)/S*2.-1.,0.,1.);}';
  var BODY_F = HEAD + 'uniform vec4 B;uniform vec3 col;uniform float kind,zfar,focal,power;in vec2 q;out vec4 o;float hash(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}\n' +
    'void main(){float r=length(q);gl_FragDepth=clamp(B.w/zfar,0.,1.);if(kind<.5){float a=clamp((1.-r)*B.z+.5,0.,1.);if(a<=0.)discard;float m=sqrt(max(1.-r*r,0.));vec3 c=mix(col*(.72+.42*m)+.05*m,vec3(1.,.99,.97),pow(m,2.6));o=vec4(min(c,1.)*power,a);gl_FragDepth=clamp((B.w-(m+2.5)*B.z*B.w/focal)/zfar,0.,1.);}\n' +
    'else if(kind<1.5){float e=max(r-1.,0.),n=max(1.-r*r/64.,0.),v=(.5*exp(-e*2.1)+.17*exp(-e*.62))*n*n;o=vec4(col*v*power+(hash(gl_FragCoord.xy)-.5)/255.,1.);}\n' +
    'else{float w=max(1.3,.13*B.z)/B.z,a=clamp((w-abs(r-1.2))*B.z+.5,0.,1.);if(a<=0.)discard;o=vec4(mix(col,vec3(1.),.35)*power,a);}}';
  var SKY_V = HEAD + 'layout(location=0) in vec3 d;layout(location=1) in vec4 c;uniform mat3 R;uniform vec2 S;uniform float focal,grain;out vec3 k;void main(){vec3 q=d*R;gl_PointSize=1.;k=vec3(0.);gl_Position=vec4(2.,2.,2.,1.);if(q.z>-.05)return;gl_Position=vec4(focal*q.xy/-q.z/S*2.,0.,1.);float s=c.w*grain;gl_PointSize=max(s,2.);k=c.rgb*min(s*s/4.,1.);}';
  var SKY_F = HEAD + 'in vec3 k;uniform float power;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;o=vec4(k*power*max(exp(-3.2*dot(p,p))-.04,0.),1.);}';
  var VEIL_V = HEAD + 'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}', VEIL_F = HEAD + 'uniform vec4 col;out vec4 o;void main(){o=col;}';

  /* cielo.bin: six bytes a star, brightest first (right ascension, declination, magnitude, B-V). x to the spring equinox, z to the north celestial pole */
  var TINT = [[-.4, .6, .72, 1], [0, .74, .83, 1], [.45, .96, .97, 1], [.7, 1, .94, .84], [1.1, 1, .82, .62], [1.6, 1, .68, .42], [2.1, 1, .55, .28]];
  function stars(buffer) {
    var D = new DataView(buffer), n = Math.floor(D.byteLength / 6), out = new Float32Array(7 * n); for (var i = 0; i < n; i++) {
      var a = D.getUint16(6 * i, true) / 65536 * 2 * Math.PI, d = D.getInt16(6 * i + 2, true) / 32767 * Math.PI / 2, v = D.getUint8(6 * i + 4) / 28 - 2, c = D.getUint8(6 * i + 5) / 100 - .5, j = 1; while (j < 6 && c > TINT[j][0]) j++;
      var p = TINT[j - 1], q = TINT[j], s = clamp((c - p[0]) / (q[0] - p[0]), 0, 1), light = .85 * Math.pow(10, -.11 * v); out.set([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d), light * (p[1] + (q[1] - p[1]) * s), light * (p[2] + (q[2] - p[2]) * s), light * (p[3] + (q[3] - p[3]) * s), 5.6 - .42 * v], 7 * i);
    } return out;
  }

  function Cinema(canvas, scene, opt) {
    opt = opt || {}; var gl = canvas.getContext('webgl2', { alpha: false, antialias: opt.antialias !== false, depth: true, preserveDrawingBuffer: !!opt.keep, powerPreference: 'high-performance' }); if (!gl) return null;
    var S = prepare(scene), cam, W = 0, H = 0, L, prog = {}, lines = [], sky = null, starsN = 0, time = 0, raf = 0, was = 0, bold = opt.bold || scene.bold || 1, off = { az: 0, el: 0, zoom: 1, back: false }, ground = rgb(scene.ground || '#0b0c0f'), dead = false, start = S.now(0), o3 = [], api;

    function program(v, f) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p: p, u: u }; }
    function array(data, parts, stride, divisor) { var v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); parts.forEach(function (q, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q[0], gl.FLOAT, false, stride, q[1]); gl.vertexAttribDivisor(i, divisor); }); gl.bindVertexArray(null); v.buffer = b; return v; }
    function line(data, b, more) { var v = array(data, [[4, 0], [4, 16]], 16, 1); lines.push(Object.assign({ data: data, vao: v, buffer: v.buffer, n: data.length / 4 - 1, colour: b.colour, body: b, width: 1, light: 1, dash: 0, dim: S.trail.dim, recent: S.trail.recent, rim: S.trail.rim, always: false }, more)); }
    function build() {
      prog = { line: program(LINE_V, LINE_F), body: program(BODY_V, BODY_F), sky: program(SKY_V, SKY_F), veil: program(VEIL_V, VEIL_F) }; lines = [];
      (scene.curves || []).forEach(function (c) { var n = c.xyz.length / 3, t = new Float32Array(n); for (var i = 0; i < n; i++) t[i] = i; line(thin(t, c.xyz, 1, Infinity), { colour: rgb(c.colour) }, { always: true, recent: 0, dim: c.light || .3, width: c.width || .7, dash: c.dash || 0 }); });
      S.all.forEach(function (b) { if (b.still || b.trail === false || b.trail.none) return; line(thin(b.times, b.xyz, b.straight ? .01 : S.trail.angle, (b.times[b.times.length - 1] - b.times[0]) / 400), b, Object.assign({}, b.ghost ? { width: .62, light: .75, dash: S.lately(0) / 7 } : {}, b.trail)); });
      sky = null; if (scene.sky) { var d = stars(scene.sky); starsN = d.length / 7; sky = array(d, [[3, 0], [4, 12]], 28, 0); }
    }

    function view(s) {
      var x = S.loop ? ((s % S.move) + S.move) % S.move * FPS : clamp(s, 0, S.move) * FPS, i = Math.min(Math.floor(x), cam.n - 2), f = x - i, m = function (v) { return v[i] + (v[i + 1] - v[i]) * f; };
      return { el: clamp(m(cam.el) + off.el, -89, 89), az: m(cam.az) + off.az, x: m(cam.x), y: m(cam.y), z: m(cam.z), dist: m(cam.dist) / off.zoom };
    }
    function lens(s) { var v = view(s), R = axes(v.el, v.az); return { v: v, R: R, C: [v.x + R[6] * v.dist, v.y + R[7] * v.dist, v.z + R[8] * v.dist], F: H / 2 / Math.tan(cam.fov / 2) }; }
    function project(l, p) { var q = [p[0] - l.C[0], p[1] - l.C[1], p[2] - l.C[2]], z = -dot(l.R, 2, q); return [W / 2 + l.F * dot(l.R, 0, q) / z, H / 2 + l.F * dot(l.R, 1, q) / z, z]; }
    function veil(s) { if (S.loop || scene.fade === false) return 1; var a = ease((s + 1 / FPS) / (FADE + 1 / FPS)), b = ease((S.total - s) / FADE); return FLOOR + (1 - FLOOR) * Math.min(a, b); }

    function draw() {
      if (dead || !W || gl.isContextLost()) return; var s = time, l = lens(s), now = S.now(s), recent = S.lately(s), zfar = l.v.dist * 14, unit = H / 900, p, R = new Float32Array([l.R[0], l.R[1], l.R[2], l.R[3], l.R[4], l.R[5], l.R[6], l.R[7], l.R[8]]);
      gl.viewport(0, 0, W, H); gl.clearColor(ground[0], ground[1], ground[2], 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
      if (sky) { p = prog.sky; gl.useProgram(p.p); gl.blendFunc(gl.ONE, gl.ONE); gl.uniformMatrix3fv(p.u.R, false, R); gl.uniform2f(p.u.S, W, H); gl.uniform1f(p.u.focal, l.F); gl.uniform1f(p.u.grain, Math.max(unit, .55)); gl.uniform1f(p.u.power, scene.skylight === undefined ? 1 : scene.skylight); gl.bindVertexArray(sky); gl.drawArrays(gl.POINTS, 0, Math.min(starsN, Math.round(8404 * clamp(unit, .12, 1)))); }
      /* the lines, near over far */
      p = prog.line; gl.useProgram(p.p); gl.uniformMatrix3fv(p.u.R, false, R); gl.uniform3f(p.u.C, l.C[0], l.C[1], l.C[2]); gl.uniform2f(p.u.S, W, H); gl.uniform1f(p.u.now, now); gl.uniform3f(p.u.ground, ground[0], ground[1], ground[2]);
      function sweep(glow) {
        lines.forEach(function (q) {
          var a = 0, b = q.n, m, half = q.width * S.trail.width * 2.7 * bold * unit; if (!q.always) { while (a < b) { m = (a + b) >> 1; if (q.data[4 * m + 3] < now) a = m + 1; else b = m; } } if (!b) return; var first = glow && !q.always ? Math.max(0, count(q, now - 5 * (q.recent || recent))) : 0; if (glow && q.always) return;
          gl.bindVertexArray(q.vao); gl.uniform3f(p.u.col, q.colour[0], q.colour[1], q.colour[2]); gl.uniform4f(p.u.K, l.F, l.v.dist, half, glow ? 8 : 4.2); gl.uniform4f(p.u.M, q.always ? 0 : q.recent || recent, q.dim, q.dash, zfar); gl.uniform4f(p.u.N, q.light, q.rim, q.always ? 0 : start - (now - start) * .02, q.always ? 0 : now);
          
          var h = q.body.ghost ? project(l, q.body.place(now, o3)) : [0, 0]; gl.uniform3f(p.u.hole, h[0], h[1], q.body.ghost ? 1.2 * .0175 * bold * H * q.body.size : -1); /* a ghost is hollow */
          if (first) { gl.bindBuffer(gl.ARRAY_BUFFER, q.buffer); point(16 * first); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b - first); if (first) point(0);
        });
      }
      function point(o) { gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, o); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 16, o + 16); }
      function count(q, t) { var a = 0, b = q.n; while (a < b) { var m = (a + b) >> 1; if (q.data[4 * m + 3] < t) a = m + 1; else b = m; } return a; }
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.uniform1f(p.u.glow, 0); sweep(false); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      /* the bodies, far ones first */
      var list = S.all.map(function (b) { var q = project(l, b.place(now, o3)); return { b: b, x: q[0], y: q[1], z: q[2], r: .0175 * bold * H * b.size }; }).filter(function (q) { return q.z > l.v.dist * .03; }).sort(function (a, b) { return b.z - a.z; });
      function disc(q, kind, reach, power) { var u = prog.body.u; gl.uniform4f(u.B, q.x, q.y, q.r, q.z); gl.uniform3f(u.col, q.b.colour[0], q.b.colour[1], q.b.colour[2]); gl.uniform1f(u.kind, kind); gl.uniform1f(u.reach, reach); gl.uniform1f(u.power, power); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.bindVertexArray(null); gl.useProgram(prog.body.p); gl.uniform2f(prog.body.u.S, W, H); gl.uniform1f(prog.body.u.zfar, zfar); gl.uniform1f(prog.body.u.focal, l.F); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      list.forEach(function (q) { if (q.b.ghost) disc(q, 2, 1.6, .8); else disc(q, 0, 1.12, 1); });
      /* their light, which adds up to no more than white */
      gl.disable(gl.DEPTH_TEST); gl.useProgram(p.p); gl.blendEquation(gl.MAX); gl.uniform1f(p.u.glow, .52); sweep(true); gl.blendEquation(gl.FUNC_ADD);
      gl.bindVertexArray(null); gl.useProgram(prog.body.p); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); list.forEach(function (q) { if (!q.b.ghost) disc(q, 1, 8, 1); });
      var f = veil(s); if (f < 1) { gl.useProgram(prog.veil.p); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform4f(prog.veil.u.col, ground[0], ground[1], ground[2], 1 - f); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      if (api && api.onframe) api.onframe(s, now);
    }

    function step(ms) {
      raf = 0; if (dead) return; var d = Math.min((ms - was) / 1000, .1); was = ms; if (off.back) { var k = Math.exp(-d * 4); off.az *= k; off.el *= k; off.zoom = Math.pow(off.zoom, k); if (Math.abs(off.az) + Math.abs(off.el) + Math.abs(off.zoom - 1) < .02) { off.az = off.el = 0; off.zoom = 1; off.back = false; } }
      if (api.playing) { time += d * (opt.speed || 1); if (time >= S.total) { if (S.loop || opt.repeat !== false) time %= S.total; else { time = S.total - FADE; api.playing = false; if (api.onend) api.onend(); } } }
      draw(); if (api.playing || off.back) raf = requestAnimationFrame(step);
    }
    function wake() { if (!raf && !dead) { was = performance.now(); raf = requestAnimationFrame(step); } }
    function resize(w, h, ratio) {
      ratio = ratio || Math.min(root.devicePixelRatio || 1, opt.sharpest || 2); w = Math.max(1, Math.round((w || canvas.clientWidth || canvas.width) * ratio)); h = Math.max(1, Math.round((h || canvas.clientHeight || canvas.height) * ratio)); if (w === W && h === H) return;
      var a = w / h, old = W / H; canvas.width = W = w; canvas.height = H = h; if (!cam || Math.abs(a / old - 1) > .01) cam = plan(scene, S, a); if (!api || !api.playing) draw();
    }
    function lost(e) { e.preventDefault(); } function again() { build(); draw(); }
    canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', again); build();

    api = {
      seconds: S.total, move: S.move, playing: false, onframe: null, onend: null, canvas: canvas,
      seek: function (s) { time = S.loop ? ((s % S.move) + S.move) % S.move : clamp(s, 0, S.total); if (!api.playing) draw(); return api; },
      play: function () { if (!dead && !api.playing) { api.playing = true; if (time >= S.total - FADE && !S.loop) time = 0; wake(); } return api; },
      pause: function () { api.playing = false; return api; },
      turn: function (az, el) { off.back = false; off.az += az; off.el = clamp(off.el + (el || 0), -170, 170); if (!api.playing) draw(); return api; },
      zoom: function (f) { off.back = false; off.zoom = clamp(off.zoom * f, .3, 8); if (!api.playing) draw(); return api; },
      home: function () { off.back = true; wake(); return api; },
      resize: function (w, h, r) { resize(w, h, r); return api; },
      destroy: function () { dead = true; api.playing = false; if (raf) cancelAnimationFrame(raf); canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', again); var e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); },
      time: function (s) { return S.now(s === undefined ? time : s); }, at: function () { return time; }, view: function (s) { var v = view(s === undefined ? time : s); v.fov = cam.fov / RAD; return v; },
      /* the bodies on the picture: x and y in shares of width and height from the top left corner, depth in units of the scene */
      where: function (s) { s = s === undefined ? time : s; var l = lens(s), now = S.now(s); return S.all.map(function (b) { var q = project(l, b.place(now, [])), x = q[0] / W, y = 1 - q[1] / H; return { id: b.id, ghost: b.ghost, x: x, y: y, depth: q[2], seen: q[2] > 0 && x >= 0 && x <= 1 && y >= 0 && y <= 1, xyz: b.place(now, []) }; }); }
    };
    resize(opt.width, opt.height, opt.width ? 1 : undefined); return api;
  }
  Cinema.works = function () { try { var c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return false; var e = g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); return true; } catch (e) { return false; } };
  Cinema.prepare = prepare; Cinema.plan = plan; Cinema.curve = curve; Cinema.FPS = FPS;
  if (typeof module !== 'undefined' && module.exports) module.exports = Cinema; else root.Cinema = Cinema;
})(typeof self !== 'undefined' ? self : this);
