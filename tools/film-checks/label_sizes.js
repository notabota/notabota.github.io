/* Run on http://127.0.0.1:4322/projects/ (dev server). For every film, steps through one loop and
   reports the smallest on-screen size of any visible label, where it occurs, and any film that
   failed to mount. A label counts when it and its ancestors are not transparent and it lies inside
   the film's visible area. */
async () => {
  await document.fonts.ready;
  await new Promise(r => setTimeout(r, 1500));
  const visible = (node, svg) => {
    for (let n = node; n && n !== svg; n = n.parentNode) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    }
    const a = node.getBoundingClientRect(), b = svg.getBoundingClientRect();
    return a.width > 0 && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
  };
  const out = {};
  for (const fig of document.querySelectorAll('figure[data-film]')) {
    const name = fig.dataset.film, svg = fig.querySelector('svg'), tl = fig.timeline;
    if (!tl) { out[name] = { error: 'not mounted' }; continue; }
    tl.pause();
    let worst = { px: Infinity }, widest = 0;
    for (let t = 0; t <= tl.duration(); t += 0.1) {
      tl.seek(t, false);   // callbacks draw state such as readouts, so they must run
      widest = Math.max(widest, svg.viewBox.baseVal.width);
      for (const text of svg.querySelectorAll('text')) {
        if (!text.textContent.trim() || !visible(text, svg)) continue;
        const px = parseFloat(text.getAttribute('font-size') || getComputedStyle(text).fontSize) * text.getScreenCTM().a;
        if (px < worst.px) worst = { px, t: +t.toFixed(1), text: text.textContent.trim().slice(0, 40) };
      }
    }
    tl.seek(0, true);
    /* 400 px is the narrowest film the side-by-side layout shows; the floor there is 13 px */
    const atNarrowest = worst.px * 400 / svg.clientWidth;
    out[name] = { pass: atNarrowest >= 13, smallestLabelAtNarrowestPx: +atNarrowest.toFixed(1), at: worst.t, label: worst.text, filmPx: svg.clientWidth, widestFrame: Math.round(widest) };
  }
  return out;
}
