/* perle.js: beads of light and the straight threads between them, for cinema.js: a method that takes steps knows only its points. Drawn after the engine, in its own picture and depth, so that a star can hide them; the newest lie on top.
   scene.beads   = [{ colour, light: 1, size: 1, until, xyz: [x, y, z, …], times: [t, …] }]    a bead lights up at its time (unit of scene.times), flashes, keeps its light until `until`, then goes down
   scene.threads = [{ colour, light: 1, width: 1, until, xyz, times }]                         drawn as the time passes; a width below zero = behind all the rest
   scene.beadsFade = [flash, fall, dim]: how long the flash lasts, how long the light takes to go down, what is left of it
   Perle(c, scene) after c = Cinema(canvas, scene, …) */
(function (root) {
  'use strict';
  var HEAD = '#version 300 es\nprecision highp float;uniform vec4 K;', SEEN = 'uniform mat3 R;uniform vec3 C,T;uniform vec2 S;uniform float reach,past;\n';
  /* K = focal length in pixels, camera distance, depth of the picture, now; T = flash, fall, dim */
  var V = HEAD + SEEN + 'layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec2 g;out vec2 q;out vec4 k;out vec3 h;out float w;\n' +
    'void main(){vec3 p=(a.xyz-C)*R;float z=-p.z,age=K.w-a.w;w=0.;q=vec2(0.);k=vec4(0.);h=vec3(0.);gl_Position=vec4(2.,2.,2.,1.);if(z<K.y*.03||age<0.||(K.w<g.y)==(past>.5))return;float young=exp(-3.*age/T.x),up=clamp(age/(T.x*.12),0.,1.),old=1.-exp(-max(K.w-g.y,0.)/T.y),r=g.x*.0052*S.y*clamp(K.y/z,.4,2.6)*(1.+1.25*young)*up*(1.-.42*old);\n' +
    'vec2 c=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.),s=S*.5+K.x*p.xy/z;q=c*reach;h=vec3(max(r,.9),min(r/.9,1.),z);k=vec4(b.rgb,b.a*mix(1.,T.z,old)*mix(1.,clamp(K.y/z,.4,1.6),.7));gl_Position=vec4((s+c*reach*h.x)/S*2.-1.,0.,1.);w=(1.-old)*(.72+.28*young);}';
  var F = HEAD + 'uniform float kind,power;in vec2 q;in vec4 k;in vec3 h;in float w;out vec4 o;\n' +
    'void main(){float r=length(q);gl_FragDepth=clamp((h.z-(7.+1.6*h.x)*h.z/K.x)/K.z,0.,1.);if(kind<.5){float a=clamp((1.-r)*h.x+.5,0.,1.);if(a<=0.)discard;float m=sqrt(max(1.-r*r,0.));o=vec4(mix(k.rgb,vec3(1.),smoothstep(.15,.95,m)*(.12+.8*w))*min(k.w,1.),a*h.y*power);}else o=vec4(k.rgb*k.w*h.y*power*.5*exp(-1.5*max(r-1.,0.))*clamp((5.-r)*.5,0.,1.),1.);}';
  var TV = HEAD + SEEN + 'layout(location=0) in vec4 a;layout(location=1) in vec4 e;layout(location=2) in vec4 b;layout(location=3) in vec2 g;out vec3 q;out vec4 k;out float z;flat out float up;\n' +
    'void main(){q=vec3(0.);k=vec4(0.);z=1.;up=g.x<0.?-6.:7.;gl_Position=vec4(2.,2.,2.,1.);if(K.w<=a.w||(K.w<g.y)==(past>.5))return;vec3 p=(a.xyz-C)*R,n=(mix(a.xyz,e.xyz,clamp((K.w-a.w)/max(e.w-a.w,1e-9),0.,1.))-C)*R;if(min(-p.z,-n.z)<K.y*.03)return;vec2 s=S*.5-K.x*p.xy/p.z,t=S*.5-K.x*n.xy/n.z,d=t-s;float l=length(d);d=l>1e-3?d/l:vec2(1.,0.);\n' +
    'bool far=gl_VertexID>1;float side=gl_VertexID%2==0?-1.:1.,old=1.-exp(-max(K.w-g.y,0.)/T.y),near=clamp(K.y/(far?-n.z:-p.z),.4,2.6),m=max(abs(g.x)*.00175*S.y*near*mix(1.,.62,old),.7);z=far?-n.z:-p.z;q=vec3(side*reach*m,m,min(abs(g.x)*.00175*S.y*near/m,1.));k=vec4(b.rgb,b.a*mix(1.,T.z,old)*mix(1.,min(near,1.6),.7));gl_Position=vec4(((far?t:s)+vec2(-d.y,d.x)*side*reach*m)/S*2.-1.,0.,1.);}';
  var TF = HEAD + 'uniform float power;in vec3 q;in vec4 k;in float z;flat in float up;out vec4 o;void main(){float r=abs(q.x)/q.y,x=exp(-1.4*r*r),y=.3*min(k.w,1.)*exp(-.28*r*r)*clamp(5.-r,0.,1.);gl_FragDepth=clamp((z-up*z/K.x)/K.z,0.,1.);o=vec4(mix(k.rgb,vec3(1.),.62*exp(-3.*r*r)*max(k.w-.35,0.))*min(k.w,1.15),max(x*min(.3+k.w,1.),y)*q.z*power);}';
  function rgb(c) { var n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  root.Perle = function (c, scene) {
    if (!c || !(scene.beads || scene.threads)) return c; var gl = c.canvas.getContext('webgl2'), fade = scene.beadsFade || [6, 20, .25], B = [], Q = [], beads, threads;
    function tail(b, v) { var k = rgb(b.colour); return [k[0], k[1], k[2], b.light === undefined ? 1 : b.light, v || 1, b.until === undefined ? 1e9 : b.until]; }
    (scene.beads || []).forEach(function (b) { b.times.forEach(function (t, i) { B.push.apply(B, [b.xyz[3 * i], b.xyz[3 * i + 1], b.xyz[3 * i + 2], t].concat(tail(b, b.size))); }); });
    (scene.threads || []).forEach(function (b) { var i, x = b.xyz, t = b.times; for (i = 0; i < t.length - 1; i++) Q.push.apply(Q, [x[3 * i], x[3 * i + 1], x[3 * i + 2], t[i], x[3 * i + 3], x[3 * i + 4], x[3 * i + 5], t[i + 1]].concat(tail(b, b.width))); });
    function make(v, f, rows, parts) {
      var p = gl.createProgram(), u = {}, w = parts.reduce(function (s, n) { return s + n; }, 0), at = 0, vao = gl.createVertexArray(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p);
      ['R', 'C', 'T', 'S', 'K', 'reach', 'past', 'kind', 'power'].forEach(function (x) { u[x] = gl.getUniformLocation(p, x); }); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rows), gl.STATIC_DRAW);
      parts.forEach(function (n, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 4 * w, 4 * at); gl.vertexAttribDivisor(i, 1); at += n; }); gl.bindVertexArray(null); return { p: p, u: u, vao: vao, n: rows.length / w };
    }
    function build() { beads = B.length && make(V, F, B, [4, 4, 2]); threads = Q.length && make(TV, TF, Q, [4, 4, 4, 2]); }
    function veil(s) { if (scene.loop || scene.fade === false) return 1; var e = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; return .1 + .9 * Math.min(e((s + 1 / 30) / (.4 + 1 / 30)), e((c.seconds - s) / .4)); }
    function draw(s, now) {
      if (gl.isContextLost()) return; var v = c.view(s), a = v.az * Math.PI / 180, e = v.el * Math.PI / 180, S = Math.sin, O = Math.cos, W = c.canvas.width, H = c.canvas.height, R = [-S(a), O(a), 0, -S(e) * O(a), -S(e) * S(a), O(e), O(e) * O(a), O(e) * S(a), S(e)], light = veil(s);
      function set(q) { var u = q.u; gl.useProgram(q.p); gl.bindVertexArray(q.vao); gl.uniformMatrix3fv(u.R, false, new Float32Array(R)); gl.uniform3f(u.C, v.x + R[6] * v.dist, v.y + R[7] * v.dist, v.z + R[8] * v.dist); gl.uniform2f(u.S, W, H); gl.uniform4f(u.K, H / 2 / Math.tan(v.fov * Math.PI / 360), v.dist, v.dist * 14, now); gl.uniform3f(u.T, fade[0], fade[1], fade[2]); gl.uniform1f(u.power, light); return u; }
      gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); var u;
      [1, 0].forEach(function (past) { /* what belongs to a run that is over lies under the present one */
      if (threads) { u = set(threads); gl.uniform1f(u.past, past); gl.uniform1f(u.reach, 5); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, threads.n); }
      if (beads) { u = set(beads); gl.uniform1f(u.past, past); gl.uniform1f(u.kind, 1); gl.uniform1f(u.reach, 5); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, beads.n); gl.uniform1f(u.kind, 0); gl.uniform1f(u.reach, 1.5); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, beads.n); }
      });
      gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    }
    build(); var after = c.onframe; c.onframe = function (s, now) { draw(s, now); if (after) after(s, now); }; c.canvas.addEventListener('webglcontextrestored', build); c.seek(c.at()); return c;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Perle;
})(typeof self !== 'undefined' ? self : this);
