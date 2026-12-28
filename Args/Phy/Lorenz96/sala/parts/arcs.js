// The current: a line of light that jumps from tip to tip, all round each wheel. It is the plot of value against station, closed like the ring of stations:
// blue for the truth, the colour of its steel for a network. While the two agree there is one line, nearly white; where they part it splits into its colours.
// A spark holds only between tips that are near each other: when a network runs away its line breaks.
import * as THREE from 'three';
import { STATIONS, COLORS } from '../js/data.js';

const f = x => x.toFixed(4), PARTS = 9, BREAKS = [3.2, 5.5]; // metres between two tips: from here the spark gets weak, there it is gone

// uFoot: where the wheel of each line stands, and where its run begins in uTip
const vertexShader = (R, runs, lines) => `
  uniform float uTip[ ${runs * STATIONS} ], uTime, uBeat, uPixel; uniform vec4 uFoot[ ${lines} ]; uniform vec3 uColor[ ${lines} ]; uniform vec2 uSize; varying vec2 vAt; flat varying vec4 vEnds; flat varying vec3 vLook, vColor;
  int line; vec3 tip( int k ) { k = k % ${STATIONS}; float a = float( k ) * ${f(2 * Math.PI / STATIONS)}; return vec3( ${f(R)} * sin( a ), uTip[ int( uFoot[ line ].w ) + k ], ${f(-R)} * cos( a ) ); }
  float dice( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) * 2. - 1.; }
  float rough( float x, float t ) { vec2 i = floor( vec2( x, t ) ), u = fract( vec2( x, t ) ); u.y *= u.y * ( 3. - 2. * u.y ); return mix( mix( dice( i ), dice( i + vec2( 1., 0. ) ), u.x ), mix( dice( i + vec2( 0., 1. ) ), dice( i + 1. ), u.x ), u.y ); }
  // from the tip k to the next one: straight, as a plot draws it, but never still. Two runs with the same numbers take the same way
  vec3 way( int k, float w ) {
    vec3 a = tip( k ), along = tip( k + 1 ) - a, off = normalize( vec3( a.x, 0., a.z ) ), up = normalize( cross( off, along ) ); float s = float( k ) * 31., much = min( 1., 6. * w * ( 1. - w ) ) * length( along ) * ( .035 + .06 * uBeat );
    return uFoot[ line ].xyz + a + along * w + much * ( off * ( rough( s + w * 3., uTime * 4. ) + .6 * rough( s + w * 9. + 50., uTime * 9. ) ) + up * ( rough( s + w * 3. + 100., uTime * 4. ) + .6 * rough( s + w * 9. + 150., uTime * 9. ) ) );
  }
  void main() {
    line = gl_InstanceID / ${STATIONS * PARTS}; int k = gl_InstanceID / ${PARTS} % ${STATIONS}, i = gl_InstanceID % ${PARTS}; vec4 A = modelViewMatrix * vec4( way( k, float( i ) / ${f(PARTS)} ), 1. ), B = modelViewMatrix * vec4( way( k, float( i + 1 ) / ${f(PARTS)} ), 1. ), M = .5 * ( A + B );
    float show = 1. - smoothstep( ${f(BREAKS[0])}, ${f(BREAKS[1])}, distance( tip( k ), tip( k + 1 ) ) ), far = length( M.xyz ), pixel = far * uPixel, core = max( 1.1, .007 / pixel ), halo = max( 3.5, .045 / pixel ), r = 5. * halo;
    vLook = vec3( core, halo, show ); vColor = uColor[ line ]; vAt = vec2( 0. ); vEnds = vec4( 0. ); gl_Position = vec4( 2., 2., 2., 1. ); if ( show <= 0. || max( A.z, B.z ) > - .1 ) return;
    vec4 a = projectionMatrix * A, b = projectionMatrix * B; vEnds = vec4( a.xy / a.w, b.xy / b.w ) * .5 * uSize.xyxy; vec2 d = vEnds.zw - vEnds.xy; d = dot( d, d ) > 1e-4 ? normalize( d ) : vec2( 1., 0. );
    vAt = ( position.x > 0. ? vEnds.zw + d * r : vEnds.xy - d * r ) + vec2( - d.y, d.x ) * position.y * r;
    M.xyz *= max( .5, 1. - .12 / far ); M = projectionMatrix * M; gl_Position = vec4( vAt / ( .5 * uSize ), M.z / M.w, 1. ); // a hand nearer to the eye than the steel it leaves
  }`;
const fragmentShader = `
  uniform float uLit; varying vec2 vAt; flat varying vec4 vEnds; flat varying vec3 vLook, vColor;
  void main() {
    vec2 d = vEnds.zw - vEnds.xy, p = vAt - vEnds.xy; float off = length( p - d * clamp( dot( p, d ) / max( dot( d, d ), 1e-4 ), 0., 1. ) ), h = off / vLook.y, core = exp( - off * off / vLook.x / vLook.x ), halo = exp( - h * 1.6 ) * smoothstep( 5., 3., h );
    gl_FragColor = vec4( ( vColor * ( 3.2 * core + .34 * halo ) + .5 * core ) * uLit * vLook.z, 1. );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Arcs extends THREE.Mesh {
  constructor(crowns, pixel) {
    const runs = [...new Set(['physical', ...crowns.list.map(c => c.run)])], lines = crowns.list.flatMap(c => [...new Set(['physical', c.run])].map(run => ({ c, run }))); // on the wheel of a network there is the truth too
    const uniforms = { uTip: { value: new Float32Array(runs.length * STATIONS) }, uTime: { value: 0 }, uBeat: { value: 0 }, uLit: { value: 1 }, uSize: { value: new THREE.Vector2() }, uPixel: pixel,
      uFoot: { value: lines.map(({ c, run }) => new THREE.Vector4(c.x, c.y || 0, c.z, runs.indexOf(run) * STATIONS)) }, uColor: { value: lines.map(({ run }) => new THREE.Color(COLORS[run])) } };
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = lines.length * STATIONS * PARTS;
    // one drawing for all the lines; the brighter wins, so there are no knots where two pieces meet
    super(g, new THREE.ShaderMaterial({ uniforms, vertexShader: vertexShader(crowns.radius, runs.length, lines.length), fragmentShader, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    Object.assign(this, { crowns, runs, lines, u: uniforms, frustumCulled: false });
  }
  update(clock, renderer, dt, calm) {
    const { u, runs, crowns } = this; runs.forEach((run, i) => u.uTip.value.set(crowns.heights[run], i * STATIONS)); // the heights are the ones of the teeth
    if (clock.running && !calm) u.uTime.value = (u.uTime.value + dt) % 1000; u.uBeat.value = calm ? 0 : Math.exp(-7 * (clock.total % 1) * clock.seconds); // stronger at every beat
    renderer.getDrawingBufferSize(u.uSize.value);
  }
}
