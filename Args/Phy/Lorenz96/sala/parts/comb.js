// The landscape of time as the comb of a music box: one upright plate for each instant of the data, cut to the profile of the ring at that instant.
// A strip of points is drawn once for each plate. The numbers travel as a small picture (column = station, row = instant) and the graphics card
// draws the same smooth curve through them as js/data.js. The nearer the plates, the finer their curve.
// The plate of the present has the blue of the truth and a blade of the same light stands on it: seen from the hall the dunes hide the plate, not the blade.
import * as THREE from 'three';
import { STATIONS } from '../js/data.js';

const THICK = .07, FOOT = -6, f = x => x.toFixed(4), eye = new THREE.Vector3(); // metres; the plates go down into the dark
export const BLUE = [.016, .350, .797]; // the blue of the truth, as on its teeth: the heated bar of tex/temper.webp at .71 of its length without the grey of the photograph, linear

// height and slope of a plate at station k + w, from the numbers
const curve = ({ station }, gain, mean, every, last) => `
  uniform highp sampler2D uRun; uniform float uNow;
  float number( int k, int row ) { return texelFetch( uRun, ivec2( ( k + ${STATIONS} ) % ${STATIONS}, clamp( row * ${every}, 0, ${last} ) ), 0 ).r; }
  vec2 curve( float x, int row ) {
    int k = int( x + .001 ); float w = x - float( k ); vec4 n = vec4( number( k - 1, row ), number( k, row ), number( k + 1, row ), number( k + 2, row ) ); float a = n.z - n.x, b = 2. * n.x - 5. * n.y + 4. * n.z - n.w, c = 3. * ( n.y - n.z ) + n.w - n.x;
    return vec2( ${f(gain)} * ( n.y + .5 * w * ( a + w * ( b + w * c ) ) - ${f(mean)} ), ${f(gain / station)} * .5 * ( a + w * ( 2. * b + 3. * w * c ) ) ); }`;

export class Comb extends THREE.Group {
  // sizes: [parts between two stations, plates on each side of the visitor], from the coarsest; the first one is for all the others
  constructor(land, runs, look, { sizes = [[6], [16, 24], [48, 5]], gain = .2, blue = BLUE, dusk = 0x30343c } = {}) {
    super(); const [x, z] = land.world(0, 0), last = runs.physical.last, rows = Math.round(land.long / land.dq) + 1, numbers = new THREE.DataTexture(runs.physical.v, STATIONS, last + 1, THREE.RedFormat, THREE.FloatType); numbers.needsUpdate = true;
    this.position.set(x, 0, z); this.rotation.y = Math.atan2(-land.right[1], land.right[0]); // here x runs along the ring, -z along time
    Object.assign(this, { land, rows, sizes, curve: curve(land, gain, runs.mean, Math.round((last + 1) / rows), last) });
    this.u = { uRun: { value: numbers }, uNow: { value: 0 }, uLit: { value: 1 }, uFrom: { value: sizes.map(() => 0) }, uBlue: { value: new THREE.Color(...blue) }, uDusk: { value: new THREE.Color(dusk) }, uFar: { value: new THREE.Color() } };
    sizes.forEach(([parts, around], i) => { const m = look.clone(); m.onBeforeCompile = (s, r) => { look.onBeforeCompile.call(m, s, r); this.cut(s, i); }; m.customProgramCacheKey = () => look.customProgramCacheKey() + ' comb' + i; this.add(new THREE.Mesh(this.outline(parts, around ? 2 * around : rows), m)); });
    this.add(this.blade = this.light(sizes[1][0]));
  }

  // three strips along the ring: face, edge, back.  x = station, y = which of the six lines
  outline(parts, count) {
    const p = [], ix = []; for (let i = 0; i <= STATIONS * parts; i++) for (let e = 0; e < 6; e++) { p.push(i / parts, e, 0); if (i && e % 2) { const a = 6 * i + e, b = a - 6; ix.push(b - 1, a - 1, a, b - 1, a, b); } }
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.instanceCount = count; return this.around(g);
  }
  around(g) { const { wide, long } = this.land; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(wide / 2, 0, -long / 2), Math.hypot(wide, long) / 2 + 6); return g; }

  cut(s, i) {
    Object.assign(s.uniforms, this.u); const { station, dq } = this.land, finer = this.sizes[i + 1], n = this.sizes.length;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${this.curve} uniform int uFrom[ ${n} ]; varying float vPlate, vDeep, vOver, vFace, vEdge, vAcross; varying vec3 vSheet, vAlong; vec3 spot;`)
      .replace('#include <beginnormal_vertex>', `
      int row = gl_InstanceID${i ? ` + uFrom[ ${i} ]` : ''}, e = int( position.y + .5 ); bool gone = ${finer ? `row >= uFrom[ ${i + 1} ] && row < uFrom[ ${i + 1} ] + ${2 * finer[1]}` : 'false'}, edge = e == 2 || e == 3; float side = e < 3 ? 1. : -1.;
      vec2 own = curve( position.x, row ); vec3 objectNormal = edge ? normalize( vec3( - own.y, 1., side * .8 ) ) : vec3( 0., 0., side );
      spot = gone ? vec3( 0., -9., 0. ) : vec3( position.x * ${f(station)}, e == 0 || e == 5 ? ${f(FOOT)} : own.x, side * ${f(THICK / 2)} - float( row ) * ${f(dq)} );
      vPlate = float( row ); vDeep = own.x - spot.y; vOver = curve( position.x, row - int( side ) ).x - spot.y; vFace = objectNormal.z; vEdge = edge ? 1. : 0.; vAcross = e == 3 ? 1. : 0.;
      vSheet = normalMatrix * vec3( 0., 0., 1. ); vAlong = normalMatrix * vec3( 1., edge ? own.y : 0., 0. );`)
      .replace('#include <begin_vertex>', `vec3 transformed = spot; vec2 sheet = vec2( spot.x, edge ? spot.z * 4. : spot.y ) * .3 + vPlate * .37;
      #ifdef USE_MAP
        vMapUv = sheet;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = sheet;
      #endif
      #ifdef USE_ANISOTROPY
        vUv = sheet;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n uniform float uNow, uLit; uniform vec3 uBlue, uDusk, uFar; varying float vPlate, vDeep, vOver, vFace, vEdge, vAcross; varying vec3 vSheet, vAlong;')
      // the present: blue steel in the place of brass, its stains stay; between two instants the light passes from one plate to the next
      .replace('#include <color_fragment>', `#include <color_fragment>
      float off = vPlate - uNow, one = max( 0., 1. - abs( off ) ) * uLit, stain = dot( diffuseColor.rgb, vec3( .9 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, uBlue * ( .4 + stain ), one );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n stain = ( .2 + .9 * stain ) * mix( 1.7, .5, smoothstep( .35, 1., roughnessFactor / roughness ) );')
      // far away an edge is thinner than a pixel: there it takes the light of the face, or it would glitter. The scratches run along the plate
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float thin = vEdge * smoothstep( .3, .8, fwidth( vAcross ) ), seen = sign( dot( vSheet, vViewPosition ) ); normal = nonPerturbedNormal = normalize( mix( normal, normalize( vSheet ) * seen, thin ) );
      #ifdef USE_ANISOTROPY
        tbn[ 0 ] = normalize( vAlong ); tbn[ 1 ] = normalize( cross( normal, tbn[ 0 ] ) );
      #endif`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      // between two plates it gets dark: how much of the open is still in sight over the edge of the next one
      float open = mix( clamp( 1. - vOver / sqrt( vOver * vOver + ${f((dq - THICK) ** 2)} ), 0., 1. ), 1., vEdge );
      // a fine dark line under every edge, as far as there is room for it
      float metre = fwidth( vDeep ) + 1e-4; open *= 1. - .6 * ( 1. - smoothstep( .6, 1.8, vDeep / metre ) ) * smoothstep( 2., 9., ( vDeep - vOver ) / metre ) * ( 1. - vEdge * ( 1. - thin ) );
      // near the present the cold light takes the place of the warm one: their sum would be white
      float far = max( 0., abs( off ) - .5 ) * ${f(dq)}, warm = open * ( 1. - uLit * .9 / ( 1. + far * far * .16 ) ); reflectedLight.directDiffuse *= warm; reflectedLight.directSpecular *= warm; reflectedLight.indirectDiffuse *= warm; reflectedLight.indirectSpecular *= warm;
      float own = max( 0., 1. - abs( off ) ) * stain * ( .12 + .8 * exp( - vDeep * 1.3 ) ), facing = max( 0., mix( vFace, seen, thin ) * sign( off ) ), rim = vEdge * ( 1. - thin );
      totalEmissiveRadiance += uBlue * uLit * ( own + min( 1., abs( off ) ) * ( .3 * facing * open + .16 * rim ) / ( 1. + far * far * .6 ) ) + diffuseColor.rgb * uDusk * rim;`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix( gl_FragColor.rgb, uFar, 1. - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth ) );');
  }

  // the light that stands on the plate of the present, in the dust: strong along the edge, and at the height of the dunes a straight bar, like the glow of a long lamp.
  // To the eye the bar is always about as thick; near the present, or for who looks down on it, the plate is enough and the bar goes away.
  light(parts) {
    const n = STATIONS * parts, p = [], ix = [], { station, dq, wide } = this.land; for (let i = 0; i <= n; i++) for (let e = 0; e < 2; e++) { p.push(i / parts, e, 0); if (i && e) { const a = 2 * i + 1; ix.push(a - 3, a - 1, a, a - 3, a, a - 2); } }
    const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `${this.curve} varying vec2 vAt; varying float vEdge, vNear, vTall, vSeen; void main() { int row = int( uNow ); vec3 at = vec3( position.x * ${f(station)}, 0., - uNow * ${f(dq)} ); float edge = mix( curve( position.x, row ).x, curve( position.x, row + 1 ).x, uNow - float( row ) );
        vNear = length( ( modelViewMatrix * vec4( at, 1. ) ).xyz ); vTall = .2 + .01 * vNear * ( 1. - smoothstep( .04, .14, ( cameraPosition.y - 2. ) / vNear ) ); at.y = mix( edge, 1.8 + 5. * vTall, position.y ); vAt = at.xy; vEdge = edge; vec4 seen = modelViewMatrix * vec4( at, 1. ); vSeen = abs( dot( normalize( seen.xyz ), normalize( normalMatrix * vec3( 0., 0., 1. ) ) ) ); gl_Position = projectionMatrix * seen; }`,
      fragmentShader: `uniform vec3 uBlue; uniform float uLit; varying vec2 vAt; varying float vEdge, vNear, vTall, vSeen; void main() {
        float over = vAt.y - 1.8, above = over / vTall, bar = over > 0. ? .75 * exp( - above * above * .7 ) + .25 * exp( - above * .8 ) : .3 + .7 * exp( - over * over * 8. ); // a bar of light at the height of the dunes, little of it under and over
        float light = ( .4 * exp( - ( vAt.y - vEdge ) * 3. ) + mix( .05, .95, smoothstep( 15., 75., vNear ) ) * bar * smoothstep( 5., 3., above ) ) * smoothstep( 0., 16., min( vAt.x, ${f(wide)} - vAt.x ) ) * smoothstep( .5, 7., vNear ) * smoothstep( .02, .2, vSeen ), grain = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5;
        light *= uLit; gl_FragColor = vec4( pow( uBlue, vec3( .4545 ) ) * light + grain / 200. * step( .002, light ), min( 1., light * 1.6 ) ); }` }); // it also hides a little of what is behind, or in front of brass it would be white
    return new THREE.Mesh(this.around(g), m);
  }

  update(clock, camera) {
    const { u, land, sizes, rows } = this; u.uNow.value = clock.mark * land.unit / land.dq; u.uLit.value = clock.light; const here = Math.round(-this.worldToLocal(eye.copy(camera.position)).z / land.dq);
    u.uFrom.value = sizes.map(([, around]) => around ? Math.max(0, Math.min(rows - 2 * around, here - around)) : 0); // the finer plates go with the visitor
  }
}

// The night beyond the comb: a breath of cold light low on the horizon, stronger where time goes, and nothing else. It is far away, so it goes with the eye.
export class Night extends THREE.Mesh {
  constructor(heading, { color = 0x262a2c, up = 10, down = 5 } = {}) {
    const R = 500, tan = d => R * Math.tan(d * Math.PI / 180), c = new THREE.Color(color).convertLinearToSRGB(), a = heading * Math.PI / 180;
    super(new THREE.CylinderGeometry(R, R, tan(up) + tan(down), 48, 1, true).translate(0, (tan(up) - tan(down)) / 2, 0), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uCold: { value: c } },
      vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: `uniform vec3 uCold; varying vec3 vWay; void main() { vec3 way = normalize( vWay ); float up = way.y * 57.3, ahead = dot( normalize( way.xz ), vec2( ${f(Math.sin(a))}, ${f(-Math.cos(a))} ) ), grain = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5;
        float light = ( up > 0. ? ( .65 * exp( - up / 1.1 ) + .35 * exp( - up / 2.8 ) ) * smoothstep( ${f(up)}, ${f(up * .4)}, up ) : exp( - up * up / .5 ) ) * ( .35 + .65 * smoothstep( -.5, 1., ahead ) ); gl_FragColor = vec4( uCold * light + grain / 200. * step( .004, light ), 1. ); }` }));
    this.frustumCulled = false; this.renderOrder = -1; this.far = c.clone().multiplyScalar(.45);
  }
  update(camera) { this.position.copy(camera.position); }
}
