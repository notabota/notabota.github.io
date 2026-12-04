import * as Film from './runtime.js';
import { CH, PANEL as P, BODY, line, label, polyline, placePanel, stagePanels } from './kit.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- the stated system ---------- */
const DEVICES = 8;
const WINDOW = 5;                                    // seconds within which a fire is detected
const ACCURACY = 98;                                 // per cent, in controlled trials

/* ---------- layout: every position comes from these constants ---------- */
/* Top: the surveyed area with its devices on two staggered rows; the band between the rows is left free for fires.
   Under it: the trial results. Far below: the path of one detection as four stage panels in a row. A wire carries
   the report from the detecting device down into the first panel. */
const AREA = { x: 0, y: 0, w: 720, h: 400 };
const ROW = [AREA.y + 100, AREA.y + 300];
const PER_ROW = DEVICES / ROW.length, PITCH = 150, COL0 = AREA.x + 90;   // the lower row is offset by half a pitch
const DEV_AT = ROW.flatMap((y, r) => Array.from({ length: PER_ROW }, (_, k) => [COL0 + r * PITCH / 2 + k * PITCH, y]));
const DEVICE = { half: 13, inset: 5, mast: 22, arcs: [9, 16] };          // body half-size, inner outline inset, mast height, arc radii
const BAND = (ROW[0] + DEVICE.half + ROW[1] - DEVICE.half - DEVICE.mast - DEVICE.arcs[1]) / 2;   // centre of the free band
const RING = 40;                                     // largest fire ring
const GRID = 40;                                     // pitch of the area's dot grid
/* each fire sits off the band's centre, so one device is plainly the nearest */
const FIRE_AT = [[DEV_AT[DEVICES - 1][0] - 20, BAND + 30], [DEV_AT[0][0] + 25, BAND - 30]];
const INFO_Y = AREA.y + AREA.h + 44;                 // baseline of the labels under the area
const BOLD = { 'font-weight': 600 };
const number = k => String(k + 1).padStart(2, '0');
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const nearestFirst = at => DEV_AT.map((_, k) => k).sort((a, b) => distance(at, DEV_AT[a]) - distance(at, DEV_AT[b]));
const COMPARED = 3;                                  // devices whose distance to a fire is drawn
const REPORTER = nearestFirst(FIRE_AT[0])[0];        // the device whose report the panels follow

const WAFFLE = { n: 10, cell: 26, gap: 4 };
WAFFLE.side = WAFFLE.n * WAFFLE.cell + (WAFFLE.n - 1) * WAFFLE.gap;
const RES = { x: -160, y: 680, head: 62, col: WAFFLE.side + 64, colW: 480 };
RES.w = RES.col + RES.colW;
const AXIS = { y: RES.y + 202, bar: 28, seconds: WINDOW + 1, minor: 8, major: 16, arrow: 20 };   // the axis runs past the window

const GAP_X = 200, LEAD = 140, Y1 = 1420;
const GX = DEV_AT[REPORTER][0] + LEAD;
const BIG = 128;                                     // overview type
const TITLE = { top: Y1 - P.h / 2 - 110, bot: Y1 + P.h / 2 + 200 };
const BW = BODY.w;

const STAGES = [
  { n: '01', name: 'fire-detection device', spec: 'IoT, C++' },
  { n: '02', name: 'report', spec: 'device to backend' },
  { n: '03', name: 'backend', spec: 'Django' },
  { n: '04', name: 'automated alert', spec: 'sent by the backend' },
].map((s, k) => placePanel(Object.assign(s, { x: GX + k * (P.w + GAP_X), y: Y1, c: C.cobalt })));
const RIGHT = STAGES[STAGES.length - 1].x + P.w;

const FRAMES = {
  map: frame(AREA.x, AREA.y, AREA.x + AREA.w, INFO_Y + 10),
  results: frame(RES.x, RES.y - RES.head, RES.x + RES.w, RES.y + WAFFLE.side),
  over: frame(GX, TITLE.top - BIG, RIGHT, TITLE.bot + 20, 40, BIG),
};
STAGES.forEach((s, k) => { FRAMES[k] = frame(s.x - 16, s.top - 16, s.x + P.w + 16, s.top + P.h + 16, 16); });
const box = f => { const [x, y, w, h] = f.split(' ').map(Number); return { x, y, w, h }; };
if ((box(FRAMES[0]).w - P.w) / 2 >= GAP_X) throw new Error('Wildfire close shot reaches the neighbouring panel');
/* the overview holds only overview type, so the area and the results must lie outside it */
if (box(FRAMES.over).y <= INFO_Y + 10) throw new Error(`Wildfire overview ${FRAMES.over} reaches the area above it`);
if (box(FRAMES.over).x <= RES.x + RES.w) throw new Error(`Wildfire overview ${FRAMES.over} reaches the trial results`);
if (box(FRAMES.results).y <= INFO_Y + 10) throw new Error(`Wildfire results shot ${FRAMES.results} reaches the area above it`);
if (box(FRAMES.map).y + box(FRAMES.map).h >= RES.y - RES.head) throw new Error(`Wildfire area shot ${FRAMES.map} reaches the trial results`);

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const show = (node, on) => node.setAttribute('opacity', on ? 1 : 0);
const doubleBox = (p, x, y, w, h, stroke) => {
  const outer = el(p, 'rect', { x, y, width: w, height: h, rx: 3, fill: '#fff', stroke, 'stroke-width': 2 });
  el(p, 'rect', { x: x + 7, y: y + 7, width: w - 14, height: h - 14, rx: 2, fill: 'none', stroke, 'stroke-width': 1 });
  return outer;
};
/* a device: a double-outlined body, a lattice mast and two arcs that show while it reports */
const drawDevice = (p, x, y, s = 1) => {
  const half = DEVICE.half * s, inset = DEVICE.inset * s, tip = y - half - DEVICE.mast * s, g = el(p, 'g', {});
  const arcs = DEVICE.arcs.map(r => el(g, 'path', {
    d: `M${x - r * s * Math.sin(1)},${tip - r * s * Math.cos(1)} A${r * s},${r * s} 0 0 1 ${x + r * s * Math.sin(1)},${tip - r * s * Math.cos(1)}`,
    fill: 'none', stroke: C.cobalt, 'stroke-width': 2 * s, 'stroke-linecap': 'round' }));
  line(g, x, y - half, x, tip, C.ink, 1.5 * s);
  for (const [dy, w] of [[8, 6], [15, 4]]) line(g, x - w * s, tip + dy * s, x + w * s, tip + dy * s, C.ink, 1.2 * s);
  el(g, 'rect', { x: x - half, y: y - half, width: 2 * half, height: 2 * half, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  const core = el(g, 'rect', { x: x - half + inset, y: y - half + inset, width: 2 * (half - inset), height: 2 * (half - inset), fill: '#fff', stroke: C.ink, 'stroke-width': 1 });
  return { arcs, core };
};

/* the surveyed area, in the project's own words: the source gives "a 1 km area" and no dimension, so no scale bar
   asserts one */
const gArea = group('wildfire-area');
el(gArea, 'rect', { x: AREA.x, y: AREA.y, width: AREA.w, height: AREA.h, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5, 'stroke-dasharray': '14 6 2 6' });
for (let gx = AREA.x + GRID; gx < AREA.x + AREA.w; gx += GRID) for (let gy = AREA.y + GRID; gy < AREA.y + AREA.h; gy += GRID) el(gArea, 'circle', { cx: gx, cy: gy, r: 1.4, fill: C.rule });
label(gArea, AREA.x, INFO_Y, '1 km area', C.grey);
const COUNT_X = AREA.x + 240;
label(gArea, COUNT_X, INFO_Y, 'devices', C.grey);
const countText = label(gArea, COUNT_X + 8 * CH, INFO_Y, '', C.ink, 'start', FS, BOLD);
const N = { n: DEVICES };
const renderCount = () => { countText.textContent = String(N.n); };

const gDev = group('wildfire-devices');
const devs = DEV_AT.map(([x, y], k) => Object.assign(drawDevice(gDev, x, y), { tag: label(gDev, x + DEVICE.half + 8, y + 11, number(k), C.ink) }));

/* fires: a core and three spreading rings, and the distances to the nearest devices */
const fires = FIRE_AT.map((at, k) => {
  const [x, y] = at, order = nearestFirst(at);
  const gLines = group(`wildfire-distances${k}`);
  const lines = order.slice(0, COMPARED).map(d => {
    const len = distance(at, DEV_AT[d]), ux = (DEV_AT[d][0] - x) / len, uy = (DEV_AT[d][1] - y) / len, stop = len - DEVICE.half * 1.5;
    return line(gLines, x + ux * 14, y + uy * 14, x + ux * stop, y + uy * stop, C.grey, 1.5, { pathLength: 1, 'stroke-dasharray': 1 });
  });
  const g = group(`wildfire-fire${k}`);
  const rings = [0, 1, 2].map(() => el(g, 'circle', { cx: x, cy: y, r: 10, fill: 'none', stroke: C.orange, 'stroke-width': 2 }));
  el(g, 'circle', { cx: x, cy: y, r: 9, fill: C.orange });
  if (x > AREA.x + AREA.w / 2) label(g, x - RING - 14, y + 11, 'fire', C.orange, 'end');
  else label(g, x + RING + 14, y + 11, 'fire', C.orange);
  return { dev: order[0], g, rings, gLines, lines };
});

/* ---------- the trial results: accuracy as a grid of one hundred cells, and the detection window on a time axis ---------- */
const gRes = group('wildfire-results');
label(gRes, RES.x, RES.y - 30, 'controlled trials', C.ink, 'start', FS, BOLD);
label(gRes, RES.x + RES.w, RES.y - 30, '1 km area', C.grey, 'end');
const cells = Array.from({ length: WAFFLE.n * WAFFLE.n }, (_, k) => el(gRes, 'rect', {
  x: RES.x + (k % WAFFLE.n) * (WAFFLE.cell + WAFFLE.gap), y: RES.y + Math.floor(k / WAFFLE.n) * (WAFFLE.cell + WAFFLE.gap),
  width: WAFFLE.cell, height: WAFFLE.cell, rx: 2, 'stroke-width': 1.5 }));
const RX = RES.x + RES.col, REND = RX + RES.colW;
label(gRes, RX, RES.y + 30, 'accuracy', C.grey);
const accText = label(gRes, REND, RES.y + 30, '', C.teal, 'end', FS, BOLD);
label(gRes, RX, RES.y + 74, 'each cell', C.grey);
label(gRes, REND, RES.y + 74, `${100 / (WAFFLE.n * WAFFLE.n)}%`, C.grey, 'end');
line(gRes, RX, RES.y + 92, REND, RES.y + 92, C.rule, 1.5);
const secX = s => RX + s / AXIS.seconds * (RES.colW - AXIS.arrow);
const winTag = label(gRes, RX, AXIS.y - AXIS.bar - 24, `detected within ${WINDOW} s`, C.teal);
const win = el(gRes, 'rect', { x: RX, y: AXIS.y - 6 - AXIS.bar, width: 0, height: AXIS.bar, fill: C.teal, 'fill-opacity': .14, stroke: C.teal, 'stroke-width': 2 });
line(gRes, RX, AXIS.y, REND - 6, AXIS.y, C.ink, 2, { 'marker-end': 'url(#ah)' });
for (let k = 0; k <= 2 * WINDOW; k++) line(gRes, secX(k / 2), AXIS.y, secX(k / 2), AXIS.y + (k % 2 ? AXIS.minor : AXIS.major), C.ink, 1.2);
el(gRes, 'circle', { cx: RX, cy: AXIS.y, r: 7, fill: C.orange });
label(gRes, RX, AXIS.y + AXIS.major + 34, '0', C.grey, 'middle');
label(gRes, secX(WINDOW), AXIS.y + AXIS.major + 34, `${WINDOW} s`, C.grey, 'middle');
const T = { acc: 0, w: 0 };
function renderTrials() {
  const filled = Math.round(T.acc);
  cells.forEach((c, k) => { c.setAttribute('fill', k < filled ? C.teal : '#fff'); c.setAttribute('stroke', k < filled ? C.teal : C.rule); });
  accText.textContent = `${filled}%`;
  win.setAttribute('width', T.w * (secX(WINDOW) - RX));
}

/* ---------- the path of one detection ---------- */
const gTitles = group('wildfire-titles');
label(gTitles, GX, TITLE.top, 'wildfire alert system', C.cobalt, 'start', BIG, BOLD);
label(gTitles, RIGHT, TITLE.bot, 'C++ devices, Django backend', C.rose, 'end', BIG, BOLD);

const gWires = group('wildfire-wires');
gWires.dataset.bleed = '';
const wire = pts => {
  el(gWires, 'path', { d: 'M' + pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: C.cobalt, 'stroke-width': 3, 'stroke-linejoin': 'round', 'marker-end': 'url(#ahB)' });
  return polyline(pts);
};
const WIRES = {
  report: wire([[DEV_AT[REPORTER][0], DEV_AT[REPORTER][1] + DEVICE.half], [DEV_AT[REPORTER][0], Y1], [GX, Y1]]),
  between: STAGES.slice(1).map(s => wire([[s.x - GAP_X, Y1], [s.x, Y1]])),
};

const panels = stagePanels(group, 'wildfire', STAGES);
const [s1, s2, s3, s4] = STAGES;
const [p1, p2, p3, p4] = panels;
const rowText = (parent, s, y, left, right, fillL, fillR, extra = {}) => [label(parent, s.bx, y, left, fillL), label(parent, s.bx + BW, y, right, fillR, 'end', FS, extra)];
const rule = (p, s, y) => line(p.body, s.bx, y, s.bx + BW, y, C.rule, 1.5);
const REPORTER_NAME = `device ${number(REPORTER)}`, FIRE_STATE = 'fire detected';

/* ---------- 01 device: a fire's spread reaches the device, which changes state ---------- */
const ENLARGED = 2;
const UNIT = { x: s1.bx + BW - 64, y: s1.by + 130 }, SOURCE = { x: s1.bx + 46, y: UNIT.y, r: 14 };
const WAVE = { n: 3, spread: 0.21, period: 1.5, passes: 3, reach: UNIT.x - DEVICE.half * ENLARGED - 8 - SOURCE.x };
const waves = Array.from({ length: WAVE.n }, () => el(p1.body, 'path', { d: '', fill: 'none', stroke: C.orange, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
const unit = drawDevice(p1.body, UNIT.x, UNIT.y, ENLARGED);
const source = el(p1.body, 'g', {});
el(source, 'circle', { cx: SOURCE.x, cy: SOURCE.y, r: SOURCE.r, fill: C.orange });
label(source, SOURCE.x, SOURCE.y + SOURCE.r + 34, 'fire', C.orange, 'middle');
rowText(p1.txt, s1, s1.by + 250, 'device', `${number(REPORTER)} of ${DEVICES}`, C.grey, C.ink, BOLD);
rowText(p1.txt, s1, s1.by + 294, 'programmed in', 'C++', C.grey, C.ink, BOLD);
rule(p1, s1, s1.by + 312);
const [, stateText] = rowText(p1.txt, s1, s1.by + 352, 'state', '', C.grey, C.teal, BOLD);
/* u counts the wavefronts' passes from the fire to the device */
const D1 = { u: 0, detected: 0 };
function renderDevice() {
  waves.forEach((w, i) => {
    const pass = D1.u - i / WAVE.n, r = pass > 0 ? (pass % 1) * WAVE.reach : 0;
    show(w, r > SOURCE.r + 4);
    if (r <= SOURCE.r + 4) return;
    const dx = r * Math.cos(WAVE.spread), dy = r * Math.sin(WAVE.spread);
    w.setAttribute('d', `M${SOURCE.x + dx},${SOURCE.y - dy} A${r},${r} 0 0 1 ${SOURCE.x + dx},${SOURCE.y + dy}`);
    w.setAttribute('opacity', 1 - .6 * (pass % 1));
  });
  unit.core.setAttribute('fill', D1.detected ? C.rose : '#fff');
  unit.core.setAttribute('stroke', D1.detected ? C.rose : C.ink);
  stateText.textContent = D1.detected ? FIRE_STATE : 'monitoring';
  stateText.setAttribute('fill', D1.detected ? C.rose : C.teal);
}

/* ---------- 02 report: every device has a link to the backend; the report travels the detecting device's link ---------- */
const NODE = { x: s2.bx + 60, y0: s2.by + 16, pitch: 24, side: 14 };
const HUB = { w: 150, h: 60, x: s2.bx + BW - 150, cy: NODE.y0 + (DEVICES - 1) * NODE.pitch / 2 };
const nodeY = k => NODE.y0 + k * NODE.pitch;
const links = DEV_AT.map((_, k) => line(p2.body, NODE.x + NODE.side / 2, nodeY(k), HUB.x, HUB.cy, C.rule, 1.5));
const nodes = DEV_AT.map((_, k) => el(p2.body, 'rect', { x: NODE.x - NODE.side / 2, y: nodeY(k) - NODE.side / 2, width: NODE.side, height: NODE.side, fill: '#fff', stroke: C.ink, 'stroke-width': 2 }));
const hub = doubleBox(p2.body, HUB.x, HUB.cy - HUB.h / 2, HUB.w, HUB.h, C.cobalt);
label(p2.txt, HUB.x + HUB.w / 2, HUB.cy + 11, 'Django', C.cobalt, 'middle');
const senderTag = label(p2.txt, NODE.x - NODE.side / 2 - 10, nodeY(REPORTER) + 11, number(REPORTER), C.ink, 'end');
const LINK = polyline([[NODE.x + NODE.side / 2, nodeY(REPORTER)], [HUB.x, HUB.cy]]);
const message = el(p2.body, 'circle', { r: 8, fill: C.rose });
rowText(p2.txt, s2, s2.by + 250, 'from', REPORTER_NAME, C.grey, C.ink, BOLD);
rowText(p2.txt, s2, s2.by + 294, 'to', 'Django backend', C.grey, C.ink, BOLD);
rule(p2, s2, s2.by + 312);
const [, reportText] = rowText(p2.txt, s2, s2.by + 352, 'report', FIRE_STATE, C.grey, C.rose, BOLD);
const R2 = { u: 0 };
function renderReport() {
  const sent = R2.u > 0, [x, y] = LINK.at(R2.u);
  message.setAttribute('cx', x); message.setAttribute('cy', y);
  show(message, sent && R2.u < 1);
  links[REPORTER].setAttribute('stroke', sent ? C.rose : C.rule);
  links[REPORTER].setAttribute('stroke-width', sent ? 3 : 1.5);
  nodes[REPORTER].setAttribute('fill', sent ? C.rose : '#fff');
  nodes[REPORTER].setAttribute('stroke', sent ? C.rose : C.ink);
  senderTag.setAttribute('fill', sent ? C.rose : C.ink);
  show(reportText, R2.u >= 1);
}

/* ---------- 03 backend: one entry per device, and the two counts that add up to the devices ---------- */
const CELL = { cols: 4, gap: 16, h: 64, top: s3.by + 16 };
CELL.w = (BW - (CELL.cols - 1) * CELL.gap) / CELL.cols;
const entries = DEV_AT.map((_, k) => {
  const x = s3.bx + (k % CELL.cols) * (CELL.w + CELL.gap), y = CELL.top + Math.floor(k / CELL.cols) * (CELL.h + CELL.gap);
  return {
    edge: el(p3.body, 'rect', { x, y, width: CELL.w, height: CELL.h, rx: 3, fill: '#fff', 'stroke-width': 2 }),
    dot: el(p3.body, 'circle', { cx: x + CELL.w - 24, cy: y + CELL.h / 2, r: 9, 'stroke-width': 2 }),
    tag: label(p3.txt, x + 14, y + CELL.h / 2 + 11, number(k), C.ink),
  };
});
rowText(p3.txt, s3, s3.by + 222, 'devices', String(DEVICES), C.grey, C.ink, BOLD);
const [, monitoringText] = rowText(p3.txt, s3, s3.by + 266, 'monitoring', '', C.grey, C.teal, BOLD);
rule(p3, s3, s3.by + 284);
const [, fireText] = rowText(p3.txt, s3, s3.by + 326, FIRE_STATE, '', C.grey, C.rose, BOLD);
/* seen counts the devices whose state the backend holds; fire is set once the report arrives */
const B3 = { seen: 0, fire: 0 };
function renderBackend() {
  const seen = Math.round(B3.seen);
  entries.forEach(({ edge, dot, tag }, k) => {
    const burning = B3.fire && k === REPORTER, color = burning ? C.rose : k < seen ? C.teal : C.rule;
    edge.setAttribute('stroke', color);
    dot.setAttribute('stroke', color);
    dot.setAttribute('fill', k < seen ? color : '#fff');
    tag.setAttribute('fill', burning ? C.rose : C.ink);
  });
  monitoringText.textContent = String(seen - B3.fire);
  fireText.textContent = String(B3.fire);
  fireText.setAttribute('fill', B3.fire ? C.rose : C.grey);
}

/* ---------- 04 automated alert: the alert's text, written out by the backend ---------- */
const CARD = { y: s4.by + 12, h: 148, pad: 24 };
const card = el(p4.body, 'g', {});
const cardEdge = doubleBox(card, s4.bx, CARD.y, BW, CARD.h, C.rose);
const ALERT = [FIRE_STATE, `${REPORTER_NAME}, 1 km area`];
if (Math.max(...ALERT.map(a => a.length)) * CH > BW - 2 * CARD.pad) throw new Error('Wildfire alert text is wider than its card');
const alertLines = [label(p4.txt, s4.bx + CARD.pad, CARD.y + 60, '', C.rose, 'start', FS, BOLD), label(p4.txt, s4.bx + CARD.pad, CARD.y + 110, '', C.ink)];
const ALERT_CHARS = ALERT[0].length + ALERT[1].length;
rowText(p4.txt, s4, s4.by + 222, 'sent by', 'Django backend', C.grey, C.ink, BOLD);
rowText(p4.txt, s4, s4.by + 266, 'trigger', 'fire report', C.grey, C.ink, BOLD);
rule(p4, s4, s4.by + 284);
const statusRow = el(p4.txt, 'g', {});
rowText(statusRow, s4, s4.by + 326, 'status', 'sent', C.grey, C.rose, BOLD);
const A4 = { n: 0 };
function renderAlert() {
  const n = Math.round(A4.n);
  alertLines[0].textContent = ALERT[0].slice(0, n);
  alertLines[1].textContent = ALERT[1].slice(0, Math.max(0, n - ALERT[0].length));
}

/* a packet carries the report along a wire between stages */
const packet = el(svg, 'g', { id: 'wildfire-packet', color: C.rose });
el(packet, 'circle', { r: 11, fill: '#fff', stroke: 'currentColor', 'stroke-width': 3 });
el(packet, 'circle', { r: 4.5, fill: 'currentColor' });

const allTxt = panels.map(p => p.txt), allBody = panels.map(p => p.body), balloons = panels.map(p => p.balloon);
const allArcs = [...devs, unit].flatMap(d => d.arcs);

/* ---------- the shot ---------- */
function setup({ tl }) {
  tl.set([gWires, gTitles, packet, gRes, winTag, source, card, statusRow, ...panels.map(p => p.g), ...allBody, ...allTxt, ...fires.flatMap(f => [f.g, f.gLines])], { opacity: 0 }, 0)
    .set([gArea, gDev, ...balloons], { opacity: 1 }, 0)
    .set(allArcs, { opacity: 0, attr: { stroke: C.cobalt } }, 0)
    .set(devs.map(d => d.core), { attr: { fill: '#fff', stroke: C.ink } }, 0)
    .set(devs.map(d => d.tag), { attr: { fill: C.ink } }, 0)
    .set(fires.flatMap(f => f.lines), { opacity: 1, attr: { stroke: C.grey, 'stroke-width': 1.5, 'stroke-dashoffset': 1 } }, 0)
    .set([hub, cardEdge], { attr: { 'stroke-width': 2 } }, 0)
    .set(N, { n: DEVICES, onComplete: renderCount }, 0)
    .set(D1, { u: 0, detected: 0, onComplete: renderDevice }, 0)
    .set(R2, { u: 0, onComplete: renderReport }, 0)
    .set(B3, { seen: 0, fire: 0, onComplete: renderBackend }, 0)
    .set(A4, { n: 0, onComplete: renderAlert }, 0)
    .set(T, { acc: 0, w: 0, onComplete: renderTrials }, 0);
  fires.forEach(f => tl.set(f.rings, { opacity: 1, attr: { r: 10 } }, 0));
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  const MOVE = 1.2, RING_PERIOD = 1.5;
  /* the packet travels a wire; returns when it arrives */
  const send = (t, path, dur = .9) => {
    const pos = { u: 0 }, place = () => { const [x, y] = path.at(pos.u); packet.setAttribute('transform', `translate(${x},${y})`); };
    tl.set(packet, { opacity: 1 }, t)
      .fromTo(pos, { u: 0 }, { u: 1, duration: dur, ease: 'power1.inOut', onUpdate: place, onStart: place, immediateRender: false }, t)
      .set(packet, { opacity: 0 }, t + dur);
    return t + dur;
  };
  /* panel text and drawings are sized for close shots, so they enter as the camera closes in on panel k */
  const open = (t, k) => enter(t + .5, [allBody[k], allTxt[k]], .5);
  const run = (t, state, vars, dur, render, ease = 'none') => tl.to(state, Object.assign({ duration: dur, ease, onUpdate: render }, vars), t);
  const flip = (t, state, vars, render) => tl.set(state, Object.assign({ onComplete: render }, vars), t);
  const pulse = (t, node, repeat = 1) => tl.to(node, { attr: { 'stroke-width': 5 }, duration: .2, yoyo: true, repeat, ease: 'sine.inOut' }, t);
  /* a device's arcs flash outward; a device that goes on reporting keeps them lit */
  const transmit = (t, arcs, color, stay = false) => {
    tl.set(arcs, { attr: { stroke: color } }, t);
    arcs.forEach((a, i) => tl.fromTo(a, { opacity: 0 }, { opacity: 1, duration: .25, yoyo: true, repeat: stay ? 2 : 1, ease: 'sine.inOut', immediateRender: false }, t + i * .12));
    return (stay ? .75 : .5) + .12;
  };
  const burn = (t, f, dur) => {
    enter(t, f.g, .5);
    f.rings.forEach((r, i) => tl.fromTo(r, { attr: { r: 10 }, opacity: 1 }, { attr: { r: RING }, opacity: 0, duration: RING_PERIOD, ease: 'power1.out', repeat: Math.ceil(dur / RING_PERIOD), immediateRender: false }, t + i * RING_PERIOD / f.rings.length));
  };
  /* the distances from a fire to the devices around it are drawn, then the shortest is marked */
  const locate = (t, f) => {
    tl.set(f.gLines, { opacity: 1 }, t);
    f.lines.forEach((l, i) => draw(t + i * .25, l, .5));
    const marked = t + .25 * (f.lines.length - 1) + .7;
    tl.to(f.lines[0], { attr: { stroke: C.rose, 'stroke-width': 3 }, duration: .3 }, marked)
      .to(f.lines.slice(1), { opacity: .3, duration: .3 }, marked);
    return marked + .3 - t;
  };
  const detect = (t, f) => {
    tl.to(devs[f.dev].core, { attr: { fill: C.rose, stroke: C.rose }, duration: .3 }, t)
      .to(devs[f.dev].tag, { attr: { fill: C.rose }, duration: .3 }, t);
    return .2 + transmit(t + .2, devs[f.dev].arcs, C.rose, true);
  };
  const clear = (t, f) => {
    leave(t, [f.g, f.gLines, ...devs[f.dev].arcs]);
    tl.to(devs[f.dev].core, { attr: { fill: '#fff', stroke: C.ink }, duration: .3 }, t)
      .to(devs[f.dev].tag, { attr: { fill: C.ink }, duration: .3 }, t);
  };
  const [first, second] = fires;

  beat('Eight fire-detection devices are spread over a 1 km area.', t => {
    const STEP = .3;
    flip(t + .4, N, { n: 0 }, renderCount);
    devs.forEach((d, k) => { transmit(t + .7 + k * STEP, d.arcs, C.cobalt); flip(t + .7 + k * STEP, N, { n: k + 1 }, renderCount); });
    return .7 + (DEVICES - 1) * STEP + .62;
  });

  beat('When a fire starts, the device nearest to it detects it.', t => {
    burn(t, first, 12);
    const located = locate(t + 1.0, first);
    return 1.0 + located + detect(t + 1.0 + located, first);
  });

  beat('Each device is programmed in C++ and reports to a Django backend.', t => {
    enter(t, gWires, .3);
    send(t + .1, WIRES.report, 1.6);
    // the area's labels are sized for its own shot, so the area is gone before the camera pulls back
    clear(t + .4, first);
    leave(t + .4, [gArea, gDev]);
    cam(t + .7, FRAMES.over, 1.6);
    tl.fromTo(panels.map(p => p.g), { opacity: 0 }, { opacity: 1, duration: .5, stagger: .12, ease: 'expo.out', immediateRender: false }, t + 1.2);
    enter(t + 1.9, gTitles, .6);
    return 2.9;
  });

  beat('Each device monitors for fire and changes state when it detects one.', t => {
    const CLOSE = 1.4, start = t + CLOSE + 1.0, reached = start + WAVE.period;
    leave(t, [gTitles, ...balloons]);
    cam(t, FRAMES[0], CLOSE);
    enter(t + CLOSE, [allBody[0], allTxt[0]], .5);
    enter(t + CLOSE + .6, source, .4);
    run(start, D1, { u: WAVE.passes }, WAVE.passes * WAVE.period, renderDevice);
    flip(reached, D1, { detected: 1 }, renderDevice);
    transmit(reached + .2, unit.arcs, C.rose, true);
    return start + WAVE.passes * WAVE.period - t;
  });

  beat('The device reports the fire to the backend.', t => {
    const arrive = send(t, WIRES.between[0]);
    tl.set([gArea, gDev], { opacity: 1 }, t);
    cam(t, FRAMES[1], MOVE);
    open(t + .4, 1);
    run(arrive + .6, R2, { u: 1 }, 1.4, renderReport, 'power1.inOut');
    pulse(arrive + 2.0, hub);
    return arrive + 2.6 - t;
  });

  beat('The Django backend receives reports from all eight devices.', t => {
    const arrive = send(t, WIRES.between[1]);
    cam(t, FRAMES[2], MOVE);
    open(t + .4, 2);
    run(arrive + .5, B3, { seen: DEVICES }, 1.8, renderBackend);
    flip(arrive + 2.8, B3, { fire: 1 }, renderBackend);
    pulse(arrive + 2.8, entries[REPORTER].edge);
    return arrive + 3.4 - t;
  });

  beat('The backend sends an automated alert.', t => {
    const arrive = send(t, WIRES.between[2]);
    cam(t, FRAMES[3], MOVE);
    open(t + .4, 3);
    enter(arrive + .4, card, .4);
    run(arrive + .8, A4, { n: ALERT_CHARS }, 1.8, renderAlert);
    pulse(arrive + 2.8, cardEdge, 3);
    enter(arrive + 3.0, statusRow, .4);
    return arrive + 3.6 - t;
  });

  beat('A fire elsewhere in the area is detected by the device nearest to it.', t => {
    leave(t, [gWires, ...panels.map(p => p.g)]);
    cam(t + .2, FRAMES.map, 1.6);
    burn(t + 1.6, second, 8);
    const located = locate(t + 2.4, second);
    return 2.4 + located + detect(t + 2.4 + located, second);
  });

  hold();
  beat(`In controlled trials the system detected fires with ${ACCURACY}% accuracy within ${WINDOW} seconds.`, t => {
    clear(t, second);
    cam(t, FRAMES.results, 1.4);
    enter(t + 1.0, gRes, .5);
    run(t + 1.5, T, { acc: ACCURACY }, 2.4, renderTrials, 'power1.out');
    run(t + 4.1, T, { w: 1 }, 1.6, renderTrials);
    enter(t + 5.7, winTag, .4);
    return 6.1;
  });

  beat('', t => {
    leave(t, gRes);
    cam(t + .2, FRAMES.map, 1.6);
    return 1.8;
  });
}

  const film = Film.run({ svg, sub, open: FRAMES.map, setup, shots });
  renderCount(); renderDevice(); renderReport(); renderBackend(); renderAlert(); renderTrials();
  return film;
}
