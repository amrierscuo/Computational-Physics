// Charts drawn with a pen: a canvas as sharp as the screen, thin axes, curves.
const Ink = (() => {
  const ink = '#18235f', red = '#8c1d16', green = '#2c7258';

  function sheet(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    const c = canvas.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, w, h);
    c.font = '15px "Times New Roman", Times, serif';
    c.fillStyle = c.strokeStyle = ink;
    c.lineWidth = 1;
    c.lineJoin = 'round';
    return { c, w, h };
  }

  function ticks(from, to, wanted) { // round numbers between two values
    const rough = (to - from) / wanted, power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 5, 10].map((k) => k * power).find((s) => s >= rough * 0.999), list = [];
    for (let k = Math.ceil(from / step - 1e-9); k * step <= to + step * 1e-9; k += 1) list.push(Number((k * step).toPrecision(12)));
    return list;
  }

  // x and y are [from, to]; returns the pen and the two functions from values to pixels
  function axes(canvas, { x, y, xName = '', yName = '', xTicks, yTicks, xText = String, yText = String, left = 56 }) {
    const { c, w, h } = sheet(canvas), box = { l: left, r: w - 21, t: 42, b: h - 49 };
    const X = (v) => box.l + (v - x[0]) / (x[1] - x[0]) * (box.r - box.l), Y = (v) => box.b - (v - y[0]) / (y[1] - y[0]) * (box.b - box.t);
    c.beginPath();
    c.moveTo(box.l, box.t - 7); c.lineTo(box.l, box.b); c.lineTo(box.r, box.b);
    c.textAlign = 'center';
    for (const v of xTicks || ticks(...x, Math.max(2, (box.r - box.l) / 95))) {
      c.moveTo(X(v), box.b); c.lineTo(X(v), box.b + 5);
      c.fillText(xText(v), X(v), box.b + 20);
    }
    c.textAlign = 'right';
    for (const v of yTicks || ticks(...y, Math.max(2, (box.b - box.t) / 50))) {
      c.moveTo(box.l, Y(v)); c.lineTo(box.l - 5, Y(v));
      c.fillText(yText(v), box.l - 9, Y(v) + 5);
    }
    c.stroke();
    c.fillText(xName, box.r, box.b + 40);
    c.textAlign = 'left';
    c.fillText(yName, 14, 23);
    return { c, X, Y, box };
  }

  function curve(c, points, color = ink, width = 1.4, dash = []) {
    c.save();
    c.beginPath();
    let on = false;
    for (const [x, y] of points) { if (on) c.lineTo(x, y); else c.moveTo(x, y); on = true; }
    c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash);
    c.stroke();
    c.restore();
  }

  function legend(c, right, y, names) { // [text, color, dash], written from the right
    c.save();
    c.textAlign = 'right';
    for (const [text, color, dash = []] of [...names].reverse()) {
      c.fillStyle = color;
      c.fillText(text, right, y);
      right -= c.measureText(text).width + 7;
      curve(c, [[right - 24, y - 5], [right, y - 5]], color, 2, dash);
      right -= 42;
    }
    c.restore();
  }

  return { ink, red, green, sheet, ticks, axes, curve, legend };
})();
