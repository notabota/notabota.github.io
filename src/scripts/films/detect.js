import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Left: the camera on its pole, seen from the side. Centre: its footage as a grid of coarse pixels.
   Right: one region of that footage enlarged into a panel of the same size, where super-resolution
   splits every coarse pixel into a finer grid. Below the panel: the detector with its tuned settings. */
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
const PANEL = { x: 760, y: FOOT.y, w: REG.w * S, h: REG.h * S };
const SUB = 4;                                       // super-resolution draws each coarse pixel as SUB x SUB finer ones
const FINE = FOOT.px * S / SUB;                      // side of a fine pixel in the panel
const LEAD = 1.5 * FOOT.px * S;                      // the sweep splits pixels this far ahead of where it resolves them
const DET = { x0: 780, x1: 1340, y0: 660, y1: 900, pad: 24, rows: [770, 818, 866], ticks: 20, tick: 6, major: 12, mark: 10 };
const TUNE = [[.25, .62], [.70, .38], [.45, .81]];   // each setting's marker before and after retuning (illustrative)
/* inside the detector: one small vehicle and three nested candidate boxes, which shrink until the smallest fits it */
const VIEW = { x: DET.x0 + 28, y: 722, w: 220, h: 160, px: 4, pad: 6, sizes: [1, 1.5, 2.1], loose: 1.5 };
const LABEL_GAP = 22;                                // from a panel's top edge up to its label's baseline
const BR = { foot: { pad: 4, tick: 7 }, panel: { pad: 14, tick: 20 } };
const SHADOW = 10;                                   // offset of the flat shadow behind each sheet
const SKYLINE = [[-770, 54, 150], [-700, 70, 230], [-610, 60, 120], [-470, 80, 190], [-370, 56, 110], [-290, 64, 260], [-210, 40, 140]];   // [x, width, height]
const ROOFS = [[2, 2, 7, 4], [11, 3, 5, 7], [27, 2, 8, 5], [38, 4, 8, 6], [3, 21, 9, 5], [13, 23, 3, 5], [28, 21, 6, 7], [37, 22, 9, 4]];   // [column, row, columns, rows]

const FRAMES = {
  open: frame(SIDE.x0, SIDE.top - 70, SIDE.x1, SIDE.ground + 50, 40),
  footage: frame(FOOT.x, FOOT.y - LABEL_GAP - FS, FOOT.x + FOOT.w, FOOT.y + FOOT.h),
  panel: frame(PANEL.x, PANEL.y - LABEL_GAP - FS, PANEL.x + PANEL.w, PANEL.y + PANEL.h, 40),
  detector: frame(DET.x0, DET.y0 - 20, DET.x1 + SHADOW, DET.y1 + SHADOW, DET.pad),
};
/* the detector shot must leave the panel wholly out of frame */
if (+FRAMES.detector.split(' ')[1] <= PANEL.y + PANEL.h) throw new Error(`Detector frame ${FRAMES.detector} reaches the panel above it`);

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const brackets = (p, x0, y0, x1, y1, L, w = 2) => el(p, 'path', { d: `M${x0},${y0 + L} V${y0} H${x0 + L} M${x1 - L},${y0} H${x1} V${y0 + L} M${x1},${y1 - L} V${y1} H${x1 - L} M${x0 + L},${y1} H${x0} V${y1 - L}`, fill: 'none', stroke: C.teal, 'stroke-width': w });
const grid = (p, x, y, cols, rows, step, w) => {
  for (let i = 0; i <= cols; i++) line(p, x + i * step, y, x + i * step, y + rows * step, C.rule, w);
  for (let j = 0; j <= rows; j++) line(p, x, y + j * step, x + cols * step, y + j * step, C.rule, w);
};

/* the camera on its pole, with a height scale of fine ticks */
const gSide = group('detect-side');
for (const [x, w, h] of SKYLINE) {
  el(gSide, 'rect', { x, y: SIDE.ground - h, width: w, height: h, fill: '#fff', stroke: C.rule, 'stroke-width': 1.5 });
  for (let y = SIDE.ground - h + 22; y < SIDE.ground - 12; y += 22) line(gSide, x + 8, y, x + w - 8, y, C.pale, 6);
}
const camAt = [SIDE.pole + SIDE.arm, SIDE.top + 14];
const tilt = CAMBODY.tilt * Math.PI / 180, lensR = CAMBODY.l - 10 + 6;
const LENS = [camAt[0] + lensR * Math.cos(tilt), camAt[1] + lensR * Math.sin(tilt)];
el(gSide, 'path', { d: `M${LENS[0]},${LENS[1]} L${SIGHT[0]},${SIDE.ground} H${SIGHT[1]} Z`, fill: C.cobalt, 'fill-opacity': .07 });
for (let x = SIDE.x0 + 12; x <= SIDE.x1; x += 16) line(gSide, x, SIDE.ground, x - 10, SIDE.ground + 10, C.rule, 1.2);
line(gSide, SIDE.x0, SIDE.ground, SIDE.x1, SIDE.ground, C.ink, 2);
line(gSide, SIGHT[0], SIDE.ground, SIGHT[1], SIDE.ground, C.ink, 4);
el(gSide, 'rect', { x: SIDE.pole - 12, y: SIDE.ground - 10, width: 30, height: 10, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
line(gSide, SIDE.pole, SIDE.ground - 10, SIDE.pole, SIDE.top, C.ink, 3);
line(gSide, SIDE.pole + 6, SIDE.ground - 10, SIDE.pole + 6, SIDE.top + 12, C.ink, 1);
for (let k = 1, y = SIDE.ground - SIDE.tick; y > SIDE.top + 10; k++, y -= SIDE.tick) line(gSide, SIDE.pole - 3, y, SIDE.pole - (k % 5 ? 11 : 20), y, C.ink, 1.2);
line(gSide, SIDE.pole, SIDE.top, SIDE.pole + SIDE.arm, SIDE.top, C.ink, 3);
const gBody = el(gSide, 'g', { transform: `rotate(${CAMBODY.tilt} ${camAt[0]} ${camAt[1]})` });
el(gBody, 'rect', { x: camAt[0] - 10, y: camAt[1] - CAMBODY.w / 2, width: CAMBODY.l, height: CAMBODY.w, rx: 3, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gBody, 'rect', { x: camAt[0] - 5, y: camAt[1] - CAMBODY.w / 2 + 5, width: CAMBODY.l - 10, height: CAMBODY.w - 10, rx: 2, fill: C.pale, stroke: C.ink, 'stroke-width': 1 });
line(gBody, camAt[0] - 14, camAt[1] - CAMBODY.w / 2 - 5, camAt[0] + CAMBODY.l + 2, camAt[1] - CAMBODY.w / 2 - 5, C.ink, 2.5, { 'stroke-linecap': 'round' });
el(gSide, 'circle', { cx: LENS[0], cy: LENS[1], r: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gSide, 'circle', { cx: LENS[0], cy: LENS[1], r: 2, fill: C.cobalt });
for (const gx of SIGHT) line(gSide, LENS[0] + 6 * (gx - LENS[0]) / Math.hypot(gx - LENS[0], SIDE.ground - LENS[1]), LENS[1] + 6 * (SIDE.ground - LENS[1]) / Math.hypot(gx - LENS[0], SIDE.ground - LENS[1]), gx, SIDE.ground - 2, C.grey, 1.5, { 'stroke-dasharray': '6 6' });
label(gSide, SIDE.pole - 20, SIDE.top - 34, 'traffic camera', C.ink);
label(gSide, (SIGHT[0] + SIGHT[1]) / 2, SIDE.ground + 44, 'junction', C.grey, 'middle');

/* small vehicles cross the junction under the camera, clipped to the stretch it sees */
const SMALL = { w: 26, h: 15, speed: 110 };              // a vehicle seen from the side; speed in world units per second
el(el(svg, 'clipPath', { id: 'detect-ground' }), 'rect', { x: SIGHT[0] - 40, y: SIDE.ground - SMALL.h - 4, width: SIGHT[1] - SIGHT[0] + 80, height: SMALL.h + 2 });
const gTraffic = el(gSide, 'g', { 'clip-path': 'url(#detect-ground)' });
const movers = [0, .25, .5, .75].map(phase => {
  const g = el(gTraffic, 'g', {});
  el(g, 'path', { d: 'M5,-9 L8,-14 H18 L21,-9', fill: C.pale, stroke: C.ink, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
  el(g, 'rect', { x: 0, y: -9, width: SMALL.w, height: 6, rx: 2, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
  for (const x of [6, 20]) el(g, 'circle', { cx: x, cy: -2.5, r: 2.5, fill: C.ink });
  return { phase, g };
});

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
const sheet = (p, x, y, w, h) => {
  el(p, 'rect', { x: x + SHADOW, y: y + SHADOW, width: w, height: h, fill: C.pale });
  el(p, 'rect', { x, y, width: w, height: h, fill: '#fff' });
};
const gFoot = group('detect-footage');
sheet(gFoot, FOOT.x, FOOT.y, FOOT.w, FOOT.h);
for (const [c, r, cols, rows] of ROOFS) { const [x, y] = cell(c, r); el(gFoot, 'rect', { x, y, width: cols * FOOT.px, height: rows * FOOT.px, fill: C.rule, 'fill-opacity': .3 }); }
for (let r = 0; r <= FOOT.rows; r += 2) line(gFoot, FOOT.x - (r % 10 ? 5 : 10), FOOT.y + r * FOOT.px, FOOT.x, FOOT.y + r * FOOT.px, C.ink, 1.2);
pixels(gFoot, 0, 0, FOOT.cols, FOOT.rows);
grid(gFoot, FOOT.x, FOOT.y, FOOT.cols, FOOT.rows, FOOT.px, .8);
el(gFoot, 'rect', { x: FOOT.x, y: FOOT.y, width: FOOT.w, height: FOOT.h, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
label(gFoot, FOOT.x, FOOT.y - LABEL_GAP, 'camera footage', C.ink);
const regionMark = brackets(svg, REG.x - 6, REG.y - 6, REG.x + REG.w + 6, REG.y + REG.h + 6, 14);
regionMark.setAttribute('stroke', C.cobalt);
const gFootBoxes = group('detect-footBoxes');
const footBoxes = CARS.map(([c, r, h]) => {
  const [x, y] = cell(c, r), w = (h ? 3 : 2) * FOOT.px, hh = (h ? 2 : 3) * FOOT.px, q = BR.foot.pad;
  return brackets(gFootBoxes, x - q, y - q, x + w + q, y + hh + q, BR.foot.tick, 1.5);
});
/* the detector's pass over the whole frame: each vehicle is marked as the line clears it */
const pass = group('detect-pass');
line(pass, 0, FOOT.y, 0, FOOT.y + FOOT.h, C.teal, 2.5);

/* the region's own pixels and grid, which travel to the panel and grow; the grid's stroke is set so it
   reads at the panel's scale */
const gPanelBack = group('detect-panelBack');
sheet(gPanelBack, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
for (let r = 0; r <= REG.rows; r++) line(gPanelBack, PANEL.x - 12, PANEL.y + r * FOOT.px * S, PANEL.x, PANEL.y + r * FOOT.px * S, C.ink, 1.2);
const gCrop = group('detect-crop');
el(gCrop, 'rect', { x: REG.x, y: REG.y, width: REG.w, height: REG.h, fill: '#fff' });
pixels(gCrop, REG.c, REG.r, REG.cols, REG.rows);
grid(gCrop, REG.x, REG.y, REG.cols, REG.rows, FOOT.px, 1.5 / S);
el(gCrop, 'rect', { x: REG.x, y: REG.y, width: REG.w, height: REG.h, fill: 'none', stroke: C.cobalt, 'stroke-width': 2 / S });
const CROP_FROM = 'translate(0 0) scale(1)';
const CROP_TO = `translate(${PANEL.x - REG.x * S} ${PANEL.y - REG.y * S}) scale(${S})`;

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
/* The sweep works in two steps. Its leading edge splits every coarse pixel into the fine grid; LEAD behind,
   its trailing edge gives the fine pixels their values. Each step is a clip rectangle whose right edge
   travels with the scan, so the three share one motion. */
const REVEAL = { w: PANEL.w + LEAD + 12, from: PANEL.x - LEAD, to: PANEL.x + PANEL.w };
const reveal = (id, h) => el(el(svg, 'clipPath', { id }), 'rect', { y: PANEL.y, width: REVEAL.w, height: h });
const splitRect = reveal('detect-split', PANEL.h), sweepRect = reveal('detect-sweep', PANEL.h);
el(el(svg, 'clipPath', { id: 'detect-scanArea' }), 'rect', { x: PANEL.x - 2, y: PANEL.y, width: PANEL.w + 4, height: PANEL.h + 24 });
const gSplit = el(svg, 'g', { id: 'detect-splitGrid', 'clip-path': 'url(#detect-split)' });
grid(gSplit, PANEL.x, PANEL.y, REG.cols * SUB, REG.rows * SUB, FINE, .8);
const gFine = el(svg, 'g', { id: 'detect-fine', 'clip-path': 'url(#detect-sweep)' });
el(gFine, 'rect', { x: PANEL.x, y: PANEL.y, width: PANEL.w, height: PANEL.h, fill: '#fff' });
for (let fy = 0; fy < REG.rows * SUB; fy++) for (let fx = 0; fx < REG.cols * SUB; fx++) {
  const fill = fineAt(fx, fy);
  if (fill && fill !== '#fff') el(gFine, 'rect', { x: PANEL.x + fx * FINE, y: PANEL.y + fy * FINE, width: FINE, height: FINE, fill });
}
grid(gFine, PANEL.x, PANEL.y, REG.cols * SUB, REG.rows * SUB, FINE, .8);
for (let k = 0; k <= REG.rows * SUB; k++) if (k % SUB) line(gFine, PANEL.x - 6, PANEL.y + k * FINE, PANEL.x, PANEL.y + k * FINE, C.ink, 1);
const gScan = el(svg, 'g', { id: 'detect-scan', 'clip-path': 'url(#detect-scanArea)' });
const scan = el(gScan, 'g', {});
el(scan, 'rect', { x: 0, y: PANEL.y, width: LEAD, height: PANEL.h, fill: C.cobalt, 'fill-opacity': .1 });
line(scan, LEAD, PANEL.y, LEAD, PANEL.y + PANEL.h, C.cobalt, 1.2);
line(scan, 0, PANEL.y, 0, PANEL.y + PANEL.h + 10, C.cobalt, 3);   // the head hangs below the panel, clear of its label
el(scan, 'path', { d: `M-8,${PANEL.y + PANEL.h + 22} L8,${PANEL.y + PANEL.h + 22} L0,${PANEL.y + PANEL.h + 10} Z`, fill: C.cobalt });
const sweepAt = x => [[splitRect, { x: x + LEAD - REVEAL.w }], [sweepRect, { x: x - REVEAL.w }], [scan, { transform: `translate(${x},0)` }]];
const gPanelFrame = group('detect-panelFrame');
el(gPanelFrame, 'rect', { x: PANEL.x, y: PANEL.y, width: PANEL.w, height: PANEL.h, fill: 'none', stroke: C.cobalt, 'stroke-width': 2 });
const stage = label(gPanelFrame, PANEL.x, PANEL.y - LABEL_GAP, '', C.grey);
const gPanelBoxes = group('detect-panelBoxes');
const panelBoxes = CARS.filter(([c, r, h]) => h && c >= REG.c && c + 3 <= REG.c + REG.cols && r >= REG.r && r + 2 <= REG.r + REG.rows).map(([c, r]) => {
  const x = PANEL.x + (c - REG.c) * SUB * FINE, y = PANEL.y + (r - REG.r) * SUB * FINE, q = BR.panel.pad;
  return brackets(gPanelBoxes, x - q, y - q, x + 3 * SUB * FINE + q, y + 2 * SUB * FINE + q, BR.panel.tick, 2.5);
});

/* the detector: a double-outlined block with three tick scales whose markers move to their retuned settings */
const gDet = group('detect-detector');
el(gDet, 'rect', { x: DET.x0 + SHADOW, y: DET.y0 + SHADOW, width: DET.x1 - DET.x0, height: DET.y1 - DET.y0, fill: C.pale });
el(gDet, 'rect', { x: DET.x0, y: DET.y0, width: DET.x1 - DET.x0, height: DET.y1 - DET.y0, fill: '#fff', stroke: C.violet, 'stroke-width': 2 });
el(gDet, 'rect', { x: DET.x0 + 7, y: DET.y0 + 7, width: DET.x1 - DET.x0 - 14, height: DET.y1 - DET.y0 - 14, fill: 'none', stroke: C.violet, 'stroke-width': 1 });
label(gDet, DET.x0 + 28, DET.y0 + 46, 'Detectron2', C.violet);

/* the detector's view of one small vehicle on its road, drawn in fine pixels */
const VC = [VIEW.x + VIEW.w / 2, VIEW.y + VIEW.h / 2];
const CARW = CAR_FINE[0].length * VIEW.px, CARH = CAR_FINE.length * VIEW.px;
el(gDet, 'rect', { x: VIEW.x, y: VIEW.y, width: VIEW.w, height: VIEW.h, fill: '#fff' });
el(gDet, 'rect', { x: VIEW.x, y: VC[1] - CARH, width: VIEW.w, height: 2 * CARH, fill: C.pale });
for (const dy of [-CARH, CARH]) line(gDet, VIEW.x, VC[1] + dy, VIEW.x + VIEW.w, VC[1] + dy, C.bar, 1.5);
CAR_FINE.forEach((row, j) => [...row].forEach((ch, i) => el(gDet, 'rect', { x: VC[0] - CARW / 2 + i * VIEW.px, y: VC[1] - CARH / 2 + j * VIEW.px, width: VIEW.px, height: VIEW.px, fill: FINE_FILL[ch] })));
el(gDet, 'rect', { x: VIEW.x, y: VIEW.y, width: VIEW.w, height: VIEW.h, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 });
/* candidate boxes at `k` times the size that fits the vehicle */
const boxAt = (size, k) => { const w = (CARW + 2 * VIEW.pad) * size * k, h = (CARH + 2 * VIEW.pad) * size * k; return { x: VC[0] - w / 2, y: VC[1] - h / 2, width: w, height: h }; };
const candidates = VIEW.sizes.map((size, i) => el(gDet, 'rect', Object.assign(boxAt(size, VIEW.loose), { fill: 'none', stroke: i ? C.grey : C.cobalt, 'stroke-width': i ? 1.5 : 2, 'stroke-dasharray': '6 4' })));
const fit = boxAt(1, 1);
const fitMark = brackets(gDet, fit.x, fit.y, fit.x + fit.width, fit.y + fit.height, 12, 3);
const SC = { x0: VIEW.x + VIEW.w + 36, x1: DET.x1 - 28 };
const scaleX = v => SC.x0 + v * (SC.x1 - SC.x0);
const markers = DET.rows.map(y => {
  line(gDet, SC.x0, y, SC.x1, y, C.ink, 1.5);
  for (let k = 0; k <= DET.ticks; k++) line(gDet, scaleX(k / DET.ticks), y, scaleX(k / DET.ticks), y + (k % 5 ? DET.tick : DET.major), C.ink, 1.2);
  return el(gDet, 'path', { d: `M${-DET.mark},${y - 2 * DET.mark} H${DET.mark} L0,${y - 2} Z`, fill: C.cobalt });
});
/* hollow markers keep each setting's starting value in view once the filled marker has moved */
DET.rows.forEach((y, i) => el(gDet, 'path', { d: `M${scaleX(TUNE[i][0]) - DET.mark},${y - 2 * DET.mark} H${scaleX(TUNE[i][0]) + DET.mark} L${scaleX(TUNE[i][0])},${y - 2} Z`, fill: '#fff', stroke: C.grey, 'stroke-width': 1.5 }));
markers.forEach(m => gDet.appendChild(m));

/* every moving part follows one clock; each vehicle makes whole passes per loop, so the loop has no cut */
const K = { t: 0 }, LOOP = { passes: 1 };
function renderTraffic() {
  const x0 = SIGHT[0] - 40 - SMALL.w, span = SIGHT[1] - SIGHT[0] + 80 + SMALL.w;
  movers.forEach(m => m.g.setAttribute('transform', `translate(${x0 + ((m.phase + K.t * LOOP.passes) % 1) * span},${SIDE.ground - 2})`));
}
const at = v => `translate(${scaleX(v)},0)`;
const setStage = (text, fill) => () => { stage.textContent = text; stage.setAttribute('fill', fill); };
const passAt = x => `translate(${x},0)`;

/* ---------- the shot ---------- */
function reset(tl, t) {
  tl.set(gCrop, { attr: { transform: CROP_FROM } }, t)
    .set([...footBoxes, ...panelBoxes, fitMark], { opacity: 0 }, t)
    .set(pass, { attr: { transform: passAt(FOOT.x) } }, t)
    .call(setStage('low resolution', C.grey), null, t);
  for (const [target, attr] of sweepAt(REVEAL.from)) tl.set(target, { attr }, t);
  markers.forEach((m, i) => tl.set(m, { attr: { transform: at(TUNE[i][0]) } }, t));
  candidates.forEach((c, i) => tl.set(c, { opacity: 1, attr: boxAt(VIEW.sizes[i], VIEW.loose) }, t));
}

function setup({ tl }) {
  tl.set([gFoot, regionMark, gFootBoxes, pass, gPanelBack, gCrop, gSplit, gFine, gScan, gPanelFrame, gPanelBoxes, gDet], { opacity: 0 }, 0)
    .set(gSide, { opacity: 1 }, 0);
  reset(tl, 0);
}

function shots({ tl, beat, cam, enter, leave, hold }) {
  const MOVE = 1.4;

  beat('A traffic camera is mounted high above a junction.', () => 0);

  beat('From that height each vehicle covers only a few pixels.', t => {
    cam(t, FRAMES.footage, MOVE);
    leave(t + .8, gSide);
    enter(t + 1.0, gFoot, .8);
    return MOVE + .6;
  });

  beat('Enlarged, a vehicle is a block of a few coarse pixels.', t => {
    enter(t, regionMark, .4);
    tl.set(gCrop, { opacity: 1 }, t + .8)
      .to(gCrop, { attr: { transform: CROP_TO }, duration: 1.6, ease: 'expo.inOut' }, t + .9);
    cam(t + .9, FRAMES.panel, 1.6);
    enter(t + 2.5, [gPanelBack, gPanelFrame], .5);
    return 3.0;
  });

  beat('Real-ESRGAN super-resolution upscales the frame before detection.', t => {
    const SWEEP = 3.0;
    tl.call(setStage('super-resolution, Real-ESRGAN', C.cobalt), null, t);
    tl.set([gSplit, gFine, gScan], { opacity: 1 }, t + .4);
    for (const [target, attr] of sweepAt(REVEAL.to)) tl.to(target, { attr, duration: SWEEP, ease: 'sine.inOut' }, t + .4);
    leave(t + .4 + SWEEP, gScan);
    return .4 + SWEEP + .4;
  });

  beat('Detectron2 and its hyperparameters are modified for small vehicles.', t => {
    const TUNING = 2 * .25 + 1.2;
    cam(t, FRAMES.detector, MOVE);
    enter(t + 1.0, gDet, .6);
    markers.forEach((m, i) => tl.to(m, { attr: { transform: at(TUNE[i][1]) }, duration: 1.2, ease: 'expo.inOut' }, t + 1.8 + i * .25));
    candidates.forEach((c, i) => tl.to(c, { attr: boxAt(VIEW.sizes[i], 1), duration: TUNING, ease: 'power2.inOut' }, t + 1.8));
    leave(t + 1.8 + TUNING, candidates[0]);   // the box that fits is redrawn as a detection
    tl.fromTo(fitMark,{ scale: 1.4, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: .4, ease: 'expo.out', immediateRender: false }, t + 1.8 + TUNING);
    return 1.8 + TUNING + .4;
  });

  beat('The modified detector then finds each small vehicle.', t => {
    cam(t, FRAMES.panel, MOVE);
    leave(t + .8, [gDet, regionMark]);
    tl.call(setStage('detected', C.teal), null, t + MOVE);
    tl.set(gPanelBoxes, { opacity: 1 }, t + MOVE)
      .fromTo(panelBoxes, { scale: 1.3, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: .5, ease: 'expo.out', stagger: .3, immediateRender: false }, t + MOVE + .1);
    return MOVE + .1 + .3 * (panelBoxes.length - 1) + .5;
  });

  hold();
  beat('Across the whole low-resolution frame, small vehicles are detected reliably.', t => {
    const PASS = 1.6, t0 = t + 1.7;
    cam(t, FRAMES.footage, 1.6);
    leave(t + 1.0, [gPanelBack, gCrop, gSplit, gFine, gPanelFrame, gPanelBoxes]);
    tl.set(gFootBoxes, { opacity: 1 }, t0);
    enter(t0, pass, .2);
    tl.to(pass, { attr: { transform: passAt(FOOT.x + FOOT.w) }, duration: PASS, ease: 'none' }, t0);
    CARS.forEach(([c, , h], i) => tl.to(footBoxes[i], { opacity: 1, duration: .3, ease: 'expo.out' }, t0 + PASS * (c + (h ? 3 : 2)) / FOOT.cols));
    leave(t0 + PASS, pass);
    return 1.7 + PASS + .3;
  });

  beat('', t => {
    leave(t, [gFoot, gFootBoxes]);
    cam(t + .2, FRAMES.open, 1.6);
    enter(t + 1.0, gSide, .6);
    reset(tl, t + .4);
    return 1.8;
  });

  const d = tl.duration();
  LOOP.passes = Math.max(1, Math.round(d * SMALL.speed / (SIGHT[1] - SIGHT[0] + 80 + SMALL.w)));
  tl.fromTo(K, { t: 0 }, { t: 1, duration: d, ease: 'none', immediateRender: false, onUpdate: renderTraffic }, 0);
}

  stage.textContent = 'low resolution';
  const film = Film.run({ svg, sub, open: FRAMES.open, setup, shots });
  renderTraffic();
  return film;
}
