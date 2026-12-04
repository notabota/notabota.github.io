/* For every film with panel groups (g[id*="-panel-"]): at each beat's settled moment, every visible element in a
   panel's body lies inside the panel's inner border and below its header rule, every visible label lies inside the
   inner border, and no two visible labels of one panel overlap. Returns the violations per film. */
async () => {
  const visible = (e, stop) => {
    let o = 1;
    for (let n = e; n && n !== stop; n = n.parentElement) o *= +getComputedStyle(n).opacity;
    return o > 0.05;
  };
  const inside = (r, box, tol = 1) => r.left >= box.left - tol && r.right <= box.right + tol && r.top >= box.top - tol && r.bottom <= box.bottom + tol;
  // a text box spans the font's full ascent and descent; glyphs occupy about its middle 70%
  const glyphs = r => ({ left: r.left, right: r.right, top: r.top + r.height * .15, bottom: r.bottom - r.height * .15 });
  const overlap = (a, b) => { a = glyphs(a); b = glyphs(b); return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; };
  const out = {};
  for (const fig of document.querySelectorAll('figure[data-film]')) {
    const tl = fig.timeline, beats = fig.beats;
    const panels = [...fig.querySelectorAll('g[id*="-panel-"]')];
    if (!tl || !panels.length) continue;
    const problems = [];
    for (const beat of beats) {
      const t = beat.settled - 0.05;
      tl.pause(); tl.seek(0, true); tl.seek(t, false);
      for (const g of panels) {
        if (!visible(g, fig)) continue;
        const rects = [...g.children].filter(c => c.tagName === 'rect');
        const inner = rects[1].getBoundingClientRect();
        const ruleEl = [...g.children].find(c => c.tagName === 'line');
        const ruleY = ruleEl.getBoundingClientRect().top;
        const [body, txt] = [...g.children].filter(c => c.tagName === 'g');
        // the first group appended after the rule is body, then txt (see the panel builder)
        for (const e of body.querySelectorAll('rect,circle,path,line,polyline,polygon,text')) {
          if (!visible(e, g)) continue;
          const r = e.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          if (!inside(r, inner) || r.top < ruleY - 1) problems.push({ t: +t.toFixed(1), panel: g.id, part: 'body', el: e.tagName, text: e.textContent.slice(0, 20) });
        }
        const labels = [...txt.querySelectorAll('text')].filter(e => visible(e, g) && e.textContent.trim());
        for (const e of labels) if (!inside(e.getBoundingClientRect(), inner)) problems.push({ t: +t.toFixed(1), panel: g.id, part: 'label outside', text: e.textContent.slice(0, 24) });
        for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
          if (overlap(labels[i].getBoundingClientRect(), labels[j].getBoundingClientRect())) problems.push({ t: +t.toFixed(1), panel: g.id, part: 'labels overlap', text: `${labels[i].textContent.slice(0, 16)} | ${labels[j].textContent.slice(0, 16)}` });
        }
      }
    }
    const seen = new Set();
    out[fig.dataset.film] = { pass: problems.length === 0, problems: problems.filter(p => { const k = JSON.stringify({ ...p, t: 0 }); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 30) };
  }
  return out;
}
