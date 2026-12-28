// A formula inside a sentence that is wider than its column scrolls by itself, as the big ones do. The others keep their place on the line.
addEventListener('load', () => window.MathJax?.startup?.promise.then(() => {
  const formulas = [...document.querySelectorAll('mjx-container:not([display])')];
  let width;
  const fit = () => {
    if (width === innerWidth) return;
    width = innerWidth;
    formulas.forEach(m => m.classList.remove('lunga'));
    const long = formulas.map(m => {
      let p = m.parentElement;
      while (getComputedStyle(p).display === 'inline') p = p.parentElement;
      const s = getComputedStyle(p);
      return m.offsetWidth > p.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    });
    formulas.forEach((m, i) => m.classList.toggle('lunga', long[i]));
  };
  fit();
  addEventListener('resize', fit);
}));
