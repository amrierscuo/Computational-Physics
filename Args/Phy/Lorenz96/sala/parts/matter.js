// What things are made of. The pictures are photographs of real surfaces (tex/CREDITS.txt).
import * as THREE from 'three';
import { level } from '../js/level.js';

const loader = new THREE.ImageLoader(), KB = { oak: [28, 95], slate: [14, 75], temper: [23, 55], brass_rough: [5, 26], brass: [1, 5] }; // light, full; grain.webp has one size
export const coming = [], finer = []; // the pictures on their way; for each one the step between its two sizes (js/level.js)
// Chrome opens a picture away from the main thread, already upside down as the graphics card wants it: no picture of the hall waits for it. The others take it as it is
const apart = 'userAgentData' in navigator, how = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
const fetched = async (name, full) => {
  const url = new URL(`../tex/${name}${full || !KB[name] ? '' : '_half'}.webp`, import.meta.url).href; if (!apart) { const i = await loader.loadAsync(url); await i.decode?.().catch(() => { }); return { i }; }
  const r = await fetch(url); if (!r.ok) throw Error(name + ' ' + r.status); const b = await r.blob(), open = await createImageBitmap(b, how); return { open, i: Object.assign(new Image(), { src: URL.createObjectURL(b) }) }; // i: the same picture, closed, if the card should lose it
};
// the texture is there at once, black; its picture comes later
const picture = (name, look) => {
  const t = Object.assign(new THREE.Texture(), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, ...look }), put = ({ i, open }) => r => { t.dispose(); t.image = open || i; t.needsUpdate = true; r.initTexture(t); t.image = i; open?.close(); };
  coming.push(fetched(name, level.full).then(put)); if (KB[name]) finer.push({ kb: KB[name], load: async full => put(await fetched(name, full)) }); return t;
};
const sRGB = { colorSpace: THREE.SRGBColorSpace }, twoWays = { wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping };

let brushed = true; // does anything here use the direction of the scratches?

export function matter({ phone, drawn = true }) {
  brushed = !phone;
  const get = (...a) => drawn ? picture(...a) : null; // where nothing can be drawn no picture is fetched
  // brushed metal: the reflection is stretched across the scratches, which run along u (a phone does without)
  const metal = o => phone ? new THREE.MeshStandardMaterial({ metalness: 1, ...o }) : new THREE.MeshPhysicalMaterial({ metalness: 1, anisotropy: .7, ...o });
  const stains = get('brass_rough'), gold = get('brass', sRGB), bar = get('temper', { ...sRGB, ...twoWays }), boards = get('oak', { ...sRGB, ...twoWays }), pores = get('grain'), slate = get('slate', sRGB);
  const brass = o => metal({ color: 0xd6b765, map: gold, roughness: .48, roughnessMap: stains, ...o }), wood = o => oak(boards, pores, phone, o), fire = (...a) => tempered(bar, ...a), bright = { color: 0xdcc070, roughness: .3, envMapIntensity: 3.6 };
  return {
    metal, slate,
    // the clock is brass and plain steel
    brass: shiny(brass({ color: 0xcdb068, metalness: .9, envMapIntensity: 2 })), comb: brass({ color: 0xd2c488, roughness: .5 }), bob: brass(bright), ring: brass(bright), steel: shiny(metal({ color: 0xa9a59c, roughness: .36, roughnessMap: stains, envMapIntensity: 1.6 })),
    // the numbers are steel in the colours it takes in the fire: at the edge, which is the number, and farther down; how pure; how much one tooth differs from the next. The violet is a narrow band of the bar: there they keep closer
    blue: fire([.71, .662], 1.55, .012, true), orange: fire([.495, .52], 1.4, .012, true), violet: fire([.6125, .6125], 4.1, .003, true), hand: fire([.71, .67], 1.55, .012),
    wood: wood(), landing: wood({ emissive: 0x2a2018 }),
    dark: new THREE.MeshBasicMaterial({ color: 0x020101 }),
    // under the glass: no lamp reaches there, its light is painted
    plate: brass({ color: 0x9a7238, envMapIntensity: 3, emissive: 0x140b02, emissiveMap: gold }), well: new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: .8, side: THREE.BackSide }),
    below: brass({ roughness: .4, envMapIntensity: 7, emissive: 0x1c1104, emissiveMap: gold }), belowSteel: metal({ color: 0xb9b6ae, roughness: .3, envMapIntensity: 5 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0a0c0c, roughness: .06, metalness: 0, transparent: true, opacity: .16, depthWrite: false }),
  };
}

// relief from a height in metres, without a picture of its own
export const relief = 'vec3 bumped( vec3 n, float tall, vec3 at ) { vec3 a = dFdx( at ), b = dFdy( at ), r = cross( b, n ), s = cross( n, a ); float d = dot( a, r ); return normalize( abs( d ) * n - sign( d ) * ( dFdx( tall ) * r + dFdy( tall ) * s ) ); }\n';

// Steel coloured by fire. The picture is a bar heated at one end: `place` says where along it the colour is taken, at the edge of the tooth and 1.4 m lower;
// the marks of the file come from the same bar, drawn out along the tooth, and only turn the light. `pure` takes away the grey of the photograph. uv in metres: x across a face, y up from the edge.
// `holds`, from 0 to 1: a glow inside the edge, as long as a network follows the truth.
// Under a warm lamp blue steel would turn black: it lives by what it mirrors, and gives a small part of its colour back in every direction.
function tempered(bar, [edge, foot], pure, apart, tooth) {
  const m = new THREE.MeshStandardMaterial({ map: bar, metalness: .95, roughness: .2, envMapIntensity: 5 }), u = { uFire: { value: new THREE.Vector4(edge, foot, pure, apart) }, uHolds: { value: 0 } }; m.holds = u.uHolds; if (tooth) m.defines.TOOTH = '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'varying float vLot;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLot = 0.;
      #ifdef USE_INSTANCING
        vLot = fract( sin( dot( instanceMatrix[ 3 ].xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
      #endif`);
    s.fragmentShader = 'varying float vLot; uniform vec4 uFire; uniform float uHolds;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `
      #ifdef TOOTH
        if ( cameraPosition.y - dot( viewMatrix[ 1 ].xyz, vViewPosition ) < - .05 ) discard; // teeth go on under the floor: nobody should see it from outside
      #endif`).replace('#include <map_fragment>', `
      float nearer = log2( 1536. / float( textureSize( map, 0 ).y ) ); // 1 when the picture has half its size: its small copies are one step nearer
      vec2 at = vec2( .5 + vMapUv.x / .11, vMapUv.y / 9. + vLot * 3. ), wide = vec2( .5 + vMapUv.x, vMapUv.y * .23 + vLot * 7. ); vec3 grey = vec3( .3, .59, .11 ); float far = log2( 800. * length( fwidth( vMapUv ) ) );
      float file = mix( min( 2., dot( texture2D( map, at ).rgb, grey ) / dot( textureLod( map, at, 5. - nearer ).rgb, grey ) ), 1., clamp( far - 2.5, 0., 1. ) ) - 1.;
      float cloud = clamp( dot( textureLod( map, wide, 3. - nearer ).rgb, grey ) / dot( textureLod( map, wide, 6. - nearer ).rgb, grey ), .5, 1.6 ) - 1.; // the same marks, wide and soft: no bar takes the fire evenly
      vec3 fire = textureLod( map, vec2( .5, mix( uFire.x, uFire.y, smoothstep( 0., 1.4, - vMapUv.y ) ) + uFire.w * ( vLot - .5 + .5 * cloud ) ), 5. - nearer ).rgb; float top = max( fire.r, max( fire.g, fire.b ) );
      fire = top * pow( fire / top, vec3( uFire.z ) ); diffuseColor.rgb = fire * ( 1. + .06 * file + .06 * cloud );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp( roughness + .12 * file + .05 * cloud, .15, .42 );')
      .replace('#include <normal_fragment_maps>', 'normal = normalize( normal + .045 * file * cross( viewMatrix[ 1 ].xyz, normal ) );')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += fire * ( .03 + 2.6 * uHolds * exp( vMapUv.y * 2.6 ) * pow( fire / top, vec3( .6 ) ) ) + diffuseColor.rgb * mirrored( - vViewPosition, normal );')
      .replace('#include <aomap_fragment>', 'vec3 used = fire.b > fire.r ? vec3( .8, 1., 1.45 ) : vec3( .95, .84, .62 ); reflectedLight.directDiffuse *= used; reflectedLight.directSpecular *= used;'); // the eye gets used to a warm lamp: the cold colours stay cold, orange does not turn pale
  };
  m.customProgramCacheKey = () => 'fire'; return m;
}

// a metal that also mirrors the hall as it is now, not only its picture
function shiny(m) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * mirrored( - vViewPosition, normal );'); };
  m.customProgramCacheKey = () => 'shiny'; return m;
}

// Oak. uv in metres: x across the board, y along the grain. The attribute `board` = where its piece begins in the picture, how wide it is there, a number of its own, its width in metres;
// without it (0, 0, 0, 1) the boards are 5.5 m wide. Closer, a second and a third layer bring in the pores.
function oak(map, pores, phone, look) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .55, envMapIntensity: .35, dithering: true, ...look });
  m.onBeforeCompile = s => {
    s.uniforms.uPores = { value: pores };
    s.vertexShader = 'attribute vec4 board; varying vec4 vBoard;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBoard = board;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n uniform sampler2D uPores; varying vec4 vBoard; float tall;\n' + relief).replace('#include <map_fragment>', `
      vec2 m = vMapUv; vec4 b = vBoard; if ( b.y == 0. ) { float k = floor( m.x / 5.5 ); m.x -= 5.5 * k; b = vec4( .25 * step( .5, fract( k * .618 ) ), .25, fract( k * .618 + .3 ), 5.5 ); }
      vec2 one = vec2( b.y / b.w, .05 ); float u = m.x / b.w, lot = fract( b.z * 17.3 ), edge = min( m.x, b.w - m.x ), w = max( fwidth( vMapUv.x ), 1e-4 ), near = clamp( .006 / w, 0., 1. );
      vec3 grain = textureGrad( map, vec2( b.x + b.y * clamp( b.z > .5 ? 1. - u : u, .015, .985 ), m.y * .05 + b.z * 7. ), dFdx( vMapUv ) * one, dFdy( vMapUv ) * one ).rgb;
      float fine = texture2D( uPores, vMapUv * vec2( 1.4, .55 ) + b.z ).g - .5; ${phone ? '' : 'fine += .8 * ( texture2D( uPores, vMapUv * vec2( 5.3, 1.7 ) + b.z * 3. ).g - .5 );'}
      diffuseColor.rgb *= grain * ( .72 + .5 * lot ) * vec3( 1., 1. - .1 * b.z, 1. - .22 * b.z ) * max( .12, 1. + 1.5 * fine ) * ( .15 + .85 * smoothstep( .006, .045 + min( w, 1. ), edge ) );
      tall = ( grain.r * .02 + fine * .0035 ) * near - .02 * exp( - edge * edge * 700. ) * clamp( .04 / w, 0., 1. );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp( roughness - .35 * fine, .35, .9 );')
      .replace('#include <normal_fragment_maps>', 'normal = bumped( normal, tall, - vViewPosition );')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'oak'; return m;
}

// many quads in one geometry: add([a, b, c, d], [uv, uv, uv, uv], board), corners counterclockwise for who sees them
export class Quads {
  p = []; uv = []; n = []; board = [];
  add(c, uv, board = [0, 0, 0, 1]) {
    const [a, b, , d] = c.map(v => new THREE.Vector3(...v)), n = b.sub(a).cross(d.sub(a)).normalize();
    for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...c[i]); this.uv.push(...uv[i]); this.n.push(n.x, n.y, n.z); this.board.push(...board); }
  }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['uv', this.uv, 2], ['normal', this.n, 3], ['board', this.board, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g; }
}

// several shapes of the same material in one
export function joined(...shapes) {
  shapes = shapes.map(g => g.index ? g.toNonIndexed() : g); const all = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv', 'tangent']) {
    const l = shapes.map(g => g.attributes[k]); if (!l.every(Boolean)) continue;
    const o = new Float32Array(l.reduce((s, a) => s + a.array.length, 0)); let i = 0; for (const a of l) { o.set(a.array, i); i += a.array.length; } all.setAttribute(k, new THREE.BufferAttribute(o, l[0].itemSize));
  }
  return all;
}

// a round thing turned on a lathe; the scratches go round, and their direction is given: guessed from the uv it would change at every facet
export function turned(profile, n = 96) {
  const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), n), p = g.attributes.position, t = new Float32Array(4 * p.count), wide = g.parameters.points.length; if (!brushed) return g;
  for (let i = 0; i < p.count; i++) { const a = Math.floor(i / wide) / n * 2 * Math.PI; t.set([Math.cos(a), 0, -Math.sin(a), 1], 4 * i); } return g.setAttribute('tangent', new THREE.BufferAttribute(t, 4));
}

// a screw with its slot, standing on y = 0; the slot is a dark strip
export const screw = (r, h, n = 28) => turned([[0, h], [r * .9, h], [r, h - r * .1], [r, 0]].reverse(), n);
