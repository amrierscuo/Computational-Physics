// Shared by the pages on squared paper: language, ink, formulas, squares.
(function () {
  const data = JSON.parse(document.getElementById('cp-i18n-data').textContent), key = 'cp-language-v1';
  let lang = 'en';
  try { lang = localStorage.getItem(key) === 'it' ? 'it' : 'en'; } catch (error) {}
  document.documentElement.lang = window.CP_LANGUAGE = lang;
  document.title = data.title[lang];
  const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode, text = lang === 'en' && data.texts[node.nodeValue.trim()];
    if (text) node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), () => text);
    // a full stop never starts a line by itself after a formula
    if (node.nodeValue.includes('\\)')) node.nodeValue = node.nodeValue.replace(/\\\)(?=[.,;:!?)])/g, '\\)\u2060').replace(/\((?=\\\()/g, '(\u2060');
  }
  if (lang === 'en') for (const name of ['placeholder', 'aria-label', 'alt']) for (const node of document.querySelectorAll(`main [${name}]`)) {
    const text = data.texts[node.getAttribute(name)];
    if (text) node.setAttribute(name, text);
  }
  for (const button of document.querySelectorAll('[data-language]')) {
    button.setAttribute('aria-pressed', button.dataset.language === lang);
    button.addEventListener('click', () => {
      try { localStorage.setItem(key, button.dataset.language); } catch (error) {}
      location.reload();
    });
  }
})();

// The search box filters the index: titles, and the words written under each title.
(function () {
  const box = document.querySelector('.find input');
  if (!box) return;
  const plain = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const groups = [...document.querySelectorAll('.index details')].map(group => [group, [...group.querySelectorAll('li')].map(row => {
    const page = document.getElementById(row.querySelector('a').hash.slice(1));
    return [row, plain(row.textContent + ' ' + (page ? page.textContent : ''))];
  })]);
  box.addEventListener('input', () => {
    const words = plain(box.value).split(/\s+/).filter(Boolean);
    let found = 0;
    for (const [group, rows] of groups) {
      let here = 0;
      for (const [row, text] of rows) here += !(row.hidden = !words.every(word => text.includes(word)));
      group.hidden = !here;
      group.open = words.length > 0 && here > 0;
      found += here;
    }
    document.getElementById('none').hidden = found > 0;
  });
})();

// A link to something folded opens it.
function unfold() {
  const fold = location.hash && document.getElementById(location.hash.slice(1))?.closest('details');
  if (fold) { fold.open = true; fold.scrollIntoView(); }
}
addEventListener('hashchange', unfold);
unfold();

// One small tile of uneven ink fills every letter, as on the home page.
(function () {
  const S = 256, tile = document.createElement('canvas');
  tile.width = tile.height = S;
  const c = tile.getContext('2d'), dots = c.createImageData(S, S);
  let seed = 11;
  const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  const layer = n => { // smooth random spots, S/n dots wide, that repeat without a seam
    const v = Float32Array.from({ length: n * n }, random), out = new Float32Array(S * S), e = t => t * t * (3 - 2 * t);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const X = x * n / S, Y = y * n / S, i = X | 0, j = Y | 0, a = e(X - i), b = e(Y - j), p = (i, j) => v[(j % n) * n + i % n];
      out[y * S + x] = (p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b;
    }
    return out;
  };
  const flow = layer(9), fibre = layer(64), grain = layer(128);
  for (let i = 0; i < S * S; i++) dots.data[i * 4 + 3] = 255 * Math.min(1, Math.max(0.5, 0.42 + 0.3 * flow[i] + 0.5 * fibre[i] + 0.36 * grain[i]));
  c.putImageData(dots, 0, 0);
  document.documentElement.style.setProperty('--ink-tile', `url(${tile.toDataURL()})`);
})();

// Formulas come in every height. Pad them to whole squares, so the text always stays on the printed lines.
function squares() {
  const words = [...document.querySelectorAll('main p')], blocks = [...document.querySelectorAll('.f, .r')], sheets = [...document.querySelectorAll('.sheet, .film')];
  for (const p of words) p.style.marginBottom = '';
  for (const b of blocks) b.style.paddingTop = b.style.height = '';
  const height = b => b.getBoundingClientRect().height, tall = words.map(height), sizes = blocks.map(height);
  const photos = sheets.map(height);
  const room = words.map(p => parseFloat(getComputedStyle(p).paddingTop));
  words.forEach((p, i) => { p.style.marginBottom = Math.max(1, Math.ceil((tall[i] - 2 * room[i] - 3) / 35)) * 35 - tall[i] + room[i] + 'px'; });
  sheets.forEach((s, i) => { // Outside a section, the space under a photograph overlaps with the space above what follows.
    const next = s.nextElementSibling, overlap = next && getComputedStyle(s.parentElement).display !== 'flex' ? Math.max(0, parseFloat(getComputedStyle(next).marginTop)) : 0;
    s.style.marginBottom = Math.ceil((photos[i] + (overlap ? 21 : 28)) / 35) * 35 - 21 - photos[i] + overlap + 'px';
  });
  blocks.forEach((b, i) => {
    const frame = b.className === 'r' ? 16 : 0, room = Math.ceil((sizes[i] + frame - 0.1) / 35) * 35 - frame;
    b.style.paddingTop = (room - sizes[i]) / 2 + 'px';
    b.style.height = room + 'px';
    b.tabIndex = b.scrollWidth > b.clientWidth ? 0 : -1; // a formula wider than the screen scrolls, also with the arrow keys
  });
}
addEventListener('DOMContentLoaded', () => document.getElementById('MathJax-script') || squares()); // a page without formulas
window.MathJax = {
  tex: { macros: { AA: '{\\text{\u00c5}}', ket: ['{\\left|#1\\right\\rangle}', 1], bra: ['{\\left\\langle#1\\right|}', 1], mean: ['{\\left\\langle#1\\right\\rangle}', 1] } },
  startup: { pageReady: () => MathJax.startup.defaultPageReady().then(squares) }
};
let next;
const again = () => { cancelAnimationFrame(next); next = requestAnimationFrame(squares); };
document.fonts.addEventListener('loadingdone', again);
addEventListener('resize', again);
document.addEventListener('toggle', again, true); // the hidden part of a page has no height until it opens
