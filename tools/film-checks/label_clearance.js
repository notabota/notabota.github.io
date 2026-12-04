/* Run on a dev-server page that shows films. At each beat's settled moment, reports every visible label whose box
   is touched by the outline of a visible stroked shape: a line, polyline, circle, ellipse,
   rect or path, sampled along its length. A label must sit clear of every stroke, including the ring or box it labels.
   Coordinates are in the SVG's user space. */
async () => {
  await document.fonts.ready;
  const CLEAR = 0;   // the text box already holds the ascent and descent, which is the clearance a label keeps
  const STEP = 2;    // user units between outline samples
  const visible = (el, svg) => {
    for (let e = el; e && e !== svg; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.2) return false;
    }
    return true;
  };
  const toUser = (el, svg) => svg.getCTM().inverse().multiply(el.getCTM());
  const out = {};
  for (const fig of document.querySelectorAll('figure[data-film]')) {
    const name = fig.dataset.film, tl = fig.timeline, svg = fig.querySelector('svg');
    const issues = new Set();
    for (const [i, beat] of fig.beats.entries()) {
      tl.seek(0, true); tl.seek(beat.settled, false);
      const vb = svg.viewBox.baseVal;
      const labels = [...svg.querySelectorAll('text')].filter(t => visible(t, svg) && t.textContent.trim()).map(t => {
        const b = t.getBBox(), m = toUser(t, svg);
        const pts = [[b.x, b.y], [b.x + b.width, b.y + b.height]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
        return { text: t.textContent.trim().slice(0, 24), x0: Math.min(pts[0][0], pts[1][0]) - CLEAR, x1: Math.max(pts[0][0], pts[1][0]) + CLEAR,
          y0: Math.min(pts[0][1], pts[1][1]) - CLEAR, y1: Math.max(pts[0][1], pts[1][1]) + CLEAR };
      }).filter(r => r.x1 > vb.x && r.x0 < vb.x + vb.width && r.y1 > vb.y && r.y0 < vb.y + vb.height);
      if (!labels.length) continue;
      for (const s of svg.querySelectorAll('line, polyline, polygon, circle, ellipse, rect, path')) {
        const cs = getComputedStyle(s);
        if (cs.stroke === 'none' || parseFloat(cs.strokeWidth) === 0 || +cs.strokeOpacity < 0.2 || !visible(s, svg)) continue;
        const m = toUser(s, svg), len = s.getTotalLength();
        if (!len) continue;
        const half = parseFloat(cs.strokeWidth) / 2;
        for (let d = 0; d <= len; d += STEP) {
          const p = s.getPointAtLength(d), x = m.a * p.x + m.c * p.y + m.e, y = m.b * p.x + m.d * p.y + m.f;
          const hitLabel = labels.find(r => x + half > r.x0 && x - half < r.x1 && y + half > r.y0 && y - half < r.y1);
          if (hitLabel) { issues.add(`beat ${i + 1}: "${hitLabel.text}" touched by ${s.tagName}${s.id ? '#' + s.id : ''}`); break; }
        }
      }
    }
    out[name] = { pass: issues.size === 0, issues: [...issues].slice(0, 30), total: issues.size };
  }
  return out;
}
