import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* The forest area holds eight sensor nodes on two staggered rows, each with its sensing range drawn round it, and
   the radio links of the mesh between neighbours. The gateway stands east of the area; the backend, the alert it
   issues and the two groups that receive it form a column east of the gateway. One node is drawn large, with its
   four sensors, west of the area, and the trial results lie under it all. The camera visits one part at a time. */
const CH = FS * 0.6;                                // advance of one IBM Plex Mono character at FS
const CAP = FS * 0.72, DESCENT = FS * 0.25;         // cap height and descender depth of a label
const RANGE = 52;                                   // sensing range radius
const PITCH = 120, EDGE = 6;                        // node spacing in a row, leaving neighbouring ranges apart; gap from a range to the boundary
const AREA = { x: 200, y: 200, w: 3.5 * PITCH + 2 * (RANGE + EDGE), h: 360 };
const ROW = [AREA.y + 90, AREA.y + 290];            // node rows
const COL0 = AREA.x + RANGE + EDGE;                 // the lower row is offset by half a pitch
const DEV_AT = [0, 1, 2, 3].map(k => [COL0 + k * PITCH, ROW[0]])
  .concat([0, 1, 2, 3].map(k => [COL0 + PITCH / 2 + k * PITCH, ROW[1]]));
const DEVICE = { half: 13, inset: 5, mast: 22, arcs: [9, 16], spread: .7, panel: { w: 18, h: 6, drop: 11, tilt: -20 } };
const MID = (ROW[0] + ROW[1]) / 2;                  // centre of the band between the two rows of ranges
const GW = { x: AREA.x + AREA.w + 60, y: MID, w: 28, h: 40, inset: 5, mast: 26, arcs: [9, 16, 23], tag: 24 };
const GATEWAY = DEV_AT.length;                      // the gateway's index among the mesh's nodes
const NODE_AT = DEV_AT.concat([[GW.x, GW.y]]);
/* the mesh: neighbours along each row, the diagonals between the rows, and the last node of each row to the gateway */
const LINKS = [0, 1, 2].flatMap(k => [[k, k + 1], [4 + k, 5 + k], [4 + k, k + 1]])
  .concat([0, 1, 2, 3].map(k => [k, 4 + k]), [[3, GATEWAY], [7, GATEWAY]]);
const TRIM = { body: DEVICE.half + 6, mast: RANGE, gateway: 30 };   // a drawn link stops short of each node; under a mast it stops at the range
const ORDER = { gap: 4, off: 14 };                  // a leader from a node's range to the boundary, and its number beyond the boundary
const BOX = { w: 220, h: 130, line1: 48, gap: 44, inset: 7 };
const BE = { x: GW.x + 60, y: AREA.y - 20 };
const AL = { x: BE.x, y: BE.y + BOX.h + BOX.gap };
const UPLINK = { x: GW.x + 34, y: BE.y + BOX.h / 2 };   // the gateway's link rises here and enters the backend at this height
const MAP = { pitch: 26, rows: [78, 100], cell: 12, pad: 8 };   // the backend's node register, laid out like the network
const PHONE = { w: 16, h: 26, x: AL.x + 30, rail: AL.x + 8, rows: [AL.y + BOX.h + 34, AL.y + BOX.h + 80], tag: AL.x + 48 };
const WIND = { y: AREA.y - 26, x: AREA.x + 4, len: 80, band: 56 };
const LEGEND = { y: AREA.y + AREA.h + 16 + CAP, w: 30, h: 18, gap: 10, next: 30 };
const RES = { x: AREA.x + 60, w: 480, acc: AREA.y + AREA.h + 250, bar: 28, minor: 8, major: 16 };   // results: accuracy axis, then time axis
RES.time = RES.acc + 190;
const SECONDS = 6, WINDOW = 5;                      // the time axis runs past the 5 s window
const SPEED = 420;                                  // a reading's travel, world units per second
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/* the fire starts in the band between the rows. Its front spreads until it has entered the ranges of the nearest
   `triggers` nodes, in order of distance; `reach` is the front's radius when it enters a node's range. With the wind
   the front then advances east, and the zone at risk reaches further downwind. */
const FRONT = { start: 10, speed: 26, after: 6, triggers: 3, advance: 24 };
const FIRE_AT = [DEV_AT[5][0] - 8, MID + 10];
const BY_REACH = DEV_AT.map((d, k) => ({ k, reach: dist(FIRE_AT, d) - RANGE })).sort((a, b) => a.reach - b.reach);
const TRIGGERED = BY_REACH.slice(0, FRONT.triggers);
const FINAL = TRIGGERED[FRONT.triggers - 1].reach + FRONT.after;
if (BY_REACH[FRONT.triggers].reach <= FINAL) throw new Error('Wildfire front enters a fourth range');
const RISK = { downwind: 268, side: 16 };           // the zone at risk: how far it reaches downwind of the fire, and beyond the front's sides
RISK.rx = (FINAL + RISK.downwind) / 2; RISK.cx = FIRE_AT[0] + (RISK.downwind - FINAL) / 2; RISK.ry = FINAL + RISK.side;
if (RISK.cx + RISK.rx > AREA.x + AREA.w - EDGE || FIRE_AT[1] + RISK.ry > AREA.y + AREA.h - EDGE) throw new Error('Wildfire risk zone leaves the area');

/* one node drawn large: a pole with its solar panel, the enclosure with a port for each sensor, and a gauge per sensor */
const NODE = { x0: -440, y0: 250, x1: 56, ground: 500, pole: -384, panel: { y: 284, w: 96, h: 30, tilt: -18 },
  box: { half: 34, y0: 372, y1: 462 }, ports: [384, 404, 424, 444], bus: [-324, -312, -300, -324], lead: -282, tag: -270,
  rows: [286, 346, 406, 466] };
NODE.y1 = NODE.ground + 12;
const SENSORS = [['smoke', .08], ['temperature', .5], ['humidity', .62], ['flame', .04]];   // each sensor and its illustrative level at rest
const GAUGE = { x: -44, w: 100, h: 18, base: 8, drift: .05 };

const SYSTEM_RIGHT = PHONE.tag + 'residents'.length * CH;
const FRAMES = {
  area: frame(AREA.x, AREA.y, AREA.x + AREA.w, LEGEND.y + DESCENT),
  node: frame(NODE.x0, NODE.y0, NODE.x1, NODE.y1),
  field: frame(AREA.x, AREA.y, GW.x + GW.tag + 'gateway'.length * CH, AREA.y + AREA.h),
  system: frame(AREA.x, AREA.y - WIND.band, SYSTEM_RIGHT, LEGEND.y + DESCENT),
  results: frame(RES.x - 20, RES.acc - RES.bar - 30 - FS, RES.x + RES.w + 3 * CH, RES.time + RES.major + 44),
};
const left = f => Number(f.split(' ')[0]);
if (Math.min(left(FRAMES.area), left(FRAMES.field), left(FRAMES.system)) <= NODE.x1) throw new Error('Wildfire node drawing reaches a shot of the area');

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const stroked = (p, d, stroke, w = 2, extra = {}) => el(p, 'path', Object.assign({ d, fill: 'none', stroke, 'stroke-width': w }, extra));
const doubleBox = (p, x, y, w, h, stroke) => {
  const outer = el(p, 'rect', { x, y, width: w, height: h, fill: '#fff', stroke, 'stroke-width': 2 });
  el(p, 'rect', { x: x + BOX.inset, y: y + BOX.inset, width: w - 2 * BOX.inset, height: h - 2 * BOX.inset, fill: 'none', stroke, 'stroke-width': 1 });
  return outer;
};
/* the outline of a flame of height 27 s standing on (x, y + 13 s), with a smaller flame inside it */
const flame = (p, x, y, s = 1) => {
  const drop = (k, dy, w) => el(p, 'path', { fill: '#fff', stroke: C.rose, 'stroke-width': w, 'stroke-linejoin': 'round', d: `M${x},${y + (dy - 14 * k) * s} C${x + 6 * k * s},${y + (dy - 6 * k) * s} ${x + 9 * k * s},${y + (dy - k) * s} ${x + 9 * k * s},${y + (dy + 4 * k) * s} A${9 * k * s},${9 * k * s} 0 0 1 ${x - 9 * k * s},${y + (dy + 4 * k) * s} C${x - 9 * k * s},${y + (dy - k) * s} ${x - 6 * k * s},${y + (dy - 6 * k) * s} ${x},${y + (dy - 14 * k) * s} Z` });
  drop(1, 0, 2);
  drop(.48, 6.2, 1.2);
};
const arc = (cx, cy, r, a0, a1) => `M${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 0 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)}`;
/* radio arcs over a mast tip, which show while the node transmits */
const radio = (p, x, tip, radii) => radii.map(r => stroked(p, arc(x, tip, r, -Math.PI / 2 - DEVICE.spread, -Math.PI / 2 + DEVICE.spread), C.cobalt, 2, { 'stroke-linecap': 'round' }));
/* a solar panel: a tilted outline divided into cells */
const solar = (p, x, y, w, h, tilt, cells, sw) => {
  const g = el(p, 'g', { transform: `rotate(${tilt} ${x} ${y})` });
  el(g, 'rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, fill: '#fff', stroke: C.ink, 'stroke-width': sw });
  for (let k = 1; k < cells; k++) line(g, x - w / 2 + k * w / cells, y - h / 2, x - w / 2 + k * w / cells, y + h / 2, C.ink, sw * .6);
  return g;
};

const defs = el(svg, 'defs', {});
line(el(defs, 'pattern', { id: 'wildfire-hatch', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }), 0, 0, 0, 9, C.rose, 1.4, { opacity: .6 });

/* the forest area: a dashed boundary over sloping ground drawn as contour lines and scattered trees */
const gArea = group('wildfire-area');
el(gArea, 'rect', { x: AREA.x, y: AREA.y, width: AREA.w, height: AREA.h, fill: '#fff' });
const gContours = el(gArea, 'g', { fill: 'none', stroke: C.rule, opacity: .7 });
const SLOPE = { at: [AREA.x - 140, AREA.y + AREA.h + 220], step: 46, index: 4 };   // contours are level curves round a summit south-west of the area
const inArea = p => p[0] >= AREA.x && p[0] <= AREA.x + AREA.w && p[1] >= AREA.y && p[1] <= AREA.y + AREA.h;
const contour = (k, r, a) => { const q = r * (1 + .035 * Math.sin(5 * a + .6 + k * .05) + .02 * Math.sin(11 * a + 2.1)); return [SLOPE.at[0] + q * Math.cos(a), SLOPE.at[1] + q * Math.sin(a)]; };
/* the angle between a (inside the area) and b (outside) at which the contour meets the boundary, by bisection */
const boundary = (k, r, a, b) => { for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (inArea(contour(k, r, m))) a = m; else b = m; } return a; };
for (let k = 0, r = dist(SLOPE.at, [AREA.x, AREA.y + AREA.h]) * .95; r < dist(SLOPE.at, [AREA.x + AREA.w, AREA.y]) / .94; k++, r += SLOPE.step) {
  /* each contour is drawn only where it lies inside the area, ending on the boundary */
  const STEP = .01;
  let d = '', was = false;
  const add = a => { const p = contour(k, r, a); d += `${was ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; was = true; };
  for (let a = -Math.PI / 2; a <= 0; a += STEP) {
    const now = inArea(contour(k, r, a));
    if (now && !was && a > -Math.PI / 2) add(boundary(k, r, a, a - STEP));
    if (now) add(a);
    else if (was) { add(boundary(k, r, a - STEP, a)); was = false; }
  }
  if (d) el(gContours, 'path', { d, 'stroke-width': k % SLOPE.index ? 1 : 1.8 });
}

const TREES = { dx: 45, dy: 44, jitter: 12, share: .5, clear: 42, link: 12, flame: 22 };
const noise = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const toSegment = (p, a, b) => { const k = Math.min(1, Math.max(0, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / dist(a, b) ** 2)); return dist(p, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); };
const trees = [];
for (let i = 0; AREA.x + 30 + i * TREES.dx < AREA.x + AREA.w - 20; i++) for (let j = 0; AREA.y + 28 + j * TREES.dy < AREA.y + AREA.h - 20; j++) {
  if (noise(i, j, 0) > TREES.share) continue;
  const x = AREA.x + 30 + i * TREES.dx + (noise(i, j, 1) - .5) * 2 * TREES.jitter, y = AREA.y + 28 + j * TREES.dy + (noise(i, j, 2) - .5) * 2 * TREES.jitter;
  if (DEV_AT.some(d => dist([x, y], [d[0], d[1] - DEVICE.mast / 2]) < TREES.clear)) continue;      // clear of each node and its mast
  if (LINKS.some(([a, b]) => toSegment([x, y], NODE_AT[a], NODE_AT[b]) < TREES.link)) continue;    // clear of the radio links
  if (dist([x, y], FIRE_AT) < TREES.flame) continue;                                                // clear of the flame
  trees.push({ at: [x, y], node: el(gArea, 'path', { d: `M${x},${y - 8} L${x + 5.5},${y + 2} L${x - 5.5},${y + 2} Z M${x},${y + 2} L${x},${y + 6}`, fill: '#fff', stroke: C.rule, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }) });
}
el(gArea, 'rect', { x: AREA.x, y: AREA.y, width: AREA.w, height: AREA.h, fill: 'none', stroke: C.ink, 'stroke-width': 1.5, 'stroke-dasharray': '14 6 2 6' });

/* the area's label under its boundary: the trials give "a 1 km area" and no dimension, so no scale bar asserts one */
const gScale = group('wildfire-scale');
label(gScale, AREA.x, LEGEND.y, '1 km area', C.grey);

/* the mesh: a dashed radio link between neighbouring nodes, and from the end of each row to the gateway */
const gNet = group('wildfire-net');
const trim = (a, b) => (a === GATEWAY ? TRIM.gateway : a >= 4 && b < 4 ? TRIM.mast : TRIM.body);
for (const [a, b] of LINKS) {
  const p = NODE_AT[a], q = NODE_AT[b], d = dist(p, q), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], ta = trim(a, b), tb = trim(b, a);
  line(gNet, p[0] + u[0] * ta, p[1] + u[1] * ta, q[0] - u[0] * tb, q[1] - u[1] * tb, C.bar, 1.5, { 'stroke-dasharray': '6 5' });
}

/* the zone at risk downwind of the fire, hatched */
const gRisk = group('wildfire-risk');
el(gRisk, 'ellipse', { cx: RISK.cx, cy: FIRE_AT[1], rx: RISK.rx, ry: RISK.ry, fill: 'url(#wildfire-hatch)', stroke: C.rose, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' });

/* each node's sensing range */
const gRange = group('wildfire-range');
const ranges = DEV_AT.map(([x, y]) => el(gRange, 'circle', { cx: x, cy: y, r: RANGE, fill: C.teal, 'fill-opacity': 0, stroke: C.grey, 'stroke-width': 1.5, 'stroke-dasharray': '3 7', 'stroke-linecap': 'round' }));

/* the fire: the burning region inside its front, two heat contours that keep rising inside it, and a flame at its origin */
const gFire = group('wildfire-fire');
const round = { cx: FIRE_AT[0], cy: FIRE_AT[1], rx: FRONT.start, ry: FRONT.start };
const front = el(gFire, 'ellipse', Object.assign({ fill: C.rose, 'fill-opacity': .1, stroke: C.rose, 'stroke-width': 2 }, round));
const rings = [0, 1].map(() => el(gFire, 'ellipse', Object.assign({ fill: 'none', stroke: C.rose, 'stroke-width': 1.2 }, round)));
const gFlame = el(gFire, 'g', {});
flame(gFlame, FIRE_AT[0], FIRE_AT[1] - 3);
const charred = trees.filter(t => dist(t.at, FIRE_AT) < FINAL);

/* the fix: from each triggered node, an arc at its distance from the fire; the arcs cross at the fire's origin */
const gFix = group('wildfire-fix');
const fixArcs = TRIGGERED.map(({ k }) => {
  const d = dist(DEV_AT[k], FIRE_AT), a = Math.atan2(FIRE_AT[1] - DEV_AT[k][1], FIRE_AT[0] - DEV_AT[k][0]), half = 46 / d;
  return stroked(gFix, arc(DEV_AT[k][0], DEV_AT[k][1], d, a - half, a + half), C.cobalt, 2, { pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
});
const fixMark = el(gFix, 'circle', { cx: FIRE_AT[0], cy: FIRE_AT[1], r: 22, fill: 'none', stroke: C.cobalt, 'stroke-width': 2, 'stroke-dasharray': '4 3' });

/* the nodes: a double-outlined body, and a mast that carries the solar panel and the radio */
const gDev = group('wildfire-devices');
const devs = DEV_AT.map(([x, y]) => {
  const g = el(gDev, 'g', {}), tip = y - DEVICE.half - DEVICE.mast;
  const arcs = radio(g, x, tip, DEVICE.arcs);
  line(g, x, y - DEVICE.half, x, tip, C.ink, 1.5);
  solar(g, x, tip + DEVICE.panel.drop, DEVICE.panel.w, DEVICE.panel.h, DEVICE.panel.tilt, 2, 1.2);
  el(g, 'circle', { cx: x, cy: tip, r: 2.5, fill: C.ink });
  el(g, 'rect', { x: x - DEVICE.half, y: y - DEVICE.half, width: 2 * DEVICE.half, height: 2 * DEVICE.half, fill: C.pale, stroke: C.ink, 'stroke-width': 2 });
  const core = el(g, 'rect', { x: x - DEVICE.half + DEVICE.inset, y: y - DEVICE.half + DEVICE.inset, width: 2 * (DEVICE.half - DEVICE.inset), height: 2 * (DEVICE.half - DEVICE.inset), fill: '#fff', stroke: C.ink, 'stroke-width': 1 });
  return { arcs, core };
});
const gOrder = group('wildfire-order');
/* a node's place in the trigger order stands outside the area, on a leader from its range */
const orderTags = TRIGGERED.map(({ k }, i) => {
  const [x, y] = DEV_AT[k], up = k < 4, g = el(gOrder, 'g', {});
  line(g, x, y + (up ? -1 : 1) * (RANGE + ORDER.gap), x, up ? AREA.y + ORDER.gap : AREA.y + AREA.h - ORDER.gap, C.teal, 1.5);
  label(g, x, up ? AREA.y - ORDER.off : LEGEND.y, String(i + 1), C.teal, 'middle');
  return g;
});

/* the gateway: a taller double-outlined body with a mast and a longer-range radio */
const gGateway = group('wildfire-gateway');
const gwTip = GW.y - GW.h / 2 - GW.mast;
const gwArcs = radio(gGateway, GW.x, gwTip, GW.arcs);
line(gGateway, GW.x, GW.y - GW.h / 2, GW.x, gwTip, C.ink, 2);
el(gGateway, 'circle', { cx: GW.x, cy: gwTip, r: 3, fill: C.ink });
el(gGateway, 'rect', { x: GW.x - GW.w / 2, y: GW.y - GW.h / 2, width: GW.w, height: GW.h, fill: C.pale, stroke: C.ink, 'stroke-width': 2 });
const gwCore = el(gGateway, 'rect', { x: GW.x - GW.w / 2 + GW.inset, y: GW.y - GW.h / 2 + GW.inset, width: GW.w - 2 * GW.inset, height: GW.h - 2 * GW.inset, fill: '#fff', stroke: C.ink, 'stroke-width': 1 });
devs.push({ arcs: gwArcs, core: gwCore });
const gwTag = label(svg, GW.x + GW.tag, GW.y + CAP / 2, 'gateway', C.ink);

/* the backend: the gateway's link into it and, under its name, a register with one cell per node, laid out like
   the network; an outline joins the cells of the reports it fuses */
const gBE = group('wildfire-backend');
stroked(gBE, `M${GW.x + GW.w / 2},${GW.y} H${UPLINK.x} V${UPLINK.y} H${BE.x - 6}`, C.ink, 2, { 'marker-end': 'url(#ah)' });
const beRect = doubleBox(gBE, BE.x, BE.y, BOX.w, BOX.h, C.cobalt);
label(gBE, BE.x + BOX.w / 2, BE.y + BOX.line1, 'backend', C.cobalt, 'middle');
const cellAt = k => [BE.x + BOX.w / 2 + ((k % 4) - 1.5 + (k < 4 ? -.25 : .25)) * MAP.pitch, BE.y + MAP.rows[k < 4 ? 0 : 1]];
const mapW = 3.5 * MAP.pitch + MAP.cell + 2 * MAP.pad;
el(gBE, 'rect', { x: BE.x + BOX.w / 2 - mapW / 2, y: BE.y + MAP.rows[0] - MAP.cell / 2 - MAP.pad, width: mapW, height: MAP.rows[1] - MAP.rows[0] + MAP.cell + 2 * MAP.pad, fill: 'none', stroke: C.grey, 'stroke-width': 1, 'stroke-dasharray': '7 3 1 3' });
const fused = stroked(gBE, 'M' + TRIGGERED.map(({ k }) => cellAt(k).join(',')).join(' L') + 'Z', C.cobalt, 1.5, { 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const cells = DEV_AT.map((_, k) => { const [x, y] = cellAt(k); return el(gBE, 'rect', { x: x - MAP.cell / 2, y: y - MAP.cell / 2, width: MAP.cell, height: MAP.cell, fill: '#fff', stroke: C.cobalt, 'stroke-width': 1.5 }); });

/* the alert: a map of the area with the fire front and the zone at risk, sent to the rangers and the residents */
const gAlert = group('wildfire-alert');
const ALX = AL.x + BOX.w / 2, AL_BOTTOM = AL.y + BOX.h;
line(gAlert, ALX, BE.y + BOX.h, ALX, AL.y - 6, C.ink, 2, { 'marker-end': 'url(#ah)' });
const alRect = doubleBox(gAlert, AL.x, AL.y, BOX.w, BOX.h, C.orange);
const MINI = { s: (BOX.h - 4 * BOX.inset - 8) / AREA.h };
MINI.x = ALX - AREA.w * MINI.s / 2; MINI.y = AL.y + (BOX.h - AREA.h * MINI.s) / 2;
const mini = ([x, y]) => [MINI.x + (x - AREA.x) * MINI.s, MINI.y + (y - AREA.y) * MINI.s];
el(gAlert, 'rect', { x: MINI.x, y: MINI.y, width: AREA.w * MINI.s, height: AREA.h * MINI.s, fill: '#fff', stroke: C.ink, 'stroke-width': 1, 'stroke-dasharray': '5 3' });
const miniFire = el(gAlert, 'g', {});
el(miniFire, 'ellipse', { cx: mini([RISK.cx, 0])[0], cy: mini(FIRE_AT)[1], rx: RISK.rx * MINI.s, ry: RISK.ry * MINI.s, fill: 'url(#wildfire-hatch)', stroke: C.rose, 'stroke-width': 1 });
el(miniFire, 'ellipse', { cx: mini([FIRE_AT[0] + FRONT.advance / 2, 0])[0], cy: mini(FIRE_AT)[1], rx: (FINAL + FRONT.advance / 2) * MINI.s, ry: FINAL * MINI.s, fill: '#fff', stroke: C.rose, 'stroke-width': 1.5 });
for (const d of DEV_AT) { const [x, y] = mini(d); el(gAlert, 'circle', { cx: x, cy: y, r: 2, fill: C.ink }); }
stroked(gAlert, `M${PHONE.rail},${AL_BOTTOM} V${PHONE.rows[1]} H${PHONE.x - PHONE.w / 2} M${PHONE.rail},${PHONE.rows[0]} H${PHONE.x - PHONE.w / 2}`, C.ink, 1.5);
const phones = ['rangers', 'residents'].map((who, k) => {
  const y = PHONE.rows[k];
  const body = el(gAlert, 'rect', { x: PHONE.x - PHONE.w / 2, y: y - PHONE.h / 2, width: PHONE.w, height: PHONE.h, fill: C.orange, 'fill-opacity': 0, stroke: C.ink, 'stroke-width': 2 });
  line(gAlert, PHONE.x - 3, y + PHONE.h / 2 - 5, PHONE.x + 3, y + PHONE.h / 2 - 5, C.ink, 1.2);
  label(gAlert, PHONE.tag, y + CAP / 2, who, C.ink);
  return body;
});

/* the wind, over the area's north edge, and under the area the key to the front and the zone at risk */
const gWind = group('wildfire-wind');
stroked(gWind, `M${WIND.x},${WIND.y - 8} h${WIND.len * .5} M${WIND.x + 14},${WIND.y + 8} h${WIND.len * .5}`, C.grey, 1.5, { 'stroke-linecap': 'round' });
const windArrow = line(gWind, WIND.x, WIND.y, WIND.x + WIND.len, WIND.y, C.ink, 2, { 'marker-end': 'url(#ah)' });
label(gWind, WIND.x + WIND.len + 12, WIND.y + CAP / 2, 'wind', C.ink);
const gLegend = group('wildfire-legend');
const swatchY = LEGEND.y - CAP / 2 - LEGEND.h / 2, RISK_KEY = AREA.x + LEGEND.w + LEGEND.gap + 'front'.length * CH + LEGEND.next;
el(gLegend, 'rect', { x: AREA.x, y: swatchY, width: LEGEND.w, height: LEGEND.h, fill: C.rose, 'fill-opacity': .1, stroke: C.rose, 'stroke-width': 2 });
label(gLegend, AREA.x + LEGEND.w + LEGEND.gap, LEGEND.y, 'front', C.rose);
el(gLegend, 'rect', { x: RISK_KEY, y: swatchY, width: LEGEND.w, height: LEGEND.h, fill: 'url(#wildfire-hatch)', stroke: C.rose, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' });
label(gLegend, RISK_KEY + LEGEND.w + LEGEND.gap, LEGEND.y, 'at risk', C.rose);

/* readings travelling across the mesh */
const tokens = [0, 1, 2].map(k => {
  const g = el(svg, 'g', { id: `wildfire-token${k}` });
  el(g, 'circle', { r: 12, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, opacity: .45 });
  el(g, 'circle', { r: 6.5, fill: 'currentColor' });
  return g;
});

/* one node drawn large */
const gNode = group('wildfire-node');
stroked(gNode, `M${NODE.x0},${NODE.ground} H${NODE.pole + 56} ` + Array.from({ length: 8 }, (_, k) => `M${NODE.x0 + 8 + k * 14},${NODE.ground} l-8,12`).join(' '), C.ink, 1.5);
el(gNode, 'rect', { x: NODE.pole - 3, y: NODE.panel.y, width: 6, height: NODE.ground - NODE.panel.y, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
line(solar(gNode, NODE.pole, NODE.panel.y, NODE.panel.w, NODE.panel.h, NODE.panel.tilt, 4, 2), NODE.pole - NODE.panel.w / 2, NODE.panel.y, NODE.pole + NODE.panel.w / 2, NODE.panel.y, C.ink, 1.2);
const AERIAL = { x: NODE.pole + 22, tip: NODE.box.y0 - 34 };
const nodeArcs = [7, 12, 17].map(r => stroked(gNode, arc(AERIAL.x, AERIAL.tip, r, -Math.PI / 2 + .2, .2), C.cobalt, 2, { 'stroke-linecap': 'round' }));
line(gNode, AERIAL.x, NODE.box.y0, AERIAL.x, AERIAL.tip, C.ink, 2);
el(gNode, 'circle', { cx: AERIAL.x, cy: AERIAL.tip, r: 3, fill: C.ink });
el(gNode, 'rect', { x: NODE.pole - NODE.box.half, y: NODE.box.y0, width: 2 * NODE.box.half, height: NODE.box.y1 - NODE.box.y0, fill: C.pale, stroke: C.ink, 'stroke-width': 2 });
el(gNode, 'rect', { x: NODE.pole - NODE.box.half + 6, y: NODE.box.y0 + 6, width: 2 * NODE.box.half - 12, height: NODE.box.y1 - NODE.box.y0 - 12, fill: '#fff', stroke: C.ink, 'stroke-width': 1 });
const PORT_X = NODE.pole + NODE.box.half;
const gauges = SENSORS.map(([name, level], k) => {
  const y = NODE.rows[k], py = NODE.ports[k];
  stroked(gNode, `M${PORT_X},${py} H${NODE.bus[k]} V${y} H${NODE.lead}`, C.grey, 1.5);
  el(gNode, 'circle', { cx: PORT_X, cy: py, r: 4, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
  label(gNode, NODE.tag, y + CAP / 2, name, C.ink);
  stroked(gNode, `M${GAUGE.x},${y + GAUGE.base} h${GAUGE.w} ` + [0, 1, 2, 3, 4].map(i => `M${GAUGE.x + i * GAUGE.w / 4},${y + GAUGE.base} v${i % 2 ? 4 : 7}`).join(' '), C.ink, 1.2);
  return { level, bar: el(gNode, 'rect', { x: GAUGE.x, y: y + GAUGE.base - GAUGE.h, width: 0, height: GAUGE.h, fill: C.cobalt, 'fill-opacity': .14, stroke: C.cobalt, 'stroke-width': 1.5 }) };
});

/* the trial results: accuracy on a ticked 0 to 100% axis, and the 5 s window on a ticked time axis that starts
   at the fire */
const gRes = group('wildfire-results');
const accX = a => RES.x + a / 100 * RES.w;
el(gRes, 'rect', { x: RES.x, y: RES.acc - 6 - RES.bar, width: RES.w, height: RES.bar, fill: C.pale });
line(gRes, RES.x, RES.acc, RES.x + RES.w, RES.acc, C.ink, 2);
for (let k = 0; k <= 20; k++) line(gRes, accX(5 * k), RES.acc, accX(5 * k), RES.acc + (k % 10 ? (k % 2 ? RES.minor / 2 : RES.minor) : RES.major), C.ink, 1.2);
label(gRes, RES.x, RES.acc + RES.major + 36, '0', C.grey, 'middle');
label(gRes, RES.x + RES.w, RES.acc + RES.major + 36, '100%', C.grey, 'middle');
const accBar = el(gRes, 'rect', { x: RES.x, y: RES.acc - 6 - RES.bar, width: 0, height: RES.bar, fill: C.orange, 'fill-opacity': .14, stroke: C.orange, 'stroke-width': 2 });
const accOut = label(gRes, RES.x, RES.acc - RES.bar - 30, 'accuracy = 0%', C.orange);
const secX = s => RES.x + s / SECONDS * RES.w;
el(gRes, 'rect', { x: RES.x, y: RES.time - 6 - RES.bar, width: RES.w, height: RES.bar, fill: C.pale });
line(gRes, RES.x, RES.time, RES.x + RES.w + 20, RES.time, C.ink, 2, { 'marker-end': 'url(#ah)' });
for (let k = 0; k <= 2 * SECONDS; k++) line(gRes, secX(k / 2), RES.time, secX(k / 2), RES.time + (k % 2 ? RES.minor : RES.major), C.ink, 1.2);
flame(gRes, RES.x, RES.time + RES.major + 24, .8);
label(gRes, secX(WINDOW), RES.time + RES.major + 36, '5 s', C.grey, 'middle');
const win = el(gRes, 'rect', { x: RES.x, y: RES.time - 6 - RES.bar, width: secX(WINDOW) - RES.x, height: RES.bar, fill: C.teal, 'fill-opacity': .12, stroke: C.teal, 'stroke-width': 2 });
const winTag = label(gRes, RES.x, RES.time - RES.bar - 30, 'detection', C.teal);

/* the accuracy readout */
const S = { acc: 0 };
function render() {
  accOut.textContent = `accuracy = ${Math.round(S.acc)}%`;
  accBar.setAttribute('width', accX(S.acc) - RES.x);
}

/* ---------- the shot ---------- */
const at = p => `translate(${p[0]},${p[1]})`;
const SHOT_ONLY = [gNet, gGateway, gwTag, gBE, gAlert, gRes, gFire, gRisk, gWind, gLegend, fixMark, ...orderTags, ...tokens, ...ranges];

function setup({ tl, redraw }) {
  // the flame pulses about its base; the origin is set once, at scale 1, so every frame is independent of the last
  tl.set(gFlame, { scale: 1, svgOrigin: `${FIRE_AT[0]} ${FIRE_AT[1] + 10}`, smoothOrigin: false }, 0);
  redraw(render);
  tl.set(SHOT_ONLY, { opacity: 0 }, 0)
    .set([gArea, gScale, gDev, gRange, gNode, gOrder, gFix], { opacity: 1 }, 0)
    .set(devs.flatMap(d => d.arcs).concat(nodeArcs), { opacity: 0, attr: { stroke: C.cobalt } }, 0)
    .set(devs.map(d => d.core), { attr: { fill: '#fff', stroke: C.ink } }, 0)
    .set(ranges, { attr: { r: RANGE, stroke: C.grey, 'stroke-width': 1.5, 'fill-opacity': 0 } }, 0)
    .set(trees.map(t => t.node), { attr: { stroke: C.rule } }, 0)
    .set(cells, { attr: { fill: '#fff', stroke: C.cobalt } }, 0)
    .set([fused, ...fixArcs], { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set([beRect, alRect], { attr: { 'stroke-width': 2 } }, 0)
    .set(phones, { attr: { 'fill-opacity': 0, stroke: C.ink } }, 0)
    .set(miniFire, { opacity: 0 }, 0)
    .set(gauges.map(g => g.bar), { attr: { width: 0 } }, 0)
    .set([front, ...rings], { attr: round }, 0)
    .set(rings, { opacity: 0 }, 0)
    .set(win, { scaleX: 0, svgOrigin: `${RES.x} ${RES.time}`, smoothOrigin: false }, 0)
    .set(winTag, { opacity: 0 }, 0)
    .set(S, { acc: 0 }, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  const MOVE = 1.4;
  /* a node's radio arcs flash outward in a colour */
  const transmit = (t, arcs, color) => {
    tl.set(arcs, { attr: { stroke: color } }, t);
    arcs.forEach((a, i) => tl.fromTo(a, { opacity: 0 }, { opacity: 1, duration: .25, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, t + i * .12));
    return .62;
  };
  /* a reading travels a route of nodes (by index) and plain points; every node it reaches relays it. Returns the
     arrival time. */
  const relay = (t, token, route, color) => {
    const pts = route.map(r => (typeof r === 'number' ? NODE_AT[r] : r));
    tl.set(token, { opacity: 1, color, attr: { transform: at(pts[0]) } }, t);
    if (typeof route[0] === 'number') transmit(t, devs[route[0]].arcs, color);
    for (let i = 1; i < pts.length; i++) {
      const d = dist(pts[i], pts[i - 1]) / SPEED;
      tl.to(token, { attr: { transform: at(pts[i]) }, duration: d, ease: i === pts.length - 1 ? 'power2.out' : 'none' }, t);
      t += d;
      if (typeof route[i] === 'number') transmit(t - .1, devs[route[i]].arcs, color);
    }
    tl.set(token, { opacity: 0 }, t);
    return t;
  };
  const pulse = (t, rect) => tl.to(rect, { attr: { 'stroke-width': 4 }, duration: .18, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t);
  const eastward = k => Array.from({ length: (k < 4 ? 3 : 7) - k + 1 }, (_, i) => k + i).concat([GATEWAY]);   // along a node's row to the gateway

  beat('Solar-powered sensor nodes are spread through a forest.', t => {
    DEV_AT.forEach((_, k) => {
      const t0 = t + .6 + k * .2;
      transmit(t0, devs[k].arcs, C.cobalt);
      tl.fromTo(ranges[k], { attr: { r: DEVICE.half }, opacity: 0 }, { attr: { r: RANGE }, opacity: 1, duration: .8, ease: 'expo.out', immediateRender: false }, t0);
    });
    return .6 + 7 * .2 + .8;
  });

  beat('Each node senses smoke, temperature, humidity and flame.', t => {
    leave(t, gScale);
    cam(t, FRAMES.node, MOVE);
    gauges.forEach((g, k) => {
      const t0 = t + MOVE - .2 + k * .2;
      tl.fromTo(g.bar, { attr: { width: 0 } }, { attr: { width: g.level * GAUGE.w }, duration: .9, ease: 'expo.out', immediateRender: false }, t0)
        .to(g.bar, { attr: { width: (g.level + GAUGE.drift) * GAUGE.w }, duration: .5, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t0 + 1.0);
    });
    transmit(t + MOVE + 1.6, nodeArcs, C.cobalt);
    return MOVE + 2.4;
  });

  beat('Readings relay from node to node across a mesh to a gateway.', t => {
    cam(t, FRAMES.field, MOVE);
    enter(t + .9, [gNet, gGateway], .6);
    enter(t + MOVE, gwTag, .4);
    const a = relay(t + MOVE + .2, tokens[0], [4, 1, 2, 3, GATEWAY], C.cobalt);
    const b = relay(t + MOVE + .9, tokens[1], [0, 4, 5, 6, 7, GATEWAY], C.cobalt);
    return Math.max(a, b) + .6 - t;
  });

  /* the front spreads at a steady speed; each node triggers as the front enters its range. `until` keeps the fire
     alive up to the time the shot leaves it. */
  let until;
  beat('A fire starts, and the nodes around it trigger one after another.', t => {
    const t0 = t + .5, grow = (FINAL - FRONT.start) / FRONT.speed;
    const reached = r => t0 + (r - FRONT.start) / FRONT.speed;
    enter(t + .2, gFire, .4);
    tl.fromTo(front, { attr: round }, { attr: { rx: FINAL, ry: FINAL }, duration: grow, ease: 'none', immediateRender: false }, t0);
    for (const tree of charred) tl.to(tree.node, { attr: { stroke: C.rose }, duration: .25 }, reached(Math.max(FRONT.start, dist(tree.at, FIRE_AT))));
    TRIGGERED.forEach(({ k, reach }, i) => {
      const entry = reached(reach);
      tl.to(ranges[k], { attr: { stroke: C.teal, 'stroke-width': 3, 'fill-opacity': .14 }, duration: .3 }, entry);
      tl.to(devs[k].core, { attr: { fill: C.teal, stroke: C.teal }, duration: .3 }, entry + .1);
      enter(entry + .1, orderTags[i], .3);
      transmit(entry + .3, devs[k].arcs, C.teal);
    });
    until = end => {
      rings.forEach((r, i) => {
        const from = t0 + grow + i * .75, repeat = Math.floor((end - from) / 1.5) - 1;
        if (repeat >= 0) tl.fromTo(r, { attr: { rx: FRONT.start, ry: FRONT.start }, opacity: .9 }, { attr: { rx: FINAL, ry: FINAL }, opacity: 0, duration: 1.5, ease: 'power1.out', repeat, immediateRender: false }, from);
      });
      tl.fromTo(gFlame, { scale: 1 }, { scale: 1.16, duration: .35, ease: 'sine.inOut', yoyo: true, repeat: Math.floor((end - t) / .35) - 1, immediateRender: false }, t + .2);
      for (const tree of charred) tl.to(tree.node, { attr: { stroke: C.rule }, duration: .3 }, end);
    };
    return t0 + grow + .9 - t;
  });

  beat('The backend fuses neighbouring reports and locates the fire from the trigger order.', t => {
    leave(t, gwTag);
    cam(t, FRAMES.system, MOVE);
    enter(t + .9, gBE, .6);
    let last = 0;
    TRIGGERED.forEach(({ k }, i) => {
      const arrived = relay(t + 1.1 + i * .3, tokens[i], [...eastward(k), [UPLINK.x, GW.y], [UPLINK.x, UPLINK.y], [BE.x, UPLINK.y]], C.orange);
      tl.to(cells[k], { attr: { fill: C.orange, stroke: C.orange }, duration: .15 }, arrived);
      pulse(arrived, beRect);
      last = Math.max(last, arrived);
    });
    draw(last + .2, fused, .6);
    fixArcs.forEach((a, i) => draw(last + .7 + i * .15, a, .6));
    tl.fromTo(fixMark, { opacity: 0, scale: 1.8, svgOrigin: `${FIRE_AT[0]} ${FIRE_AT[1]}`, smoothOrigin: false }, { opacity: 1, scale: 1, duration: .5, ease: 'expo.out', immediateRender: false }, last + 1.5);
    return last + 2.1 - t;
  });

  hold();
  beat('The wind gives the direction in which the fire spreads.', t => {
    leave(t, [gOrder, gFix]);
    enter(t + .3, gWind, .5);
    tl.fromTo(windArrow, { attr: { x2: WIND.x + 12 } }, { attr: { x2: WIND.x + WIND.len }, duration: .7, ease: 'power2.out', immediateRender: false }, t + .3);
    /* the front advances downwind, and the zone at risk opens out ahead of it */
    tl.to(front, { attr: { cx: FIRE_AT[0] + FRONT.advance / 2, rx: FINAL + FRONT.advance / 2 }, duration: 1.6, ease: 'sine.inOut' }, t + .9);
    tl.fromTo(gRisk, { opacity: 0, scaleX: .5, scaleY: .85, svgOrigin: `${FIRE_AT[0] - FINAL} ${FIRE_AT[1]}`, smoothOrigin: false }, { opacity: 1, scaleX: 1, scaleY: 1, duration: 1.4, ease: 'power2.out', immediateRender: false }, t + 1.1);
    enter(t + 2.0, gLegend, .5);
    return 2.8;
  });

  beat('Rangers and nearby residents receive a map of the fire front and the zones at risk.', t => {
    const sent = t + 1.2;
    enter(t + .2, gAlert, .6);
    tl.set(tokens[0], { opacity: 1, color: C.orange, attr: { transform: at([ALX, BE.y + BOX.h]) } }, t + .9)
      .to(tokens[0], { attr: { transform: at([ALX, AL.y]) }, duration: .3, ease: 'power2.in' }, t + .9)
      .set(tokens[0], { opacity: 0 }, sent);
    enter(sent, miniFire, .5);
    tl.to(alRect, { attr: { 'stroke-width': 4 }, duration: .2, yoyo: true, repeat: 3, ease: 'sine.inOut' }, sent);
    phones.forEach((phone, k) => {
      const arrived = relay(sent + .9 + k * .25, tokens[1 + k], [[PHONE.rail, AL_BOTTOM], [PHONE.rail, PHONE.rows[k]], [PHONE.x - PHONE.w / 2, PHONE.rows[k]]], C.orange);
      tl.to(phone, { attr: { 'fill-opacity': .22, stroke: C.orange }, duration: .3 }, arrived);
    });
    return 3.2;
  });

  beat('In controlled trials over a 1 km area it detected fires with 98% accuracy within 5 seconds.', t => {
    leave(t, [gNet, gGateway, gBE, gAlert, gFire, gRisk, gWind, gLegend, ...ranges]);
    until(t + .3);
    for (const { k } of TRIGGERED) tl.to(devs[k].core, { attr: { fill: '#fff', stroke: C.ink }, duration: .3 }, t);
    cam(t, FRAMES.results, MOVE);
    enter(t + .6, gRes, .5);
    tl.to(S, { acc: 98, duration: 1.8, ease: 'power2.out' }, t + 1.6);
    tl.to(win, { scaleX: 1, duration: 1.0, ease: 'expo.out' }, t + 3.2);
    enter(t + 3.6, winTag, .4);
    return 4.0;
  });

  beat('', t => {
    leave(t, gRes);
    cam(t + .2, FRAMES.area, 1.6);
    enter(t + 1.4, gScale, .4);
    return 2.0;
  });
}

  render();
  return Film.run({ svg, sub, open: FRAMES.area, setup, shots });
}
