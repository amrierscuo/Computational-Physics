// A hole onto another place, drawn over the picture of this one: the hole marks its pixels in the stencil, the marked pixels are wiped,
// and the other place is drawn on them alone, with the same eye.
import * as THREE from 'three';

const DEEP = .09;            // the hole is a short drum behind its face: the near plane of the eye never opens it
const DAYLIGHT = 0xb9bdc0;   // what closes the hole until the other place has arrived: opal glass with the day behind it, a small dial of the same make as the great window.
// Its one hand goes round once while the pieces come, and the days it has passed turn from grey to black. When it is back at the top the glass clears
const PANE = `uniform float uDone, uClear; varying vec2 at;
  float edge( float d, float w ) { return smoothstep( w, - w, d ); }
  float dice( float n ) { return fract( sin( n * 12.9898 ) * 43758.5453 ); }
  float fog( vec2 p ) { return sin( p.x * 3.1 + 1.7 * sin( p.y * 2.3 + .6 ) ) * sin( p.y * 2.7 + 1.3 * sin( p.x * 1.9 + 2. ) ); } // the day behind it is not even
  void main() {
    float r = length( at ), w = fwidth( r ) * .8, turn = fract( atan( at.x, at.y ) / 6.283185 + 1. ), many = r < .34 ? 1. : r < .74 ? 5. : 15., x = turn * many + ( many > 9. ? .5 : 0. ), pane = mod( floor( x ), many ) + many * 7., lot = dice( pane );
    vec3 c = mix( vec3( .47, .54, .62 ), vec3( .62, .575, .50 ), dice( pane + .5 ) ) * ( .84 + .22 * lot ) * ( 1. - .24 * r * r + .1 * at.y + .07 * fog( at ) + .04 * fog( at * 3.7 + lot * 9. ) );
    float lead = r > 1.18 ? 1. : min( many < 2. ? 1. : abs( fract( x + .5 ) - .5 ) * 6.283185 * r / many, min( abs( r - .34 ), abs( r - .74 ) ) );
    float day = turn * 75., n = floor( day + .5 ), off = abs( day - n ) * 6.283185 * r / 75., five = step( mod( n, 5. ), .5 ), past = step( mod( n, 75. ), uDone * 75. - .001 ) * step( .001, uDone );
    float iron = max( edge( lead - .005, w ) * .8, max( edge( abs( r - 1.18 ) - .007, w ), edge( abs( r - 1.27 ) - .007, w ) ) );
    iron = max( iron, edge( off - mix( .005, .013, five ), w ) * step( 1.18, r ) * step( r, 1.27 ) * mix( .3, 1., past ) );
    float a = 6.283185 * uDone; vec2 up = vec2( sin( a ), cos( a ) ); float along = dot( at, up ), across = abs( dot( at, vec2( up.y, - up.x ) ) );
    iron = max( iron, max( edge( r - .06, w ), edge( across - .008 - .014 * ( 1.16 - along ), w ) * step( - .26, along ) * step( along, 1.16 ) ) );
    gl_FragColor = vec4( c * ( 1. - .96 * iron ), 1. - uClear );
    #include <colorspace_fragment>
  }`;
const plane = new THREE.Vector4(), corner = new THREE.Vector4();

export class Hole {
  // a round hole of radius r, its middle at a height, facing z in the frame of a matrix
  constructor(renderer, frame, r, high) {
    Object.assign(this, { renderer, frame, high, eye: new THREE.PerspectiveCamera(), sees: new THREE.Matrix4(), middle: new THREE.Vector3(0, high, 0).applyMatrix4(frame) });
    this.rim = [...Array(16)].map((_, i) => i * Math.PI / 8).map(a => new THREE.Vector4(1.03 * r * Math.cos(a), high + 1.03 * r * Math.sin(a), 0, 1).applyMatrix4(frame));
    const marked = { stencilWrite: true, stencilRef: 1 };
    this.drum = new THREE.Mesh(new THREE.CylinderGeometry(r - .001, r - .001, DEEP, 96).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ ...marked, stencilZPass: THREE.ReplaceStencilOp, side: THREE.DoubleSide, colorWrite: false, depthWrite: false }));
    this.wipe = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...marked, stencilFunc: THREE.EqualStencilFunc, depthFunc: THREE.AlwaysDepth, uniforms: { tint: { value: new THREE.Color() } },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: 'uniform vec3 tint; void main() { gl_FragColor = vec4(tint, 1.);\n#include <colorspace_fragment>\n}',
    }));
    this.wipe.renderOrder = 1; this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; this.scene.add(this.drum, this.wipe);
    this.glass = new THREE.Scene(); this.glass.matrixWorldAutoUpdate = false; this.pane = new THREE.Mesh(new THREE.CircleGeometry(r, 96), new THREE.ShaderMaterial({ ...marked, stencilFunc: THREE.EqualStencilFunc, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
      uniforms: { uDone: { value: 0 }, uClear: { value: 0 } }, vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: PANE }));
    this.pane.matrixWorld.makeTranslation(0, high, 0).premultiply(frame); this.glass.add(this.pane); for (const o of [...this.scene.children, this.pane]) o.frustumCulled = false;
  }
  // done: how much of the other place is here, from 0 to 1; there: all of it
  wait(done, there, dt) { const { uDone, uClear } = this.pane.material.uniforms; uDone.value += (done - uDone.value) * (1 - Math.exp((there ? -10 : -4) * dt)); if (there) uClear.value = Math.min(1, uClear.value + dt / .9); }

  // not when all its rim lies beyond one side of the picture, or behind the eye
  inSight(camera) {
    this.sees.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const rim = this.rim.map(v => corner.copy(v).applyMatrix4(this.sees).toArray());
    return !rim.every(v => v[3] < 0) && ![0, 1].some(i => [-1, 1].some(s => rim.every(v => v[i] * s > v[3])));
  }

  // z: how far the eye is from the face of the hole, on which side; other: the scene behind it
  draw(camera, z, other) {
    if (!this.inSight(camera)) return;
    const { renderer, eye } = this, side = Math.sign(z) || 1, sky = other?.background;
    this.drum.matrixWorld.makeTranslation(0, this.high, -side * DEEP / 2).premultiply(this.frame); this.wipe.material.uniforms.tint.value.set(!other ? DAYLIGHT : sky || 0);
    renderer.autoClear = false; renderer.render(this.scene, camera);
    if (other) {
      eye.copy(camera, false); if (Math.abs(z) > .2) this.cut(side); other.background = null;       // a background would wipe the whole picture
      this.marked(1, other, eye); other.background = sky;
    }
    if (this.pane.material.uniforms.uClear.value < 1) renderer.render(this.glass, camera);
    renderer.autoClear = true;
  }
  // draws a scene on the pixels that have this mark
  marked(mark, scene, eye) {
    const { renderer } = this, { stencil } = renderer.state.buffers, gl = renderer.getContext(); stencil.setTest(true); stencil.setFunc(gl.EQUAL, mark, 255); stencil.setOp(gl.KEEP, gl.KEEP, gl.KEEP);
    stencil.setLocked(true); renderer.render(scene, eye); stencil.setLocked(false); stencil.setTest(false);
  }
  // One thing of the other place, drawn where no pixel has its mark: nobody sees it, but its shape and its pictures go to the graphics card now, and not all together at the first look through the hole
  warm(scene, one, camera) {
    const all = one.parent.children, { renderer } = this; for (const o of all) o.visible = o === one; renderer.autoClear = false; this.marked(7, scene, camera); renderer.autoClear = true; for (const o of all) o.visible = true;
  }

  // The near plane of the other picture is the face of the hole: what stands there between the eye and the hole is not in sight.
  // The projection is bent as in the mirrors of three.js (Reflector.js)
  cut(side) {
    const { eye } = this, P = eye.projectionMatrix.elements, n = new THREE.Vector3(0, 0, -side).transformDirection(this.frame).transformDirection(eye.matrixWorldInverse);
    plane.set(n.x, n.y, n.z, -n.dot(this.middle.clone().applyMatrix4(eye.matrixWorldInverse)));
    corner.set((Math.sign(plane.x) + P[8]) / P[0], (Math.sign(plane.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); plane.multiplyScalar(2 / plane.dot(corner));
    [P[2], P[6], P[10], P[14]] = [plane.x, plane.y, plane.z + 1, plane.w];
  }
}
