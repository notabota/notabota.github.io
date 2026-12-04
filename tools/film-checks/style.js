/* Run on a dev-server page that shows films. Reports, per film, every element that breaks the film design system
   (.claude/rules/film-design.md): a colour outside the palette, a gradient, an SVG filter, or an element named as a
   shadow, plate, bezel or knurl. */
async () => {
  await document.fonts.ready;
  const { C } = await import('/src/scripts/films/runtime.js');
  const norm = v => v.trim().toLowerCase();
  const allowed = new Set([...Object.values(C).map(norm), '#fff', '#ffffff', 'white', 'none', 'transparent', 'currentcolor']);
  const named = /shadow|plate|bezel|knurl|bevel|gloss/i;
  const report = {};
  for (const fig of document.querySelectorAll('figure[data-film]')) {
    const svg = fig.querySelector('svg');
    const issues = new Map();
    const add = (k) => issues.set(k, (issues.get(k) || 0) + 1);
    if (svg.querySelector('linearGradient, radialGradient')) add('gradient defined');
    for (const e of svg.querySelectorAll('*')) {
      for (const attr of ['fill', 'stroke', 'stop-color']) {
        const v = e.getAttribute(attr);
        if (!v || v.startsWith('url(')) continue;
        if (!allowed.has(norm(v))) add(`${attr} ${v}`);
      }
      const fill = e.getAttribute('fill') || '';
      if (/url\(#[^)]*grad/i.test(fill)) add('gradient fill');
      if (e.getAttribute('filter') || e.style.filter) add('filter');
      const name = `${e.id} ${e.getAttribute('class') || ''}`;
      if (named.test(name)) add(`named ${name.trim().match(named)[0].toLowerCase()}`);
    }
    // a shadow is a copy of a shape at the same size, offset a few units diagonally
    const shapes = [...svg.querySelectorAll('rect, circle, ellipse')].map(e => {
      const b = e.getBBox(), m = svg.getCTM().inverse().multiply(e.getCTM());
      return { x: m.a * b.x + m.e, y: m.d * b.y + m.f, w: b.width * m.a, h: b.height * m.d };
    }).filter(s => s.w > 8 && s.h > 8);
    for (let i = 0; i < shapes.length; i++) for (let j = 0; j < shapes.length; j++) {
      if (i === j) continue;
      const a = shapes[i], b = shapes[j], dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5 && dx >= 2 && dx <= 16 && dy >= 2 && dy <= 16 && dx < a.w / 2 && dy < a.h / 2) add('offset shadow copy');
    }
    report[fig.dataset.film] = { pass: issues.size === 0, issues: [...issues].map(([k, n]) => `${k} x${n}`) };
  }
  return report;
}
