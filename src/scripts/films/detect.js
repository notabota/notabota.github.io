import * as Film from './runtime.js';
import { CH, PANEL as P, BODY, line, label, corners, polyline, placePanel, stagePanels } from './kit.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Top: the camera on its pole, seen from the side; its footage as a grid of coarse pixels; and one region of that
   footage enlarged, where super-resolution splits every coarse pixel into a finer grid. Below: the detector as six
   stage panels in two rows. A wire carries the upscaled frame down into the first panel and the detections back up. */
const SIDE = { x0: -880, x1: -160, ground: 560, pole: -800, top: 170, arm: 50, tick: 26 };
const CAMBODY = { l: 56, w: 28, tilt: 30 };
const SIGHT = [-560, -200];                          // where the camera's view meets the ground
const FOOT = { x: 0, y: 200, cols: 48, rows: 30, px: 12 };
FOOT.w = FOOT.cols * FOOT.px; FOOT.h = FOOT.rows * FOOT.px;
const cell = (c, r) => [FOOT.x + c * FOOT.px, FOOT.y + r * FOOT.px];
const ROAD = { r0: 14, r1: 18, c0: 18, c1: 24 };     // horizontal road rows r0..r1-1, vertical road columns c0..c1-1
const LANE_SPLIT = 16;                               // first row of the lower lane
/* vehicles cover 3 x 2 coarse pixels: [column, row, horizontal] */
const CARS = [[2, 16, 1], [9, 14, 1], [26, 16, 1], [31, 14, 1], [35, 16, 1], [42, 14, 1], [18, 3, 0], [21, 8, 0], [18, 22, 0], [21, 26, 0]];
const REG = { c: 30, r: 13, cols: 10, rows: 6 };     // the region that is enlarged
[REG.x, REG.y] = cell(REG.c, REG.r); REG.w = REG.cols * FOOT.px; REG.h = REG.rows * FOOT.px;
const S = 5;                                         // enlargement of the region
const ZOOM = { x: 760, y: FOOT.y, w: REG.w * S, h: REG.h * S };
const SUB = 4;                                       // super-resolution draws each coarse pixel as SUB x SUB finer ones
const FINE = FOOT.px * S / SUB;                      // side of a fine pixel in the enlarged region
const LABEL_GAP = 22;                                // from a box's top edge up to its label's baseline
const BR = { foot: { pad: 4, tick: 7 }, zoom: { pad: 14, tick: 20 } };
const SCAN_HEAD = 22;                                // how far the sweep's head hangs below the enlarged region
const BOLD = { 'font-weight': 600 };

const GAP_X = 200, GAP_Y = 140;
const ZOOM_BOTTOM = ZOOM.y + ZOOM.h, ZOOM_MID = ZOOM.x + ZOOM.w / 2;
const WIRE = { out: ZOOM_MID + 60, back: ZOOM_MID - 60, lead: 140, under: 60 };
const GX = WIRE.out + WIRE.lead;
const COLX = [0, 1, 2].map(k => GX + k * (P.w + GAP_X));
const RIGHT = COLX[2] + P.w;
const Y1 = 1160, Y2 = Y1 + P.h + GAP_Y;              // row centres
const BIG = 128;                                     // overview type
const TITLE = { top: Y1 - P.h / 2 - 110, bot: Y2 + P.h / 2 + 200 };
const BW = BODY.w;

/* ---------- the settings the repository changes in Detectron2: each pair is the default, then the modified value ---------- */
const INPUT = { shortest: [800, 1080], longest: [1333, 1920], test: 800, flip: 'horizontal' };
const FPN = { levels: ['p2', 'p3', 'p4', 'p5', 'p6'], strides: [4, 8, 16, 32, 64], channels: [256, 1024] };
const ANCHOR = { sizes: [[32, 64, 128, 256, 512], [12, 25, 45, 68]], ratios: [[0.5, 1, 2], [0.4, 0.625, 0.8, 1.2, 1.6, 2.5]] };
const FOCAL_GAMMA = 2;                               // exponent of the focal loss's modulating factor
const COMMON_STRIDE = [4, 2];
const SCORE_THRESHOLD = 0.5;

const STAGES = [
  { n: '01', name: 'input', spec: 'ResizeShortestEdge', col: 0, y: Y1 },
  { n: '02', name: 'backbone', spec: 'ResNet-50 + FPN', col: 1, y: Y1 },
  { n: '03', name: 'anchor generator', spec: 'sizes, aspect ratios', col: 2, y: Y1 },
  { n: '04', name: 'proposal generator', spec: 'RPN objectness loss', col: 2, y: Y2 },
  { n: '05', name: 'semantic head', spec: 'SemSegFPNHead', col: 1, y: Y2 },
  { n: '06', name: 'ROI heads', spec: 'StandardROIHeads', col: 0, y: Y2 },
].map(s => placePanel(Object.assign(s, { x: COLX[s.col], c: C.violet })));

const FRAMES = {
  open: frame(SIDE.x0, SIDE.top - 70, SIDE.x1, SIDE.ground + 50, 40),
  footage: frame(FOOT.x, FOOT.y - LABEL_GAP - FS, FOOT.x + FOOT.w, FOOT.y + FOOT.h),
  zoom: frame(ZOOM.x, ZOOM.y - LABEL_GAP - FS, ZOOM.x + ZOOM.w, ZOOM_BOTTOM, 40),
  over: frame(GX, TITLE.top - BIG, RIGHT, TITLE.bot + 20, 40, BIG),
};
STAGES.forEach((s, k) => { FRAMES[k] = frame(s.x - 16, s.top - 16, s.x + P.w + 16, s.top + P.h + 16, 16); });
const [, , closeW, closeH] = FRAMES[0].split(' ').map(Number);
if ((closeW - P.w) / 2 >= GAP_X) throw new Error('Detect close shot reaches the neighbouring panel');
if ((closeH - P.h) / 2 >= GAP_Y) throw new Error('Detect close shot reaches the other row');
/* the overview holds only overview type, so the footage and its labels must lie wholly above it */
if (+FRAMES.over.split(' ')[1] <= ZOOM_BOTTOM + SCAN_HEAD) throw new Error(`Detect overview ${FRAMES.over} reaches the footage above it`);

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const grid = (p, x, y, cols, rows, step, w) => {
  for (let i = 0; i <= cols; i++) line(p, x + i * step, y, x + i * step, y + rows * step, C.rule, w);
  for (let j = 0; j <= rows; j++) line(p, x, y + j * step, x + cols * step, y + j * step, C.rule, w);
};
const lerp = ([a, b], u) => a + (b - a) * u;
const clamp = v => Math.min(1, Math.max(0, v));
const show = (node, on) => node.setAttribute('opacity', on ? 1 : 0);

/* the camera on its pole, with a height scale of fine ticks */
const gSide = group('detect-side');
line(gSide, SIDE.x0, SIDE.ground, SIDE.x1, SIDE.ground, C.ink, 2);
line(gSide, SIDE.pole, SIDE.ground, SIDE.pole, SIDE.top, C.ink, 3);
line(gSide, SIDE.pole + 6, SIDE.ground, SIDE.pole + 6, SIDE.top + 12, C.ink, 1);
for (let k = 1, y = SIDE.ground - SIDE.tick; y > SIDE.top + 10; k++, y -= SIDE.tick) line(gSide, SIDE.pole - 3, y, SIDE.pole - (k % 5 ? 11 : 20), y, C.ink, 1.2);
line(gSide, SIDE.pole, SIDE.top, SIDE.pole + SIDE.arm, SIDE.top, C.ink, 3);
const camAt = [SIDE.pole + SIDE.arm, SIDE.top + 14];
const gBody = el(gSide, 'g', { transform: `rotate(${CAMBODY.tilt} ${camAt[0]} ${camAt[1]})` });
el(gBody, 'rect', { x: camAt[0] - 10, y: camAt[1] - CAMBODY.w / 2, width: CAMBODY.l, height: CAMBODY.w, rx: 3, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gBody, 'rect', { x: camAt[0] - 5, y: camAt[1] - CAMBODY.w / 2 + 5, width: CAMBODY.l - 10, height: CAMBODY.w - 10, rx: 2, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
const tilt = CAMBODY.tilt * Math.PI / 180, lensR = CAMBODY.l - 10 + 6;
const LENS = [camAt[0] + lensR * Math.cos(tilt), camAt[1] + lensR * Math.sin(tilt)];
el(gSide, 'circle', { cx: LENS[0], cy: LENS[1], r: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
for (const gx of SIGHT) line(gSide, LENS[0] + 6 * (gx - LENS[0]) / Math.hypot(gx - LENS[0], SIDE.ground - LENS[1]), LENS[1] + 6 * (SIDE.ground - LENS[1]) / Math.hypot(gx - LENS[0], SIDE.ground - LENS[1]), gx, SIDE.ground - 2, C.grey, 1.5, { 'stroke-dasharray': '6 6' });
label(gSide, SIDE.pole - 20, SIDE.top - 34, 'traffic camera', C.ink);
label(gSide, (SIGHT[0] + SIGHT[1]) / 2, SIDE.ground + 44, 'junction', C.grey, 'middle');

/* small vehicles cross the junction under the camera, clipped to the stretch it sees */
const SMALL = { w: 26, h: 12, speed: 110 };              // a vehicle seen from the side; speed in world units per second
el(el(svg, 'clipPath', { id: 'detect-ground' }), 'rect', { x: SIGHT[0] - 40, y: SIDE.ground - SMALL.h - 4, width: SIGHT[1] - SIGHT[0] + 80, height: SMALL.h + 4 });
const gTraffic = el(gSide, 'g', { 'clip-path': 'url(#detect-ground)' });
const movers = [0, .25, .5, .75].map(phase => ({ phase, r: el(gTraffic, 'rect', { y: SIDE.ground - SMALL.h - 1, width: SMALL.w, height: SMALL.h, rx: 2, fill: '#fff', stroke: C.ink, 'stroke-width': 2 }) }));

/* the footage: road pixels, vehicles as blocks of coarse pixels, and the pixel grid over all of it */
const SHADE = [[C.grey, C.ink, C.grey], [C.bar, C.ink, C.grey]];       // a horizontal vehicle, row by row
const isRoad = (c, r) => (r >= ROAD.r0 && r < ROAD.r1) || (c >= ROAD.c0 && c < ROAD.c1);
const carAt = (c, r) => {
  for (const [cc, rr, h] of CARS) {
    const i = c - cc, j = r - rr;
    if (h && i >= 0 && i < 3 && j >= 0 && j < 2) return SHADE[j][i];
    if (!h && i >= 0 && i < 2 && j >= 0 && j < 3) return SHADE[i][j];
  }
  return null;
};
const coarse = (c, r) => carAt(c, r) || (isRoad(c, r) ? C.pale : null);
function pixels(p, c0, r0, cols, rows) {
  for (let r = r0; r < r0 + rows; r++) for (let c = c0; c < c0 + cols; c++) {
    const fill = coarse(c, r);
    if (fill) { const [x, y] = cell(c, r); el(p, 'rect', { x, y, width: FOOT.px, height: FOOT.px, fill }); }
  }
}
const gFoot = group('detect-footage');
pixels(gFoot, 0, 0, FOOT.cols, FOOT.rows);
grid(gFoot, FOOT.x, FOOT.y, FOOT.cols, FOOT.rows, FOOT.px, .8);
el(gFoot, 'rect', { x: FOOT.x, y: FOOT.y, width: FOOT.w, height: FOOT.h, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
label(gFoot, FOOT.x, FOOT.y - LABEL_GAP, 'camera footage', C.ink);
const regionMark = corners(svg, REG.x - 6, REG.y - 6, REG.x + REG.w + 6, REG.y + REG.h + 6, C.cobalt, 14);
const gFootBoxes = group('detect-footBoxes');
const footBoxes = CARS.map(([c, r, h]) => {
  const [x, y] = cell(c, r), w = (h ? 3 : 2) * FOOT.px, hh = (h ? 2 : 3) * FOOT.px, q = BR.foot.pad;
  const box = corners(gFootBoxes, x - q, y - q, x + w + q, y + hh + q, C.teal, BR.foot.tick);
  box.setAttribute('stroke-width', 1.5);
  return box;
});

/* the region's own pixels and grid, which travel to the enlarged view and grow; the grid's stroke is set so it
   reads at the enlarged scale */
const gCrop = group('detect-crop');
el(gCrop, 'rect', { x: REG.x, y: REG.y, width: REG.w, height: REG.h, fill: '#fff' });
pixels(gCrop, REG.c, REG.r, REG.cols, REG.rows);
grid(gCrop, REG.x, REG.y, REG.cols, REG.rows, FOOT.px, 1.5 / S);
el(gCrop, 'rect', { x: REG.x, y: REG.y, width: REG.w, height: REG.h, fill: 'none', stroke: C.cobalt, 'stroke-width': 2 / S });
const CROP_FROM = 'translate(0 0) scale(1)';
const CROP_TO = `translate(${ZOOM.x - REG.x * S} ${ZOOM.y - REG.y * S}) scale(${S})`;

/* the same region after super-resolution: every coarse pixel becomes SUB x SUB fine ones that draw the
   road's edges, its lane line and each vehicle's outline and windows; a sweep reveals it */
const CAR_FINE = [
  '-##########-',
  '#..........#',
  '#.gg....ggg#',
  '#.gg....ggg#',
  '#.gg....ggg#',
  '#.gg....ggg#',
  '#..........#',
  '-##########-',
];
const FINE_FILL = { '#': C.ink, '-': C.bar, g: C.grey, '.': '#fff' };
const fineAt = (fx, fy) => {
  const r = REG.r + Math.floor(fy / SUB);
  for (const [cc, rr, h] of CARS) {
    if (!h) continue;
    const i = fx - (cc - REG.c) * SUB, j = fy - (rr - REG.r) * SUB;
    if (i >= 0 && i < 3 * SUB && j >= 0 && j < 2 * SUB) return FINE_FILL[CAR_FINE[j][i]];
  }
  if (r < ROAD.r0 || r >= ROAD.r1) return null;
  const top = (ROAD.r0 - REG.r) * SUB, bottom = (ROAD.r1 - REG.r) * SUB - 1, lane = (LANE_SPLIT - REG.r) * SUB - 1;
  if (fy === top || fy === bottom) return C.bar;
  if (fy === lane && fx % 6 < 3) return C.rule;
  return C.pale;
};
el(el(svg, 'clipPath', { id: 'detect-sweep' }), 'rect', { id: 'detect-sweepRect', x: ZOOM.x, y: ZOOM.y, width: 0, height: ZOOM.h });
const gFine = el(svg, 'g', { id: 'detect-fine', 'clip-path': 'url(#detect-sweep)' });
el(gFine, 'rect', { x: ZOOM.x, y: ZOOM.y, width: ZOOM.w, height: ZOOM.h, fill: '#fff' });
for (let fy = 0; fy < REG.rows * SUB; fy++) for (let fx = 0; fx < REG.cols * SUB; fx++) {
  const fill = fineAt(fx, fy);
  if (fill && fill !== '#fff') el(gFine, 'rect', { x: ZOOM.x + fx * FINE, y: ZOOM.y + fy * FINE, width: FINE, height: FINE, fill });
}
grid(gFine, ZOOM.x, ZOOM.y, REG.cols * SUB, REG.rows * SUB, FINE, .8);
const scan = el(svg, 'g', { id: 'detect-scan' });
line(scan, 0, ZOOM.y, 0, ZOOM_BOTTOM + 10, C.cobalt, 3);          // the head hangs below the region, clear of its label
el(scan, 'path', { d: `M-8,${ZOOM_BOTTOM + SCAN_HEAD} L8,${ZOOM_BOTTOM + SCAN_HEAD} L0,${ZOOM_BOTTOM + 10} Z`, fill: C.cobalt });
const gZoomFrame = group('detect-zoomFrame');
el(gZoomFrame, 'rect', { x: ZOOM.x, y: ZOOM.y, width: ZOOM.w, height: ZOOM.h, fill: 'none', stroke: C.cobalt, 'stroke-width': 2 });
const stage = label(gZoomFrame, ZOOM.x, ZOOM.y - LABEL_GAP, '', C.grey);
const gZoomBoxes = group('detect-zoomBoxes');
const zoomBoxes = CARS.filter(([c, r, h]) => h && c >= REG.c && c + 3 <= REG.c + REG.cols && r >= REG.r && r + 2 <= REG.r + REG.rows).map(([c, r]) => {
  const x = ZOOM.x + (c - REG.c) * SUB * FINE, y = ZOOM.y + (r - REG.r) * SUB * FINE, q = BR.zoom.pad;
  return corners(gZoomBoxes, x - q, y - q, x + 3 * SUB * FINE + q, y + 2 * SUB * FINE + q, C.teal, BR.zoom.tick);
});

/* ---------- the detector overview ---------- */
const gTitles = group('detect-titles');
label(gTitles, GX, TITLE.top, 'Detectron2', C.violet, 'start', BIG, BOLD);
label(gTitles, RIGHT, TITLE.bot, 'modified for small vehicles', C.orange, 'end', BIG, BOLD);

/* wires in the order Detectron2 passes data: the backbone's features feed both the anchors and the semantic head,
   and the proposals pass under the semantic head to the ROI heads */
const gWires = group('detect-wires');
gWires.dataset.bleed = '';
const wire = pts => {
  el(gWires, 'path', { d: 'M' + pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: C.violet, 'stroke-width': 3, 'stroke-linejoin': 'round', 'marker-end': 'url(#ahV)' });
  return polyline(pts);
};
const MID = COLX.map(x => x + P.w / 2), UNDER = Y2 + P.h / 2 + WIRE.under;
const WIRES = {
  frame: wire([[WIRE.out, ZOOM_BOTTOM], [WIRE.out, Y1], [COLX[0], Y1]]),
  features: wire([[COLX[0] + P.w, Y1], [COLX[1], Y1]]),
  levels: wire([[COLX[1] + P.w, Y1], [COLX[2], Y1]]),
  anchors: wire([[MID[2], Y1 + P.h / 2], [MID[2], Y2 - P.h / 2]]),
  semantic: wire([[MID[1], Y1 + P.h / 2], [MID[1], Y2 - P.h / 2]]),
  proposals: wire([[MID[2], Y2 + P.h / 2], [MID[2], UNDER], [MID[0], UNDER], [MID[0], Y2 + P.h / 2]]),
  detections: wire([[COLX[0], Y2], [WIRE.back, Y2], [WIRE.back, ZOOM_BOTTOM]]),
};

const panels = stagePanels(group, 'detect', STAGES);
const [s1, s2, s3, s4, s5, s6] = STAGES;
const [p1, p2, p3, p4, p5, p6] = panels;
const rowText = (parent, s, y, left, right, fillL, fillR, extra = {}) => [label(parent, s.bx, y, left, fillL), label(parent, s.bx + BW, y, right, fillR, 'end', FS, extra)];
const rule = (p, s, y) => line(p.body, s.bx, y, s.bx + BW, y, C.rule, 1.5);
/* a line through a right-aligned default value that the modified value replaces */
const strike = (parent, s, y, text, from = s.bx + BW - text.length * CH) => line(parent, from - 4, y - 10, from + text.length * CH + 4, y - 10, C.grey, 2);
const arrow = (a, b) => `${a} → ${b}`;

/* ---------- 01 input: the size limits of the resize, drawn to scale over a grid of equal pixel blocks ---------- */
const IMG = { k: 300 / INPUT.longest[1], base: s1.by + 176, block: 120 };
const imgBox = (w, h) => ({ x: s1.bx, y: IMG.base - h * IMG.k, width: w * IMG.k, height: h * IMG.k });
const FULL = imgBox(INPUT.longest[1], INPUT.shortest[1]), DEFAULT_BOX = imgBox(INPUT.longest[0], INPUT.shortest[0]);
const inputClip = el(el(svg, 'clipPath', { id: 'detect-input-area' }), 'rect', DEFAULT_BOX);
const gBlocks = el(p1.body, 'g', { 'clip-path': 'url(#detect-input-area)' });
el(gBlocks, 'rect', Object.assign({ fill: C.pale }, FULL));
for (let x = IMG.block; x < INPUT.longest[1]; x += IMG.block) line(gBlocks, s1.bx + x * IMG.k, FULL.y, s1.bx + x * IMG.k, IMG.base, C.rule, 1);
for (let y = IMG.block; y < INPUT.shortest[1]; y += IMG.block) line(gBlocks, s1.bx, IMG.base - y * IMG.k, s1.bx + FULL.width, IMG.base - y * IMG.k, C.rule, 1);
el(p1.body, 'rect', Object.assign({ fill: 'none', stroke: C.grey, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, DEFAULT_BOX));
const inputEdge = el(p1.body, 'rect', Object.assign({ fill: 'none', stroke: C.ink, 'stroke-width': 2.5 }, DEFAULT_BOX));
label(p1.txt, s1.bx + BW, s1.by + 40, 'pixels', C.grey, 'end');
const pixelText = label(p1.txt, s1.bx + BW, s1.by + 84, '', C.ink, 'end', FS, BOLD);
const [, shortestText] = rowText(p1.txt, s1, s1.by + 222, 'shortest edge', '', C.grey, C.ink, BOLD);
const [, longestText] = rowText(p1.txt, s1, s1.by + 266, 'longest edge', '', C.grey, C.ink, BOLD);
rule(p1, s1, s1.by + 284);
const [, testText] = rowText(p1.txt, s1, s1.by + 326, 'test resize', '', C.grey, C.ink, BOLD);
const [, flipText] = rowText(p1.txt, s1, s1.by + 370, 'flip', '', C.grey, C.ink, BOLD);
const S1 = { u: 0, test: 0, flip: 0 };
function renderInput() {
  const w = lerp(INPUT.longest, S1.u), h = lerp(INPUT.shortest, S1.u), box = imgBox(w, h), grown = S1.u > 0;
  for (const r of [inputClip, inputEdge]) for (const k in box) r.setAttribute(k, box[k]);
  inputEdge.setAttribute('stroke', grown ? C.orange : C.ink);
  const set = (text, changed, was, now) => { text.textContent = changed ? arrow(was, now) : String(was); text.setAttribute('fill', changed ? C.orange : C.ink); };
  set(shortestText, grown, INPUT.shortest[0], Math.round(h));
  set(longestText, grown, INPUT.longest[0], Math.round(w));
  set(testText, S1.test, INPUT.test, 'off');
  set(flipText, S1.flip, INPUT.flip, 'none');
  pixelText.textContent = `${(w * h / 1e6).toFixed(2)} MP`;
  pixelText.setAttribute('fill', grown ? C.orange : C.ink);
}

/* ---------- 02 backbone: the pyramid's five levels at their strides, each a stack of sheets of channels ---------- */
const SHEET = 128;                                             // channels one drawn sheet stands for
const SHEETS = FPN.channels.map(c => c / SHEET);
const PYR = { cell: 8, cells: [16, 8, 4, 2, 1], left: [0, 172, 276, 352, 420], base: s2.by + 168, step: 4 };
if (PYR.left[4] + PYR.cells[4] * PYR.cell + (SHEETS[1] - 1) * PYR.step > BW) throw new Error('Detect pyramid is wider than its panel');
const sheets = Array.from({ length: SHEETS[1] }, () => []);    // sheets[j]: the j-th sheet of every level
const levels = FPN.levels.map((name, i) => {
  const side = PYR.cells[i] * PYR.cell, x = s2.bx + PYR.left[i], y = PYR.base - side, g = el(p2.body, 'g', {});
  for (let j = SHEETS[1] - 1; j >= 0; j--) sheets[j].push(el(g, 'rect', { x: x + j * PYR.step, y: y - j * PYR.step, width: side, height: side, fill: '#fff', stroke: j < SHEETS[0] ? C.ink : C.orange, 'stroke-width': 1.5 }));
  for (let c = 1; c < PYR.cells[i]; c++) {
    line(g, x + c * PYR.cell, y, x + c * PYR.cell, y + side, C.rule, .8);
    line(g, x, y + c * PYR.cell, x + side, y + c * PYR.cell, C.rule, .8);
  }
  label(p2.txt, x + side / 2, s2.by + 206, name, C.ink, 'middle');
  return g;
});
rowText(p2.txt, s2, s2.by + 252, 'stride', FPN.strides.join(' '), C.grey, C.ink);
rule(p2, s2, s2.by + 270);
const [, channelText] = rowText(p2.txt, s2, s2.by + 312, 'channels', '', C.grey, C.ink, BOLD);
rowText(p2.txt, s2, s2.by + 356, 'each sheet', `${SHEET} channels`, C.grey, C.grey);
const S2 = { u: 0 };
function renderPyramid() {
  const n = Math.round(lerp(SHEETS, S2.u)), widened = n > SHEETS[0];
  sheets.forEach((level, j) => level.forEach(r => show(r, j < n)));
  channelText.textContent = widened ? arrow(FPN.channels[0], n * SHEET) : String(FPN.channels[0]);
  channelText.setAttribute('fill', widened ? C.orange : C.ink);
}

/* ---------- 03 anchor generator: the anchors at one location around a vehicle, at a scale the bar reads out ---------- */
const AN = { cx: s3.bx + 84, cy: s3.by + 86, k: [0.3, 2], vehicle: [30, 14], side: s3.bx + 200, bar: s3.by + 150, barPx: 100, ratioOf: 45 };
if (!ANCHOR.sizes[1].includes(AN.ratioOf)) throw new Error('Detect aspect ratios are drawn on a size the repository does not set');
const [SIZES_DEFAULT, SIZES_MODIFIED] = ANCHOR.sizes, [RATIOS_DEFAULT, RATIOS_MODIFIED] = ANCHOR.ratios;
const centred = (node, w, h) => { node.setAttribute('x', AN.cx - w / 2); node.setAttribute('y', AN.cy - h / 2); node.setAttribute('width', w); node.setAttribute('height', h); };
const sizeSquares = SIZES_DEFAULT.map(() => el(p3.body, 'rect', { fill: 'none', 'stroke-width': 2 }));
/* an anchor of size s and aspect ratio a keeps the area s * s, with height over width equal to a */
const ratioBox = (a, color) => {
  const box = el(p3.body, 'rect', { fill: 'none', stroke: color, 'stroke-width': 2 }), w = AN.ratioOf * AN.k[1] / Math.sqrt(a);
  centred(box, w, a * w);
  return box;
};
const defaultRatioBoxes = RATIOS_DEFAULT.map(a => ratioBox(a, C.grey)), modifiedRatioBoxes = RATIOS_MODIFIED.map(a => ratioBox(a, C.orange));
const anchorVehicle = el(p3.body, 'rect', { rx: 2, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
const scaleBar = el(p3.body, 'path', { d: '', fill: 'none', stroke: C.ink, 'stroke-width': 2 });
label(p3.txt, AN.side, s3.by + 40, 'per location', C.grey);
const perLocation = label(p3.txt, AN.side, s3.by + 84, '', C.ink, 'start', FS, BOLD);
label(p3.txt, AN.side, AN.bar - 16, `${AN.barPx} px`, C.grey);
const anchorRow = (y, name, was, now) => {
  const text = v => v.join(' ');
  const [, wasText] = rowText(p3.txt, s3, y, name, text(was), C.grey, C.ink);
  return { wasText, cut: strike(p3.txt, s3, y, text(was)), nowText: label(p3.txt, s3.bx + BW, y + 44, text(now), C.orange, 'end', FS, BOLD) };
};
const sizeRow = anchorRow(s3.by + 214, 'sizes', SIZES_DEFAULT, SIZES_MODIFIED);
const ratioRow = anchorRow(s3.by + 302, 'aspect ratios', RATIOS_DEFAULT, RATIOS_MODIFIED);
/* m morphs the default sizes into the modified ones, z enlarges the drawing, r brings in the aspect ratios:
   0 to 1 the default three, 1 to 2 the modified six */
const A3 = { m: 0, z: 0, r: 0 };
function renderAnchors() {
  const k = AN.k[0] * (AN.k[1] / AN.k[0]) ** A3.z, resized = A3.m >= 1, reshaped = A3.r >= 2;
  sizeSquares.forEach((sq, i) => {
    const kept = i < SIZES_MODIFIED.length, side = (kept ? lerp([SIZES_DEFAULT[i], SIZES_MODIFIED[i]], A3.m) : SIZES_DEFAULT[i]) * k;
    centred(sq, side, side);
    sq.setAttribute('stroke', resized ? C.orange : C.grey);
    sq.setAttribute('opacity', (kept ? 1 : 1 - A3.m) * (1 - .75 * clamp(A3.r)));
  });
  centred(anchorVehicle, AN.vehicle[0] * k, AN.vehicle[1] * k);
  scaleBar.setAttribute('d', `M${AN.side},${AN.bar - 6} V${AN.bar + 6} M${AN.side},${AN.bar} H${AN.side + AN.barPx * k} M${AN.side + AN.barPx * k},${AN.bar - 6} V${AN.bar + 6}`);
  defaultRatioBoxes.forEach(b => b.setAttribute('opacity', reshaped ? 0 : clamp(A3.r)));
  const drawn = Math.round(clamp(A3.r - 1) * RATIOS_MODIFIED.length);
  modifiedRatioBoxes.forEach((b, j) => show(b, j < drawn));
  for (const [row, changed] of [[sizeRow, resized], [ratioRow, reshaped]]) {
    row.wasText.setAttribute('fill', changed ? C.grey : C.ink);
    show(row.cut, changed); show(row.nowText, changed);
  }
  const sizes = (resized ? SIZES_MODIFIED : SIZES_DEFAULT).length, ratios = (reshaped ? RATIOS_MODIFIED : RATIOS_DEFAULT).length;
  perLocation.textContent = `${sizes} × ${ratios} = ${sizes * ratios}`;
  perLocation.setAttribute('fill', resized ? C.orange : C.ink);
}

/* ---------- 04 proposal generator: the objectness loss against the probability given to the true class ---------- */
const PLOT = { x0: s4.bx + 12, x1: s4.bx + BW - 12, y0: s4.by + 166, y1: s4.by + 14, from: 0.05, steps: 76, legend: s4.bx + 190 };
const crossEntropy = p => -Math.log(p), focal = p => (1 - p) ** FOCAL_GAMMA * crossEntropy(p);
const LOSS_TOP = crossEntropy(PLOT.from);
const plotX = p => PLOT.x0 + p * (PLOT.x1 - PLOT.x0), plotY = v => PLOT.y0 - v / LOSS_TOP * (PLOT.y0 - PLOT.y1);
const samples = f => Array.from({ length: PLOT.steps + 1 }, (_, i) => { const p = PLOT.from + (1 - PLOT.from) * i / PLOT.steps; return `${plotX(p).toFixed(1)},${plotY(f(p)).toFixed(1)}`; });
const between = el(p4.body, 'path', { d: `M${samples(crossEntropy).join(' L')} L${samples(focal).reverse().join(' L')} Z`, fill: C.orange, 'fill-opacity': .14 });
line(p4.body, PLOT.x0, PLOT.y0, PLOT.x0, PLOT.y1, C.ink, 1.5);
line(p4.body, PLOT.x0, PLOT.y0, PLOT.x1, PLOT.y0, C.ink, 1.5, { 'marker-end': 'url(#ah)' });
const entropyCurve = el(p4.body, 'path', { d: `M${samples(crossEntropy).join(' L')}`, fill: 'none', stroke: C.ink, 'stroke-width': 2.5 });
const focalCurve = el(p4.body, 'path', { d: `M${samples(focal).join(' L')}`, fill: 'none', stroke: C.orange, 'stroke-width': 3, pathLength: 1, 'stroke-dasharray': 1 });
const legend = (y, name, color) => {
  const g = el(p4.txt, 'g', {});
  line(g, PLOT.legend, y - 10, PLOT.legend + 24, y - 10, color, 3);
  return { g, text: label(g, PLOT.legend + 34, y, name, color) };
};
const entropyKey = legend(s4.by + 44, 'cross-entropy', C.ink), focalKey = legend(s4.by + 88, 'focal', C.orange);
/* the probe marks one probability: the line between its two dots is the loss the focal term removes there */
const probe = el(p4.body, 'g', {});
const probeLine = line(probe, 0, 0, 0, 0, C.orange, 2, { 'stroke-dasharray': '4 4' });
const probeDots = [[crossEntropy, C.ink], [focal, C.orange]].map(([f, color]) => ({ f, dot: el(probe, 'circle', { r: 6, fill: '#fff', stroke: color, 'stroke-width': 3 }) }));
label(p4.txt, s4.bx + BW / 2, s4.by + 208, 'true-class probability', C.grey, 'middle');
rule(p4, s4, s4.by + 226);
label(p4.txt, s4.bx, s4.by + 264, 'objectness loss', C.grey);
const LOSS_DEFAULT = 'binary cross-entropy';
const lossDefault = label(p4.txt, s4.bx, s4.by + 308, LOSS_DEFAULT, C.ink);
const lossCut = strike(p4.txt, s4, s4.by + 308, LOSS_DEFAULT, s4.bx);
const lossModified = el(p4.txt, 'g', {});
rowText(lossModified, s4, s4.by + 352, 'sigmoid focal loss', `γ = ${FOCAL_GAMMA}`, C.orange, C.orange, BOLD)[0].setAttribute('font-weight', 600);
const PROBE = { from: 0.12, to: 0.9, rest: 0.3 };
const L4 = { focal: 0, p: PROBE.from };
function renderLoss() {
  const x = plotX(L4.p);
  probeLine.setAttribute('x1', x); probeLine.setAttribute('x2', x);
  probeLine.setAttribute('y1', plotY(crossEntropy(L4.p))); probeLine.setAttribute('y2', plotY(focal(L4.p)));
  for (const { f, dot } of probeDots) { dot.setAttribute('cx', x); dot.setAttribute('cy', plotY(f(L4.p))); }
  for (const node of [entropyCurve, entropyKey.g.firstChild]) node.setAttribute('stroke', L4.focal ? C.grey : C.ink);
  for (const node of [entropyKey.text, lossDefault]) node.setAttribute('fill', L4.focal ? C.grey : C.ink);
  show(lossCut, L4.focal); show(lossModified, L4.focal);
}

/* ---------- 05 semantic head: one image patch predicted at the default stride and at the modified one ---------- */
/* the vehicle lies at an angle to the pixel grid, in patch pixels: centre, length, width, corner radius and turn */
const SEG = { px: 32, k: 6, top: s5.by + 8, gap: 40, vehicle: { cx: 16, cy: 16, l: 21, w: 10, r: 3, turn: 24 } };
const SEG_SIDE = SEG.px * SEG.k;
const SEG_X = [0, 1].map(i => s5.bx + (BW - 2 * SEG_SIDE - SEG.gap) / 2 + i * (SEG_SIDE + SEG.gap));
const onVehicle = (x, y) => {
  const v = SEG.vehicle, a = v.turn * Math.PI / 180, dx = x - v.cx, dy = y - v.cy;
  const along = Math.abs(dx * Math.cos(a) + dy * Math.sin(a)), across = Math.abs(dy * Math.cos(a) - dx * Math.sin(a));
  if (along > v.l / 2 || across > v.w / 2) return false;
  return Math.hypot(Math.max(0, along - (v.l / 2 - v.r)), Math.max(0, across - (v.w / 2 - v.r))) <= v.r;
};
/* a cell predicts the vehicle when its centre lies on the vehicle */
const prediction = (parent, x0, stride, color) => {
  const n = SEG.px / stride, step = stride * SEG.k, cells = [];
  el(parent, 'rect', { x: x0, y: SEG.top, width: SEG_SIDE, height: SEG_SIDE, fill: '#fff' });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (onVehicle((i + .5) * stride, (j + .5) * stride)) cells.push(el(parent, 'rect', { x: x0 + i * step, y: SEG.top + j * step, width: step, height: step, fill: color }));
  grid(parent, x0, SEG.top, n, n, step, .8);
  const v = SEG.vehicle;
  el(parent, 'rect', { x: x0 + (v.cx - v.l / 2) * SEG.k, y: SEG.top + (v.cy - v.w / 2) * SEG.k, width: v.l * SEG.k, height: v.w * SEG.k, rx: v.r * SEG.k, transform: `rotate(${v.turn} ${x0 + v.cx * SEG.k} ${SEG.top + v.cy * SEG.k})`, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
  el(parent, 'rect', { x: x0, y: SEG.top, width: SEG_SIDE, height: SEG_SIDE, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 });
  return cells;
};
prediction(p5.body, SEG_X[0], COMMON_STRIDE[0], C.bar);
const gFiner = el(p5.body, 'g', {});
const finerCells = prediction(gFiner, SEG_X[1], COMMON_STRIDE[1], C.orange);
const SEG_ROWS = SEG.top + SEG_SIDE;
label(p5.txt, SEG_X[0] + SEG_SIDE / 2, SEG_ROWS + 38, `stride ${COMMON_STRIDE[0]}`, C.ink, 'middle');
const finerLabel = label(p5.txt, SEG_X[1] + SEG_SIDE / 2, SEG_ROWS + 38, `stride ${COMMON_STRIDE[1]}`, C.orange, 'middle', FS, BOLD);
rule(p5, s5, SEG_ROWS + 58);
const [, strideText] = rowText(p5.txt, s5, SEG_ROWS + 100, 'common stride', '', C.grey, C.ink, BOLD);
const areaRow = el(p5.txt, 'g', {});
rowText(areaRow, s5, SEG_ROWS + 144, 'predictions per area', `× ${(COMMON_STRIDE[0] / COMMON_STRIDE[1]) ** 2}`, C.grey, C.orange, BOLD);
const S5 = { finer: 0 };
function renderStride() {
  strideText.textContent = S5.finer ? arrow(...COMMON_STRIDE) : String(COMMON_STRIDE[0]);
  strideText.setAttribute('fill', S5.finer ? C.orange : C.ink);
}

/* ---------- 06 ROI heads: each proposal's score against the threshold that keeps a detection ---------- */
const SCORES = [0.97, 0.31, 0.88, 0.12];
const KEPT = SCORES.filter(v => v > SCORE_THRESHOLD).length;
if (KEPT !== zoomBoxes.length) throw new Error(`Detect ROI heads keep ${KEPT} boxes, the enlarged region shows ${zoomBoxes.length}`);
const BARS = { w: BW - 5 * CH, h: 26, y: k => s6.by + 38 + 50 * k };
const BARS_END = BARS.y(SCORES.length - 1);
const scored = SCORES.map((score, k) => {
  el(p6.body, 'rect', { x: s6.bx, y: BARS.y(k) - BARS.h, width: BARS.w, height: BARS.h, fill: C.pale });
  return { score, bar: el(p6.body, 'rect', { x: s6.bx, y: BARS.y(k) - BARS.h, width: 0, height: BARS.h, fill: C.bar }), value: label(p6.txt, s6.bx + BW, BARS.y(k), '', C.ink, 'end') };
});
const thresholdLine = line(p6.body, s6.bx + SCORE_THRESHOLD * BARS.w, s6.by + 2, s6.bx + SCORE_THRESHOLD * BARS.w, BARS_END + 14, C.rose, 2.5, { 'stroke-dasharray': '7 5' });
rule(p6, s6, BARS_END + 32);
rowText(p6.txt, s6, BARS_END + 76, 'score threshold', String(SCORE_THRESHOLD), C.grey, C.rose, BOLD);
rowText(p6.txt, s6, BARS_END + 120, 'proposals', String(SCORES.length), C.grey, C.ink, BOLD);
const detectionRow = el(p6.txt, 'g', {});
rowText(detectionRow, s6, BARS_END + 164, 'detections', String(KEPT), C.grey, C.teal, BOLD);
const R6 = { u: 0, cut: 0 };
function renderScores() {
  for (const { score, bar, value } of scored) {
    const kept = score > SCORE_THRESHOLD;
    bar.setAttribute('width', score * R6.u * BARS.w);
    bar.setAttribute('fill', R6.cut ? (kept ? C.teal : C.rule) : C.bar);
    value.textContent = (score * R6.u).toFixed(2);
    value.setAttribute('fill', R6.cut && !kept ? C.grey : C.ink);
    value.setAttribute('font-weight', R6.cut && kept ? 600 : 400);
  }
}

/* a packet carries the data along a wire between stages */
const packet = el(svg, 'g', { id: 'detect-packet', color: C.violet });
el(packet, 'circle', { r: 11, fill: '#fff', stroke: 'currentColor', 'stroke-width': 3 });
el(packet, 'circle', { r: 4.5, fill: 'currentColor' });

const allTxt = panels.map(p => p.txt), allBody = panels.map(p => p.body), balloons = panels.map(p => p.balloon);
const staged = [...levels, between, focalCurve, focalKey.g, probe, gFiner, finerLabel, ...finerCells, areaRow, thresholdLine, detectionRow];

/* every moving part of the street follows one clock; each vehicle makes whole passes per loop, so the loop has no cut */
const K = { t: 0 }, LOOP = { passes: 1 };
function renderTraffic() {
  const x0 = SIGHT[0] - 40 - SMALL.w, span = SIGHT[1] - SIGHT[0] + 80 + SMALL.w;
  movers.forEach(m => m.r.setAttribute('x', x0 + ((m.phase + K.t * LOOP.passes) % 1) * span));
}
const setStage = (text, fill) => () => { stage.textContent = text; stage.setAttribute('fill', fill); };

/* ---------- the shot ---------- */
function setup({ tl }) {
  tl.set([gFoot, regionMark, gFootBoxes, gCrop, gFine, scan, gZoomFrame, gZoomBoxes, gTitles, gWires, packet, ...panels.map(p => p.g), ...allBody, ...allTxt, ...staged], { opacity: 0 }, 0)
    .set([...footBoxes, ...zoomBoxes], { opacity: 0 }, 0)
    .set([gSide, stage, ...balloons], { opacity: 1 }, 0)
    .set(gCrop, { attr: { transform: CROP_FROM } }, 0)
    .set('#detect-sweepRect', { attr: { width: 0 } }, 0)
    .set(scan, { attr: { transform: `translate(${ZOOM.x},0)` } }, 0)
    .call(setStage('low resolution', C.grey), null, 0)
    .set(S1, { u: 0, test: 0, flip: 0, onComplete: renderInput }, 0)
    .set(S2, { u: 0, onComplete: renderPyramid }, 0)
    .set(A3, { m: 0, z: 0, r: 0, onComplete: renderAnchors }, 0)
    .set(L4, { focal: 0, p: PROBE.from, onComplete: renderLoss }, 0)
    .set(S5, { finer: 0, onComplete: renderStride }, 0)
    .set(R6, { u: 0, cut: 0, onComplete: renderScores }, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  const MOVE = 1.2;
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

  beat('A traffic camera is mounted high above a junction.', () => 0);

  beat('From that height each vehicle covers only a few pixels.', t => {
    cam(t, FRAMES.footage, 1.4);
    leave(t + .8, gSide);
    enter(t + 1.0, gFoot, .8);
    return 2.0;
  });

  beat('Enlarged, a vehicle is a block of a few coarse pixels.', t => {
    enter(t, regionMark, .4);
    tl.set(gCrop, { opacity: 1 }, t + .8)
      .to(gCrop, { attr: { transform: CROP_TO }, duration: 1.6, ease: 'expo.inOut' }, t + .9);
    cam(t + .9, FRAMES.zoom, 1.6);
    enter(t + 2.5, gZoomFrame, .5);
    return 3.0;
  });

  beat('Real-ESRGAN super-resolution upscales the frame before detection.', t => {
    tl.call(setStage('super-resolution, Real-ESRGAN', C.cobalt), null, t);
    tl.set([gFine, scan], { opacity: 1 }, t + .4)
      .to('#detect-sweepRect', { attr: { width: ZOOM.w }, duration: 2.6, ease: 'power1.inOut' }, t + .4)
      .to(scan, { attr: { transform: `translate(${ZOOM.x + ZOOM.w},0)` }, duration: 2.6, ease: 'power1.inOut' }, t + .4);
    leave(t + 3.1, scan);
    return 3.4;
  });

  beat('Detectron2 and its hyperparameters are modified for small vehicles.', t => {
    enter(t, gWires, .3);
    send(t + .1, WIRES.frame, 1.6);
    // the region's label is sized for close shots, so it is gone before the camera pulls back
    leave(t + .3, stage);
    cam(t + .6, FRAMES.over, 1.6);
    tl.fromTo(panels.map(p => p.g), { opacity: 0 }, { opacity: 1, duration: .5, stagger: .12, ease: 'expo.out', immediateRender: false }, t + 1.2);
    enter(t + 1.8, gTitles, .6);
    return 2.8;
  });

  beat('Training images are resized up to 1080 by 1920 pixels in place of 800 by 1333.', t => {
    leave(t, [gTitles, ...balloons]);
    const CLOSE = 1.4;
    cam(t, FRAMES[0], CLOSE);
    enter(t + CLOSE, [allBody[0], allTxt[0]], .5);
    run(t + CLOSE + .8, S1, { u: 1 }, 2.2, renderInput, 'power1.inOut');
    return CLOSE + 3.2;
  });

  beat('Test images keep their full size, and training images are not flipped.', t => {
    flip(t + .5, S1, { test: 1 }, renderInput);
    flip(t + 1.7, S1, { flip: 1 }, renderInput);
    return 2.0;
  });

  beat('Each level of the feature pyramid network carries 1024 channels in place of 256.', t => {
    const arrive = send(t, WIRES.features);
    cam(t, FRAMES[1], MOVE);
    open(t + .4, 1);
    tl.fromTo(levels, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .4, stagger: .2, ease: 'expo.out', immediateRender: false }, arrive + .3);
    run(arrive + 1.8, S2, { u: 1 }, 2.4, renderPyramid);
    return arrive + 4.4 - t;
  });

  beat('The anchors shrink from sizes of 32 to 512 pixels to sizes of 12 to 68 pixels.', t => {
    const arrive = send(t, WIRES.levels);
    cam(t, FRAMES[2], MOVE);
    open(t + .4, 2);
    run(arrive + 1.0, A3, { m: 1 }, 1.8, renderAnchors, 'power2.inOut');
    run(arrive + 3.2, A3, { z: 1 }, 1.6, renderAnchors, 'power2.inOut');
    return arrive + 5.0 - t;
  });

  beat('Six aspect ratios from 0.4 to 2.5 replace the default three.', t => {
    run(t + .2, A3, { r: 1 }, .8, renderAnchors, 'power1.out');
    run(t + 1.6, A3, { r: 2 }, 2.0, renderAnchors);
    return 3.8;
  });

  beat('The region proposal network scores objectness with a sigmoid focal loss.', t => {
    const arrive = send(t, WIRES.anchors);
    cam(t, FRAMES[3], MOVE);
    open(t + .4, 3);
    flip(arrive + 1.2, L4, { focal: 1 }, renderLoss);
    enter(arrive + 1.2, [focalCurve, focalKey.g], .2);
    draw(arrive + 1.2, focalCurve, 1.2);
    enter(arrive + 2.2, between, .5);
    enter(arrive + 2.6, probe, .3);
    run(arrive + 2.8, L4, { p: PROBE.to }, 1.8, renderLoss, 'sine.inOut');
    run(arrive + 4.7, L4, { p: PROBE.rest }, 1.2, renderLoss, 'sine.inOut');
    return arrive + 6.0 - t;
  });

  beat('The semantic segmentation head predicts at stride 2 in place of stride 4.', t => {
    const arrive = send(t, WIRES.semantic);
    cam(t, FRAMES[4], MOVE);
    open(t + .4, 4);
    flip(arrive + 1.0, S5, { finer: 1 }, renderStride);
    enter(arrive + 1.0, [gFiner, finerLabel], .4);
    tl.to(finerCells, { opacity: 1, duration: .2, stagger: 1.6 / finerCells.length, ease: 'none' }, arrive + 1.3);
    enter(arrive + 3.0, areaRow, .4);
    return arrive + 3.5 - t;
  });

  beat('The region-of-interest heads keep the boxes that score above 0.5.', t => {
    const arrive = send(t, WIRES.proposals, 1.3);
    cam(t, FRAMES[5], MOVE);
    open(t + .4, 5);
    run(arrive + .3, R6, { u: 1 }, 1.2, renderScores, 'power2.out');
    enter(arrive + 1.6, thresholdLine, .3);
    flip(arrive + 2.1, R6, { cut: 1 }, renderScores);
    enter(arrive + 2.3, detectionRow, .4);
    return arrive + 2.8 - t;
  });

  beat('The modified detector then finds each small vehicle.', t => {
    const arrive = send(t, WIRES.detections, 1.8);
    cam(t + .2, FRAMES.zoom, 1.6);
    leave(t, regionMark);
    tl.call(setStage('detected', C.teal), null, arrive)
      .set([stage, gZoomBoxes], { opacity: 1 }, arrive)
      .to(zoomBoxes, { opacity: 1, duration: .4, ease: 'expo.out', stagger: .3 }, arrive + .1);
    return arrive + .1 + .3 * (zoomBoxes.length - 1) + .4 - t;
  });

  hold();
  beat('Across the whole low-resolution frame, small vehicles are detected reliably.', t => {
    leave(t, [gWires, ...panels.map(p => p.g)]);
    cam(t + .2, FRAMES.footage, 1.6);
    leave(t + 1.0, [gCrop, gFine, gZoomFrame, gZoomBoxes]);
    tl.set(gFootBoxes, { opacity: 1 }, t + 1.8)
      .to(footBoxes, { opacity: 1, duration: .3, ease: 'expo.out', stagger: .1 }, t + 1.8);
    return 1.8 + .1 * (footBoxes.length - 1) + .3;
  });

  beat('', t => {
    leave(t, [gFoot, gFootBoxes]);
    cam(t + .2, FRAMES.open, 1.6);
    enter(t + 1.0, gSide, .6);
    return 1.8;
  });

  const d = tl.duration();
  LOOP.passes = Math.max(1, Math.round(d * SMALL.speed / (SIGHT[1] - SIGHT[0] + 80 + SMALL.w)));
  tl.fromTo(K, { t: 0 }, { t: 1, duration: d, ease: 'none', immediateRender: false, onUpdate: renderTraffic }, 0);
}

  stage.textContent = 'low resolution';
  const film = Film.run({ svg, sub, open: FRAMES.open, setup, shots });
  renderTraffic(); renderInput(); renderPyramid(); renderAnchors(); renderLoss(); renderStride(); renderScores();
  return film;
}
