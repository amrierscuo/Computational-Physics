// Shared by the exam papers: language, ink, formulas, squares.
(function () {
  const data = JSON.parse(document.getElementById('cp-i18n-data').textContent), key = 'cp-language-v1';
  let lang = 'en';
  try { lang = localStorage.getItem(key) === 'it' ? 'it' : 'en'; } catch (error) {}
  document.documentElement.lang = window.CP_LANGUAGE = lang;
  document.title = data.title[lang];
  if (lang === 'en') {
    const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode, text = data.texts[node.nodeValue.trim()];
      if (text) node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), () => text);
    }
  }
  for (const button of document.querySelectorAll('[data-language]')) {
    button.setAttribute('aria-pressed', button.dataset.language === lang);
    button.addEventListener('click', () => {
      try { localStorage.setItem(key, button.dataset.language); } catch (error) {}
      location.reload();
    });
  }
})();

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
  const words = [...document.querySelectorAll('main p')], blocks = [...document.querySelectorAll('.f, .r')];
  for (const p of words) p.style.marginBottom = '';
  for (const b of blocks) b.style.paddingBlock = '';
  const height = b => b.getBoundingClientRect().height, tall = words.map(height), sizes = blocks.map(height);
  const room = words.map(p => parseFloat(getComputedStyle(p).paddingTop));
  words.forEach((p, i) => { p.style.marginBottom = Math.max(1, Math.ceil((tall[i] - 2 * room[i] - 3) / 35)) * 35 - tall[i] + room[i] + 'px'; });
  blocks.forEach((b, i) => {
    const frame = b.className === 'r' ? 16 : 0;
    b.style.paddingBlock = (Math.ceil((sizes[i] + frame) / 35) * 35 - frame - sizes[i]) / 2 + 'px';
    b.tabIndex = b.scrollWidth > b.clientWidth ? 0 : -1; // a formula wider than the screen scrolls, also with the arrow keys
  });
}
window.MathJax = {
  tex: { macros: { ket: ['{\\left|#1\\right\\rangle}', 1], bra: ['{\\left\\langle#1\\right|}', 1], mean: ['{\\left\\langle#1\\right\\rangle}', 1] } },
  startup: { pageReady: () => MathJax.startup.defaultPageReady().then(squares) }
};
document.fonts.addEventListener('loadingdone', squares);
addEventListener('resize', () => requestAnimationFrame(squares));
document.addEventListener('toggle', squares, true); // the hidden part of a page has no height until it opens
