/* Run on a dev-server page that shows films. For every beat, the frame reached by a step jump made from any other step or from
   the end of the film (as the step bar and the loop do) must match the frame reached by playing forward from the start in small steps.
   A difference means some state is drawn only by a callback that a jump skips. Run it on a freshly loaded page. Reports the first differing elements. */
async () => {
  const STEP = 1 / 30;
  const NAMES = ['d', 'x', 'y', 'cx', 'cy', 'r', 'width', 'height', 'x1', 'x2', 'y1', 'y2', 'points', 'display', 'fill', 'stroke', 'stroke-dashoffset', 'opacity', 'viewBox'];
  const round = v => v == null ? '' : v.replace(/-?\d+\.\d+/g, n => (+n).toFixed(1));
  const matrix = el => {
    const t = el.transform && el.transform.baseVal.consolidate();
    if (!t) return '1.00,0.00,0.00,1.00,0.00,0.00';
    const m = t.matrix;
    return [m.a, m.b, m.c, m.d, m.e, m.f].map(v => v.toFixed(2)).join(',');
  };
  const nodes = svg => [svg, ...svg.querySelectorAll('*')];
  const snapshot = svg => nodes(svg).map(el => {
    const cs = getComputedStyle(el);
    const f = Object.fromEntries(NAMES.map(a => [a, round(el.getAttribute(a))]));
    if (f['stroke-dashoffset'] === '') f['stroke-dashoffset'] = '0';
    f.matrix = matrix(el); f.color = cs.color; f.cssOpacity = (+cs.opacity).toFixed(2); f.cssDisplay = cs.display;
    if (el.tagName === 'text' || el.tagName === 'tspan') f.text = el.textContent;
    return f;
  });
  const out = {};
  const figs = [...document.querySelectorAll('figure[data-film]')];
  figs.forEach(fig => fig.timeline.pause());
  // the forward sweep comes first, on a freshly loaded page, so no earlier jump has left state behind
  const played = new Map(figs.map(fig => {
    const tl = fig.timeline, svg = fig.querySelector('svg'), shots = [];
    tl.seek(0, false);
    let time = 0;
    for (const beat of fig.beats) {
      for (; time < beat.settled; time += STEP) tl.seek(time, false);
      tl.seek(beat.settled, false);
      shots.push(snapshot(svg));
    }
    return [fig, shots];
  }));
  for (const fig of figs) {
    const name = fig.dataset.film, tl = fig.timeline, svg = fig.querySelector('svg');
    const issues = [];
    const origins = [...fig.beats.map(b => b.settled), tl.duration() - 0.01];
    for (const [i, beat] of fig.beats.entries()) {
      for (const origin of origins) {
        tl.seek(origin, false);
        tl.seek(0, true); tl.seek(beat.settled, false);
        const jumped = snapshot(svg), ref = played.get(fig)[i], els = nodes(svg);
        for (let k = 0; k < ref.length && issues.length < 40; k++) {
          const key = Object.keys(ref[k]).find(f => ref[k][f] !== jumped[k][f]);
          if (!key) continue;
          const el = els[k];
          issues.push(`beat ${i + 1} from ${origin.toFixed(1)} s: <${el.tagName}${el.id ? '#' + el.id : ''}${el.tagName === 'text' ? ' "' + el.textContent.slice(0, 20) + '"' : ''}> ${key}: played ${String(ref[k][key]).slice(0, 40)} jumped ${String(jumped[k][key]).slice(0, 40)}`);
        }
      }
    }
    out[name] = { pass: issues.length === 0, issues };
  }
  return out;
}
