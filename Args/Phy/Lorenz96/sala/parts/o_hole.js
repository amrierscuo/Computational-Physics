// A hole onto another place, drawn over the picture of this one: the hole marks its pixels in the stencil, the marked pixels are wiped,
// and the other place is drawn on them alone, with the same eye.
import * as THREE from 'three';

const DEEP = .09;            // the hole is a short drum behind its face: the near plane of the eye never opens it
const DAYLIGHT = 0xb9bdc0;   // what one sees until the other place has arrived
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
    for (const o of this.scene.children) o.frustumCulled = false;
  }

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
