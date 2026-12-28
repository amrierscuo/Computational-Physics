// Lines and points with a size in metres (the graphics card alone draws lines one pixel wide and square points).
import * as THREE from 'three';

export const pixel = { value: .001 }; // size of a pixel at one metre from the eye, kept up to date by the room

// A thread through n points. Any material will do; it is always turned to the eye and never thinner than a pixel: farther away it pales instead.
export class Thread extends THREE.Mesh {
  constructor(n, material = new THREE.MeshBasicMaterial(), width = .02) {
    const g = new THREE.BufferGeometry(), ix = []; for (let i = 1; i < n; i++) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
    g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('along', new THREE.BufferAttribute(new Float32Array(n * 8), 4));
    super(g, material); this.frustumCulled = false; this.n = n; this.width = { value: width }; // width.value can be changed at any time
    material.transparent = true; material.depthWrite = false; material.side = THREE.DoubleSide; material.forceSinglePass = true;
    material.onBeforeCompile = s => {
      s.uniforms.uWidth = this.width; s.uniforms.uPixel = pixel;
      s.vertexShader = 'attribute vec4 along; uniform float uWidth, uPixel; varying float vShow;\n' + s.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vec3 across = cross((modelViewMatrix * vec4(along.xyz, 0.)).xyz, mvPosition.xyz);
        float least = -mvPosition.z * uPixel * 1.4; vShow = (abs(along.w) - 1.) * min(1., uWidth / least);
        mvPosition.xyz += normalize(across + vec3(1e-9)) * sign(along.w) * max(uWidth, least) * .5; gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = 'varying float vShow;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vShow;');
    };
  }
  // p = [x, y, z, ...]; show(i) from 0 to 1 is how visible each point is
  set(p, show = () => 1) {
    const P = this.geometry.attributes.position.array, A = this.geometry.attributes.along.array, n = this.n;
    for (let i = 0; i < n; i++) {
      const a = 3 * Math.max(0, i - 1), b = 3 * Math.min(n - 1, i + 1), s = 1 + show(i);
      for (let e = 0; e < 2; e++) { for (let c = 0; c < 3; c++) { P[6 * i + 3 * e + c] = p[3 * i + c]; A[8 * i + 4 * e + c] = p[b + c] - p[a + c]; } A[8 * i + 4 * e + 3] = e ? s : -s; }
    }
    for (const k of ['position', 'along']) this.geometry.attributes[k].needsUpdate = true; return this;
  }
}

// round points, size in metres, never smaller than a pixel and a half
export function grains({ size = .05, ...look } = {}) {
  const m = new THREE.PointsMaterial({ size, transparent: true, depthWrite: false, ...look });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('scale / - mvPosition.z', 'scale * projectionMatrix[1][1] / - mvPosition.z').replace('#include <logdepthbuf_vertex>', 'gl_PointSize = max(gl_PointSize, 1.5);\n#include <logdepthbuf_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float edge = length(gl_PointCoord - .5); if (edge > .5) discard; diffuseColor.a *= smoothstep(.5, .36, edge);');
  };
  return m;
}
