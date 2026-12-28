// The one lamp: a small opal globe under an enamelled plate, hanging on a long cord behind the pendulum. At every beat the bob goes through its light.
import * as THREE from 'three';
import { turned } from './matter.js';
import { Thread } from '../js/threads.js';
import { swing } from './pendulum.js';

export const BALL = .13;

export class Lamp extends THREE.Group {
  constructor({ power, decay, size, color = 0xffd0a0, halo = .2 }) {
    super(); Object.assign(this, { power, decay }); const light = this.light = new THREE.PointLight(color, power, 0, decay), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(5) });
    light.castShadow = true; Object.assign(light.shadow, { radius: BALL, bias: -.0004, normalBias: .02 }); light.shadow.mapSize.set(size, size); Object.assign(light.shadow.camera, { near: .3, far: 60 });
    const plate = new THREE.Mesh(turned([[.12, .06], [.42, .13], [.42, .145], [.14, .21], [.05, .24], [.05, .34], [0, .35]], 64), new THREE.MeshStandardMaterial({ color: 0x1c1f1d, roughness: .35, side: THREE.DoubleSide }));
    // the light on the dust around it, always turned to the eye; it ends before the floor, which would cut it along a line
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tint: { value: new THREE.Color(color).multiplyScalar(halo) } },
      vertexShader: 'varying vec2 at; varying float high; void main() { at = position.xy; vec4 p = modelViewMatrix * vec4( 0., 0., 0., 1. ); p.xy += at * 6.; high = dot( viewMatrix[ 1 ].xyz, p.xyz ) + cameraPosition.y; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec2 at; varying float high; uniform vec3 tint; void main() { float r = max( 0., 1. - length( at ) ) * smoothstep( 0., 1.2, high ), grain = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); gl_FragColor = vec4( tint * r * r * ( .35 + .65 * r * r * r ) + ( grain - .5 ) / 200. * step( .001, r ), 1. ); }',
    })); glow.frustumCulled = false; glow.renderOrder = 2;
    const cord = new Thread(2, new THREE.MeshBasicMaterial({ color: 0x3a2f22 }), .014).set([0, .34, 0, 0, 40, 0]);
    this.add(light, cord, new THREE.Mesh(new THREE.SphereGeometry(BALL, 32, 20), lit), plate, glow);
  }

  // the lamp goes with the bob: always on the line from the eyes through the bob, so that at every pace the bob passes in front of it. Higher up it burns brighter and in a narrower cone.
  behind([, y, z], eye) {
    const low = this.low ??= this.position.y; this.position.y = eye.y + (y - eye.y) * (this.position.z - eye.z) / (z - eye.z);
    const up = Math.max(0, this.position.y - low); this.light.intensity = this.power * (1 + .08 * up); swing[3] = Math.min(1, up / 22);
  }
}
