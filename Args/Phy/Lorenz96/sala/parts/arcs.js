// The current: a line of light that jumps from tip to tip, all round each wheel. It is the plot of value against station, closed like the ring of stations:
// blue for the truth, the colour of its steel for a network. While the two agree there is one line, nearly white; where they part it splits into its colours.
// It never breaks: when a tooth has sunk under the floor the line goes into its slot, when it has gone up out of sight the line goes up with it.
import * as THREE from 'three';
import { STATIONS, COLORS } from '../js/data.js';

const f = x => x.toFixed(4), PARTS = 9, LOW = .07, HIGH = 30; // pieces from one tooth to the next; the mouth of a slot; higher than one can see

// uFoot: where the wheel of each line stands, and where its run begins in uTip (the truth is the first).  fork: how far the prongs of a network's tooth are from its middle, as a part of the way to the next one
const vertexShader = (R, runs, lines, fork) => `
  uniform float uTip[ ${runs * STATIONS} ], uTime, uBeat, uPixel, uFew; uniform vec4 uFoot[ ${lines} ]; uniform vec3 uColor[ ${lines} ]; uniform vec2 uSize; varying vec2 vAt, vWide; flat varying vec4 vEnds; flat varying vec3 vColor;
  int line; float high( int from, int k ) { return uTip[ from + k % ${STATIONS} ]; }
  vec3 tip( int k ) { float a = float( k ) * ${f(2 * Math.PI / STATIONS)}; return vec3( ${f(R)} * sin( a ), high( int( uFoot[ line ].w ), k ), ${f(-R)} * cos( a ) ); }
  float apart( int k ) { return smoothstep( .02, .2, abs( high( int( uFoot[ line ].w ), k ) - high( 0, k ) ) ); } // from the truth
  float dice( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) * 2. - 1.; }
  float rough( float x, float t ) { vec2 i = floor( vec2( x, t ) ), u = fract( vec2( x, t ) ); u.y *= u.y * ( 3. - 2. * u.y ); return mix( mix( dice( i ), dice( i + vec2( 1., 0. ) ), u.x ), mix( dice( i + vec2( 0., 1. ) ), dice( i + 1. ), u.x ), u.y ); }
  // the point i on the way from the tip k to the next one: straight, as a plot draws it, but never still. Two runs with the same numbers take the same way;
  // where a network has left the truth there is no steel in the middle of its tooth, and the line runs over both prongs
  vec3 way( int k, int i ) {
    vec3 a = tip( k ), b = tip( k + 1 ), along = b - a, off = normalize( vec3( a.x, 0., a.z ) ), up = normalize( cross( off, along ) );
    float v = clamp( float( i - 1 ) / ${f(PARTS - 2)}, 0., 1. ), w = i == 0 ? 0. : i == ${PARTS} ? 1. : mix( ${f(fork)}, ${f(1 - fork)}, v ), s = float( k ) * 31., much = min( 1., 6. * v * ( 1. - v ) ) * min( 4., length( along ) ) * ( .035 + .06 * uBeat );
    vec3 at = a + along * w; at.y = mix( at.y, mix( a.y, b.y, v ), apart( w < .5 ? k : k + 1 ) );
    return uFoot[ line ].xyz + at + much * ( off * ( rough( s + w * 3., uTime * 4. ) + .6 * rough( s + w * 9. + 50., uTime * 9. ) ) + up * ( rough( s + w * 3. + 100., uTime * 4. ) + .6 * rough( s + w * 9. + 150., uTime * 9. ) ) );
  }
  void main() {
    line = gl_InstanceID / ${STATIONS * PARTS}; int k = gl_InstanceID / ${PARTS} % ${STATIONS}, i = gl_InstanceID % ${PARTS}; vec4 A = modelViewMatrix * vec4( way( k, i ), 1. ), B = modelViewMatrix * vec4( way( k, i + 1 ), 1. );
    vColor = uColor[ line ]; vAt = vec2( 0. ); vWide = vec2( 1. ); vEnds = vec4( 0. ); gl_Position = vec4( 2., 2., 2., 1. ); if ( min( A.z, B.z ) > - .1 ) return;
    float cut = ( - .1 - A.z ) / ( B.z - A.z ); if ( A.z > - .1 ) A = mix( A, B, cut ); else if ( B.z > - .1 ) B = mix( A, B, cut ); // what is behind the eye is cut off
    vec4 a = projectionMatrix * A, b = projectionMatrix * B; vEnds = vec4( a.xy / a.w, b.xy / b.w ) * .5 * uSize.xyxy; vec2 d = vEnds.zw - vEnds.xy; d = dot( d, d ) > 1e-4 ? normalize( d ) : vec2( 1., 0. );
    bool end = position.x > 0.; vec4 M = end ? B : A; float far = length( M.xyz ), pixel = far * uPixel; vWide = vec2( clamp( .007 / pixel, 1.1 * uFew, 12. ), clamp( .045 / pixel, 3.5 * uFew, 60. ) ); float r = 5. * vWide.y; // the light and its glow, in pixels
    vAt = ( end ? vEnds.zw + d * r : vEnds.xy - d * r ) + vec2( - d.y, d.x ) * position.y * r;
    M.xyz *= max( .5, 1. - .12 / far ); M = projectionMatrix * M; gl_Position = vec4( vAt / ( .5 * uSize ), M.z / M.w, 1. ); // a hand nearer to the eye than the steel it leaves
  }`;
const fragmentShader = `
  uniform float uLit; varying vec2 vAt, vWide; flat varying vec4 vEnds; flat varying vec3 vColor;
  void main() {
    vec2 d = vEnds.zw - vEnds.xy, p = vAt - vEnds.xy; float off = length( p - d * clamp( dot( p, d ) / max( dot( d, d ), 1e-4 ), 0., 1. ) ), h = off / vWide.y, core = exp( - off * off / vWide.x / vWide.x ), halo = exp( - h * 1.6 ) * smoothstep( 5., 3., h );
    gl_FragColor = vec4( ( vColor * ( 3.2 * core + .34 * halo ) + .5 * core ) * uLit, 1. );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Arcs extends THREE.Mesh {
  constructor(crowns, pixel, prong = .112) {
    const runs = [...new Set(['physical', ...crowns.list.map(c => c.run)])], lines = crowns.list.flatMap(c => [...new Set(['physical', c.run])].map(run => ({ c, run }))); // on the wheel of a network there is the truth too
    const uniforms = { uTip: { value: new Float32Array(runs.length * STATIONS) }, uTime: { value: 0 }, uBeat: { value: 0 }, uLit: { value: 1 }, uFew: { value: 1 }, uSize: { value: new THREE.Vector2() }, uPixel: pixel,
      uFoot: { value: lines.map(({ c, run }) => new THREE.Vector4(c.x, c.y || 0, c.z, runs.indexOf(run) * STATIONS)) }, uColor: { value: lines.map(({ run }) => new THREE.Color(COLORS[run])) } };
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = lines.length * STATIONS * PARTS;
    // one drawing for all the lines; the brighter wins, so there are no knots where two pieces meet
    super(g, new THREE.ShaderMaterial({ uniforms, vertexShader: vertexShader(crowns.radius, runs.length, lines.length, prong / (2 * crowns.radius * Math.sin(Math.PI / STATIONS))), fragmentShader, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    Object.assign(this, { crowns, runs, lines, u: uniforms, frustumCulled: false });
  }
  update(clock, renderer, calm) {
    const { u, runs, crowns } = this, tips = u.uTip.value; runs.forEach((run, i) => { const h = crowns.heights[run]; for (let k = 0; k < STATIONS; k++) tips[i * STATIONS + k] = Math.min(HIGH, Math.max(LOW, h[k])); }); // the heights are the ones of the teeth
    u.uTime.value = calm ? 0 : clock.ran % 1000; u.uBeat.value = calm ? 0 : Math.exp(-7 * (clock.total % 1) * clock.seconds); // stronger at every beat
    renderer.getDrawingBufferSize(u.uSize.value); u.uFew.value = Math.max(.7, Math.min(1, renderer.getPixelRatio() / Math.min(devicePixelRatio, 2))); // with fewer pixels a far line does not swell
  }
}
