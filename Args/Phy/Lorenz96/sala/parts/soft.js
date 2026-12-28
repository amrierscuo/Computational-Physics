// How the one lamp gives its light: under a plate, so that the walls go up into the dark, and from a ball, not from a point: a shadow is sharp where it begins and soft farther away.
// The pendulum is a lens, a rod and two nuts, always the same: how much of the lamp is seen past them from any point is a formula, without grain and without the shadow map. The map is for the teeth.
import * as THREE from 'three';
import { LENS, ROD, NUTS, swing } from './pendulum.js';

const f = x => x.toFixed(4), v3 = a => `vec3( ${a.map(f)} )`;

// pivot: of the pendulum; ball: radius of the lamp; beam: [height above the pivot, half its height, half its depth]; box: the case, open where x + z > edge
export function lampLight({ pivot: [x, y, z], ball, beam, box }) {
  const c = THREE.ShaderChunk; for (const k of ['standard', 'physical']) THREE.ShaderLib[k].uniforms.uSwing = { value: swing };
  c.lights_pars_begin = `uniform vec4 uSwing;
    float seen( float x ) { x = clamp( x, -1., 1. ); return .5 + ( x * sqrt( 1. - x * x ) + asin( x ) ) * RECIPROCAL_PI; }   // the part of a disc of radius 1 that is seen past an edge at x from its centre
    float hidden( float x, float half_, float r ) { return seen( ( x + half_ ) / r ) - seen( ( x - half_ ) / r ); }          // the part of a disc of radius r behind a strip
    float coin( vec2 p, vec2 size, vec2 r ) { float a = length( p / size ), g = max( length( p / ( size * size ) ), 1e-3 ); vec2 n = p / max( length( p ), 1e-4 ); return a < 1e-3 ? 0. : seen( ( a - 1. ) * a / ( g * length( r * n ) ) ); } // past an ellipse
    // the plate over the lamp. Low, it lets the light go sideways and a little up; the higher the lamp hangs, the deeper it sits in it: on the floor the pool stays as wide as it was
    float under( vec3 way ) { float h = uSwing.w, up = clamp( ( h - 1.4 ) / 7., 0., 1. ); return 1. - smoothstep( mix( .12, - h / sqrt( h * h + 36. ), up ), mix( .62, - h / sqrt( h * h + 290. ), up ), - way.y / length( way ) ); }
    float lampSeen( vec3 here, vec3 lamp ) {
      here = ( here - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix ); lamp = ( lamp - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix ); vec3 way = lamp - here;
      float left = under( way ), s = ( ${f(z)} - here.z ) / way.z;                                                // where the way to the lamp crosses the plane of the pendulum
      if ( left == 0. || ! ( s > 0. && s < 1. ) ) return left;
      vec2 at = here.xy + way.xy * s - vec2( ${f(x)}, ${f(y)} ), lean = way.xy / way.z; float r = ${f(ball)} * s;             // there the lamp is a disc of radius r, longer where the way leans
      left *= 1. - hidden( at.y - ${f(beam[0])}, ${f(beam[1])} + ${f(beam[2])} * abs( lean.y ), r * sqrt( 1. + lean.y * lean.y ) );
      mat2 turn = mat2( uSwing.y, - uSwing.x, uSwing.x, uSwing.y ); at = turn * at; lean = turn * lean; vec2 wide = r * sqrt( 1. + lean * lean );
      vec2 b = at + vec2( 0., uSwing.z ); float d = max( length( b ), 1e-4 ), a = abs( dot( lean, b ) ) / d;
      left *= seen( ( d - ${LENS.map(([q, h]) => `${f(q)} + ${f(h)} * a`).reduce((p, q) => `max( ${p}, ${q} )`)} ) / ( r * sqrt( 1. + a * a ) ) );
      left *= 1. - hidden( at.x, .035 * clamp( ( at.y + ${f(ROD)} ) / .16, 0., 1. ), wide.x );
      return left * ${NUTS.map(h => `coin( b + vec2( 0., ${f(h)} ), vec2( .15, .035 + .15 * abs( lean.y ) ), wide )`).join(' * ')};
    }\n` + c.lights_pars_begin + `
    // what a polished thing mirrors: slate and oak as the lamp lights them now (less warm than they are: the eye gets used to a lamp), and in the open corner the cold of the night
    vec3 mirrored( vec3 here, vec3 n ) {
      #if NUM_POINT_LIGHTS > 0
        vec3 ray = reflect( normalize( here ), n ) * mat3( viewMatrix ), lamp = ( pointLights[ 0 ].position - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix ); here = ( here - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix );
        vec3 t = ( mix( ${v3(box.low)}, ${v3(box.high)}, step( 0., ray ) ) - here ) / ray; float d = min( t.x, min( t.y, t.z ) ); vec3 there = here + ray * d, way = lamp - there, wall = step( t, vec3( d ) );
        vec3 lit = pointLights[ 0 ].color * abs( dot( way, wall ) ) * pow( dot( way, way ), - 1.1 ) * under( way ) * mix( vec3( .03, .038, .046 ), vec3( .028, .034, .04 ), wall.y );
        return mix( lit, vec3( .09, .15, .24 ) * smoothstep( - .15, .5, ray.y ), smoothstep( - 8., 12., there.x + there.z - ${f(box.edge)} ) );
      #else
        return vec3( 0. );
      #endif
    }\n`;
  // only for the lamp that has a shadow map; where nothing of it is seen the map is not even looked at
  const map = '#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )';
  c.lights_fragment_begin = c.lights_fragment_begin.replace(map, map + '\n directLight.color *= lampSeen( geometryPosition, pointLight.position ); directLight.visible = directLight.color.r > 1e-5 && dot( geometryNormal, directLight.direction ) > 0.;');
}

// A wider, distance-aware filter in the place of the nine samples three.js takes for a point light; light.shadow.radius is the radius of the lamp in metres.
export function softShadows(seek, taps) {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment, from = chunk.indexOf('vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;'), to = chunk.indexOf('#else', from);
  if (from < 0) return; // another version of three.js: its own shadows will do
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, from) + `
    #ifdef BARE
      return 1.; // a material that is never in a shadow of the map: its program is ten times shorter
    #else
    vec3 across = normalize( cross( bd3D, abs( bd3D.y ) < .9 ? vec3( 0., 1., 0. ) : vec3( 1., 0., 0. ) ) ), along = cross( bd3D, across );
    float turn = 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ), far = length( lightToPosition ), sum = 0., n = 0.;
    #define SPOT( i, all, w ) cubeToUV( bd3D + ( across * cos( float( i ) * 2.39996 + turn ) + along * sin( float( i ) * 2.39996 + turn ) ) * sqrt( ( float( i ) + .5 ) / float( all ) ) * w, texelSize.y )
    for ( int i = 0; i < ${seek}; i ++ ) { float z = unpackRGBAToDepth( textureLod( shadowMap, SPOT( i, ${seek}, shadowRadius * .35 ), 0. ) ); if ( z < dp ) { sum += z; n ++; } }
    // the distance of what stands in the way, together with a guess (half way): a thin thing can be missed by every look, and its shadow would come out dotted
    float before = ( sum * ( shadowCameraFar - shadowCameraNear ) + n * shadowCameraNear + .5 * far ) / ( n + 1. ), wide = max( shadowRadius * ( 1. / before - 1. / far ), texelSize.y * 2. );
    sum = 0.; for ( int i = 0; i < ${taps}; i ++ ) sum += step( dp, unpackRGBAToDepth( textureLod( shadowMap, SPOT( i, ${taps}, wide ), 0. ) ) );
    return sum / float( ${taps} );
    #endif
    ` + chunk.slice(to);
}
