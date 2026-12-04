/* Run on a dev-server page that shows films. For every film built with beat(), seeks to the moment each
   beat's motion has settled and reports every visible drawn element that the camera frame cuts: partly
   inside, partly outside. Elements inside an ancestor marked data-bleed (roads, lanes, grids meant to run
   on past the edge) are exempt. A film without beat() timings is reported as such. */
async () => {
  await document.fonts.ready;
  await new Promise(r => setTimeout(r, 1500));
  const SHAPES = 'text, rect, circle, ellipse, line, path, polyline, polygon';
  const TOL = 1;   // px of tolerance for anti-aliased edges
  const visible = (node, svg) => {
    for (let n = node; n && n !== svg; n = n.parentNode) {
      if (n.hasAttribute && n.hasAttribute('data-bleed')) return false;
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    }
    return true;
  };
  const describe = n => n.tagName === 'text' ? `text "${n.textContent.trim().slice(0, 30)}"` : `${n.tagName}${n.id ? '#' + n.id : ''}${n.parentNode.id ? ' in #' + n.parentNode.id : ''}`;
  const out = {};
  for (const fig of document.querySelectorAll('figure[data-film]')) {
    const name = fig.dataset.film, svg = fig.querySelector('svg'), tl = fig.timeline;
    if (!tl) { out[name] = { error: 'not mounted' }; continue; }
    if (!fig.beats || fig.beats.length === 0) { out[name] = { error: 'no beat timings (film does not use beat())' }; continue; }
    tl.pause();
    const cuts = [];
    for (const b of fig.beats) {
      const at = Math.max(b.start, b.settled - 0.05);
      tl.seek(at, false);
      const box = svg.getBoundingClientRect();
      for (const n of svg.querySelectorAll(SHAPES)) {
        if (!visible(n, svg)) continue;
        const r = n.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        const inside = r.left >= box.left - TOL && r.right <= box.right + TOL && r.top >= box.top - TOL && r.bottom <= box.bottom + TOL;
        const outside = r.right <= box.left || r.left >= box.right || r.bottom <= box.top || r.top >= box.bottom;
        if (!inside && !outside) cuts.push({ at: +at.toFixed(1), beat: (b.text || '(closing)').slice(0, 40), element: describe(n) });
      }
    }
    tl.seek(0, true);
    out[name] = { pass: cuts.length === 0, beats: fig.beats.length, cuts: cuts.slice(0, 12), totalCuts: cuts.length };
  }
  return out;
}
