// WORK IN PROGRESS: a light mark for a part that is not there yet. No picture to load: the code draws it, as a builder marks a bare wall in pencil
// (a dashed frame, its two diagonals, the words).  Kept as a small tool of its own: any later place can use it as it is.
//   wall:  scene.add(await wip({ wide: 14, tall: 8.4, at: [0, 4.6, 8.98], facing: Math.PI }))      sheet:  document.body.append(await pencil({ wide: 14, tall: 8 }))
import * as THREE from 'three';

export async function pencil({ wide, tall, words = 'WORK IN PROGRESS', ink = '#2b2e33', font = 'Routed', pixels = 1400 }) {
  await document.fonts.load(`40px ${font}`).catch(() => { });
  const sheet = Object.assign(document.createElement('canvas'), { width: pixels, height: Math.round(pixels * tall / wide) }), c = sheet.getContext('2d'), m = pixels / wide, w = wide, h = tall; // from here on in metres
  c.scale(m, m); Object.assign(c, { strokeStyle: ink, fillStyle: ink, textAlign: 'center', textBaseline: 'middle', lineCap: 'round' });
  const line = (x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }, e = .25;
  c.lineWidth = .035; c.setLineDash([.32, .2]); c.strokeRect(e, e, w - 2 * e, h - 2 * e);
  c.lineWidth = .02; c.setLineDash([.12, .16]); line(e, e, w - e, h - e); line(w - e, e, e, h - e);
  c.setLineDash([]); c.lineWidth = .035; for (const [x, y] of [[e, e], [w - e, e], [e, h - e], [w - e, h - e]]) { line(x - .2, y, x + .2, y); line(x, y - .2, x, y + .2); }
  const write = (y, size) => { c.font = `${size}px ${font}`; const half = c.measureText(words).width / 2 + size * .5; c.save(); c.globalCompositeOperation = 'destination-out'; c.fillRect(w / 2 - half, y - size * .8, 2 * half, size * 1.6); c.restore(); c.fillText(words, w / 2, y); };
  write(h * .16, w * .052); write(h * .66, w * .036); // above, for who stands in the room; in the middle, for who looks through the ring
  return sheet;
}

export async function wip({ wide, tall, at, facing = 0, opacity = .62, ...rest }) {
  const map = new THREE.CanvasTexture(await pencil({ wide, tall, ...rest })); Object.assign(map, { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
  return new THREE.Mesh(new THREE.PlaneGeometry(wide, tall).rotateY(facing).translate(...at), new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, toneMapped: false }));
}
