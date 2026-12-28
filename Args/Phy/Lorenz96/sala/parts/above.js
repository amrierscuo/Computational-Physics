// Above the pendulum: the butterfly as a hairspring, one bright wire that catches the lamp, and the small light that runs along it.
// That light falls on the beam, on the rod and on the oak: one more light, but only for the few materials that can feel it, and without shadows.
import * as THREE from 'three';

const WARM = [1, .72, .42], f = x => x.toFixed(3);

// a wire is a thin round thing: it shines where the light, the eye and its own direction fit together
const SHINE = `
  float shine( vec3 along, vec3 way, vec3 eye ) { float a = dot( along, way ), b = dot( along, eye ); return max( 0., sqrt( max( 0., 1. - a * a ) ) * sqrt( max( 0., 1. - b * b ) ) - a * b ); }`;

function wire(m, u, turns) {
  const own = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    own.call(m, s, r); Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute float order; uniform vec3 uSpark, uLamp; uniform float uPhase; uniform vec4 uAim; varying vec3 vShine;\n' + SHINE + s.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', `gl_Position = projectionMatrix * mvPosition;
      { vec3 dir = normalize( ( modelViewMatrix * vec4( along.xyz, 0. ) ).xyz ), eye = - normalize( mvPosition.xyz ), lamp = normalize( ( viewMatrix * vec4( uLamp, 1. ) ).xyz - mvPosition.xyz ), way = ( viewMatrix * vec4( uSpark, 1. ) ).xyz - mvPosition.xyz;
        float one = shine( dir, lamp, eye ), d = dot( way, way ), two = shine( dir, way / sqrt( d + 1e-6 ), eye ), behind = fract( uPhase - order ) * ${f(turns)}, aim = uAim.w * exp( - dot( transformed - uAim.xyz, transformed - uAim.xyz ) * .12 );
        vShine = vec3( .15, .11, .07 ) + vec3( 1., .7, .38 ) * ( .22 * pow( one, 8. ) + 1.5 * pow( one, 90. ) ) + vec3( 1., .78, .5 ) * ( ( .25 + 1.6 * pow( two, 10. ) ) * 2.2 / ( .6 + d ) + 1.8 * exp( - behind * 1.6 ) + 1.4 * aim ); }`);
    s.fragmentShader = 'varying vec3 vShine;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vShine;');
  };
}

// the running light, for a standard material: what the material already does stays
export function feel(m, u) {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => {
    own.call(m, s, r); Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n uniform vec3 uSpark, uGlow;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 way = ( viewMatrix * vec4( uSpark, 1. ) ).xyz - geometryPosition; float d = dot( way, way );
        if ( d < 1600. ) { IncidentLight spark; spark.visible = true; spark.direction = way / sqrt( d ); spark.color = uGlow / ( 1. + d ); RE_Direct( spark, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }`);
  }; m.customProgramCacheKey = () => key + ' spark'; return m;
}

export class Above extends THREE.Group {
  // lamp: the thing whose place the wire reflects.  near: the materials the running light can reach.  power: how much it gives
  constructor(butterfly, { lamp, near = [], power = 80, halo = 1.5 }) {
    super(); Object.assign(this, { butterfly, lamp }); const u = this.u = { uSpark: { value: new THREE.Vector3() }, uLamp: { value: new THREE.Vector3() }, uPhase: { value: 0 }, uAim: { value: new THREE.Vector4() }, uGlow: { value: new THREE.Color(...WARM).multiplyScalar(power) } };
    wire(butterfly.whole.material, u, butterfly.period); for (const m of near) feel(m, u);
    // the light on the dust around it, always turned to the eye
    const dust = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSpark: u.uSpark },
      vertexShader: `uniform vec3 uSpark; varying vec2 at; void main() { at = position.xy; vec4 p = viewMatrix * vec4( uSpark, 1. ); p.xy += at * ${f(halo)}; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec2 at; void main() { float r = length( at ), left = max( 0., 1. - r ), grain = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); gl_FragColor = vec4( vec3( ${WARM.map(f)} ) * left * left * ( .1 + .012 / ( r * r + .012 ) ) + ( grain - .5 ) / 255. * step( .001, left ), 1. ); }`,
    })); dust.frustumCulled = false; dust.renderOrder = 3; this.add(dust);
  }
  update(clock) {
    const { u, butterfly: b } = this; b.updateWorldMatrix(true, false); u.uSpark.value.copy(b.ball.position).applyMatrix4(b.matrixWorld); u.uPhase.value = b.phase(clock.total);
    if (this.lamp) this.lamp.getWorldPosition(u.uLamp.value);
    const { hint } = b, [x, y, z] = hint.visible ? hint.position : b.world(b.fell); u.uAim.value.set(x, y, z, hint.visible ? 1 : clock.light * Math.exp(-2.5 * Math.max(0, b.age(clock.total)))); // the wire lights up where one looks at it, and where a drop has just fallen
  }
}
