/* Run on a dev-server page that shows films. For every film, sets each of its own captions in a copy of its
   caption box at the box's current width and reports how many lines it takes against the lines the box holds. */
async () => {
  await document.fonts.ready;
  await new Promise(r => setTimeout(r, 500));
  const out = [];
  for (const figure of document.querySelectorAll('figure[data-film]')) {
    const box = figure.querySelector('figcaption');
    const captions = figure.beats.map(b => b.text).filter(Boolean);
    const lh = parseFloat(getComputedStyle(box).lineHeight);
    const reserved = Math.round((box.clientHeight - 14) / lh);
    const probe = box.cloneNode();
    probe.style.cssText = `position:absolute;visibility:hidden;height:auto;width:${box.clientWidth}px`;
    box.parentNode.append(probe);
    let maxLines = 0;
    const over = [];
    for (const c of captions) {
      probe.textContent = c;
      const n = Math.round((probe.clientHeight - 14) / lh);
      maxLines = Math.max(maxLines, n);
      if (n > reserved) over.push(c);
    }
    probe.remove();
    out.push({ film: figure.dataset.film, width: box.clientWidth, reserved, maxLines, over });
  }
  return out;
}
