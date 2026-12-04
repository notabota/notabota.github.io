/* Drawing parts shared by the films: labels and chips in the films' monospace type, polylines a packet can
   travel along, and numbered stage panels that a film wires into a pipeline. */
import { C, FS, el } from './runtime.js';

export const CH = FS * 0.6;                                  // advance of one IBM Plex Mono character at FS

export const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
export const label = (p, x, y, text, fill, anchor = 'start', size = FS, extra = {}) => el(p, 'text', Object.assign({ x, y, 'font-size': size, fill, 'text-anchor': anchor }, extra), text);
export const corners = (p, x0, y0, x1, y1, color, L = 22) => el(p, 'path', { d: `M${x0},${y0 + L} V${y0} H${x0 + L} M${x1 - L},${y0} H${x1} V${y0 + L} M${x1},${y1 - L} V${y1} H${x1 - L} M${x0 + L},${y1} H${x0} V${y1 - L}`, fill: 'none', stroke: color, 'stroke-width': 2.5 });

export const chip = (p, x, y, text, color, filled = false) => {
  const w = text.length * CH + 24, g = el(p, 'g', {});
  el(g, 'rect', { x, y: y - 30, width: w, height: 44, rx: 3, fill: filled ? color : '#fff', stroke: color, 'stroke-width': 2 });
  label(g, x + w / 2, y + 2, text, filled ? '#fff' : color, 'middle');
  return { g, w };
};
export const chipRow = (p, x, y, words, color, gap = 16) => {
  let cx = x;
  return words.map(w => { const c = chip(p, cx, y, w, color); cx += c.w + gap; return c; });
};
export const rowWidth = (words, gap = 16) => words.reduce((a, w) => a + w.length * CH + 24, 0) + gap * (words.length - 1);

/* a polyline that a packet can travel along: at(u) gives the point a fraction u of the way */
export const polyline = pts => {
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  const len = seg.reduce((a, b) => a + b, 0);
  return { pts, len, at: u => {
    let d = u * len;
    for (let i = 0; i < seg.length; i++) {
      if (d <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(d / seg[i], 1) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; }
      d -= seg[i];
    }
  } };
};

/* A stage panel is PANEL.w by PANEL.h with a header of PANEL.head; its drawing area starts at (bx, by) and is
   BODY.w by BODY.h. A close shot of a panel needs nothing smaller than FS. */
export const PANEL = { w: 560, h: 520, head: 116, pad: 40 };
export const BODY = { w: PANEL.w - 2 * PANEL.pad, h: PANEL.h - PANEL.head - PANEL.pad };
export const BALLOON = { r: 92, fs: 168 };                   // the stage numeral shown in an overview

/* Gives a stage with left edge x and centre y its panel top and drawing origin (bx, by). */
export const placePanel = s => Object.assign(s, { top: s.y - PANEL.h / 2, bx: s.x + PANEL.pad, by: s.y - PANEL.h / 2 + PANEL.head });

/* Builds one panel per stage. A stage gives its number n, name, spec and colour c, and is placed with placePanel; each
   panel returns its group g, a body group for drawings, a txt group for labels (drawn above the body) and the
   balloon numeral. Text and body are hidden in an overview, where they would render below the label floor. */
export function stagePanels(group, prefix, stages) {
  return stages.map((s, k) => {
    if (s.bx === undefined) throw new Error(`${prefix} stage ${s.n} was not placed with placePanel`);
    if (s.spec.length * CH > BODY.w - 3 * CH || s.name.length * CH > BODY.w - 3 * CH) throw new Error(`${prefix} panel ${s.n} header is wider than the panel`);
    const g = group(`${prefix}-panel-${k + 1}`);
    el(g, 'rect', { x: s.x, y: s.top, width: PANEL.w, height: PANEL.h, rx: 4, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
    el(g, 'rect', { x: s.x + 7, y: s.top + 7, width: PANEL.w - 14, height: PANEL.h - 14, rx: 2, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
    for (let gx = s.x + 40; gx < s.x + PANEL.w - 7; gx += 40) for (let gy = s.top + PANEL.head + 20; gy < s.top + PANEL.h - 7; gy += 40) el(g, 'circle', { cx: gx, cy: gy, r: 1.4, fill: C.rule });
    line(g, s.x + 7, s.top + PANEL.head - 8, s.x + PANEL.w - 7, s.top + PANEL.head - 8, C.ink, 1);
    const body = el(g, 'g', {}), txt = el(g, 'g', {});
    label(txt, s.x + PANEL.pad, s.top + 52, s.n, s.c, 'start', FS, { 'font-weight': 600 });
    label(txt, s.x + PANEL.pad + 3 * CH, s.top + 52, s.name, C.ink, 'start', FS, { 'font-weight': 600 });
    label(txt, s.x + PANEL.pad + 3 * CH, s.top + 92, s.spec, C.grey);
    const balloon = el(g, 'g', {});
    el(balloon, 'circle', { cx: s.x + PANEL.w / 2, cy: s.y + PANEL.head / 2, r: BALLOON.r, fill: '#fff', stroke: s.c, 'stroke-width': 6 });
    label(balloon, s.x + PANEL.w / 2, s.y + PANEL.head / 2 + BALLOON.fs * 0.35, s.n, s.c, 'middle', BALLOON.fs, { 'font-weight': 600 });
    return { g, txt, body, balloon, s };
  });
}
