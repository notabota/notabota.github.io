/* Run on a dev-server page that shows films. At each beat's settled moment, and at four moments inside each beat's
   motion, reports every pair of visible labels whose boxes overlap and every visible straight line or polyline segment
   that crosses a visible label it does not belong to. Coordinates are in the SVG's user space. */
async () => {
  await document.fonts.ready;
  const visible = (el, svg) => {
    for (let e = el; e && e !== svg; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.2) return false;
    }
    return true;
  };
  const toUser = (el, svg) => svg.getCTM().inverse().multiply(el.getCTM());
  const box = (t, svg) => {
    const b = t.getBBox(), m = toUser(t, svg);
    const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]
      .map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  };
  const inView = (r, v) => r.x1 > v.x && r.x0 < v.x + v.width && r.y1 > v.y && r.y0 < v.y + v.height;
  const shrink = (r, k) => ({ x0: r.x0 + k, y0: r.y0 + k, x1: r.x1 - k, y1: r.y1 - k });
  const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  // Liang-Barsky clip: does segment p-q pass through rectangle r
  const crosses = (p, q, r) => {
    let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
    for (const [pp, qq] of [[-dx, p[0] - r.x0], [dx, r.x1 - p[0]], [-dy, p[1] - r.y0], [dy, r.y1 - p[1]]]) {
      if (pp === 0) { if (qq < 0) return false; continue; }
      const t = qq / pp;
      if (pp < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return true;
  };
  const segments = (el, svg) => {
    const m = toUser(el, svg), map = ([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
    if (el.tagName === 'line') return [[map([+el.getAttribute('x1'), +el.getAttribute('y1')]), map([+el.getAttribute('x2'), +el.getAttribute('y2')])]];
    const pts = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
    const out = [];
    for (let i = 0; i + 3 < pts.length; i += 2) out.push([map([pts[i], pts[i + 1]]), map([pts[i + 2], pts[i + 3]])]);
    return out;
  };
  const label = t => t.textContent.trim().slice(0, 24);
  const report = {};
  for (const fig of document.querySelectorAll('figure[data-film]')) {
    const tl = fig.timeline, beats = fig.beats, svg = fig.querySelector('svg');
    if (!tl || !beats) { report[fig.dataset.film] = { error: 'no timeline hook' }; continue; }
    tl.pause();
    const moments = [];
    beats.forEach((b, i) => {
      const end = i + 1 < beats.length ? beats[i + 1].start : tl.duration();
      moments.push(b.settled);
      for (const f of [.2, .4, .6, .8]) moments.push(b.start + (b.settled - b.start) * f);
      if (end > b.settled) moments.push((b.settled + end) / 2);
    });
    const found = new Map();
    for (const at of moments) {
      tl.seek(at, false);
      const v = svg.viewBox.baseVal;
      const texts = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && visible(t, svg))
        .map(t => ({ t, r: box(t, svg) })).filter(o => inView(o.r, v));
      for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
        if (hit(shrink(texts[i].r, 1), shrink(texts[j].r, 1))) {
          const key = `label/label: "${label(texts[i].t)}" x "${label(texts[j].t)}"`;
          if (!found.has(key)) found.set(key, +at.toFixed(1));
        }
      }
      const strokes = [...svg.querySelectorAll('line, polyline')].filter(l => visible(l, svg) && !l.closest('[data-bleed]'));
      for (const l of strokes) {
        const own = l.parentElement;
        for (const { t, r } of texts) {
          if (own.contains(t)) continue;
          if (segments(l, svg).some(([p, q]) => crosses(p, q, shrink(r, 2)))) {
            const key = `line/label: ${l.tagName}${l.id ? '#' + l.id : ''} through "${label(t)}"`;
            if (!found.has(key)) found.set(key, +at.toFixed(1));
          }
        }
      }
    }
    report[fig.dataset.film] = { pass: found.size === 0, issues: [...found].map(([k, at]) => `${k} at ${at} s`) };
  }
  return report;
}
