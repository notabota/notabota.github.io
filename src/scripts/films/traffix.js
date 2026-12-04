import * as Film from './runtime.js';
import { CH, PANEL as P, BODY, line, label, corners, polyline, placePanel, stagePanels } from './kit.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Eight stage panels in two rows, and each row is one part of the system. The top row is the IoT device on a city
   camera, left to right: detection, tracking, counting and speed. The bottom row is the platform, right to left:
   the event stream from every camera, storage, congestion and the accident rate. A close shot holds one panel;
   the gaps are wider than the margins a close shot leaves around its panel. */
const GAP_X = 200, GAP_Y = 140;
const Y1 = 0, Y2 = P.h + GAP_Y;                               // row centres
const COLX = [0, 1, 2, 3].map(k => k * (P.w + GAP_X));
const RIGHT = COLX[3] + P.w;
const BIG = 128;                                              // overview type: the row titles
const BAND = 44;                                              // margin of a row's outline around its panels
const TITLE = { top: Y1 - P.h / 2 - 110, bot: Y2 + P.h / 2 + 200 };
const BW = BODY.w;
const BOLD = { 'font-weight': 600 };

/* ---------- the quantities the sources state ---------- */
const FPS = 60;                                               // detection rate on the device
const PER_FRAME = 50;                                         // a frame holds more vehicles than this
const VERIFY_FRAMES = 60;                                     // frames a track must keep one class before it is counted
const LINE_DISTANCE_M = 10;                                   // distance between the two speed lines
const SPEED_KMH = 43.2;                                       // a car's measured speed
const CROSSING_S = LINE_DISTANCE_M / (SPEED_KMH / 3.6);
const CAMERA_COUNT = 21;
const EVENTS_PER_DAY_MILLION = 25;
const ROUTES = 200;                                           // the platform monitors more routes than this
const RATE_DROP = 0.27;                                       // accident rate in deployed areas
/* two tracks as the pipeline labels them on a camera frame: identity, class and confidence */
const KIND = { motorcycle: { l: 20, w: 9, c: C.orange }, car: { l: 32, w: 16, c: C.teal } };
const TRACKS = [{ id: 3, cls: 'car', conf: 0.92 }, { id: 60, cls: 'motorcycle', conf: 0.91 }];
/* speed events in the order they were measured: time, class, and the speed as the objects table rounds it */
const EVENTS = [['16:13:04', 'car', 43], ['16:13:08', 'motorcycle', 59], ['16:13:12', 'motorcycle', 62], ['16:13:25', 'motorcycle', 50]];
if (EVENTS[0][2] !== Math.round(SPEED_KMH)) throw new Error('Traffix stored speed does not match the measured speed');

const STAGES = [
  { n: '01', name: 'detection', spec: `YOLOv8, ${FPS} fps`, col: 0, y: Y1, c: C.cobalt },
  { n: '02', name: 'tracking', spec: 'ByteTrack identities', col: 1, y: Y1, c: C.cobalt },
  { n: '03', name: 'counting', spec: `class held ${VERIFY_FRAMES} frames`, col: 2, y: Y1, c: C.cobalt },
  { n: '04', name: 'speed', spec: `two lines, ${LINE_DISTANCE_M} m apart`, col: 3, y: Y1, c: C.cobalt },
  { n: '05', name: 'event stream', spec: `${CAMERA_COUNT} city cameras`, col: 3, y: Y2, c: C.violet },
  { n: '06', name: 'event storage', spec: 'three linked tables', col: 2, y: Y2, c: C.violet },
  { n: '07', name: 'congestion', spec: `${ROUTES}+ city routes`, col: 1, y: Y2, c: C.violet },
  { n: '08', name: 'accident rate', spec: 'deployed areas', col: 0, y: Y2, c: C.violet },
].map(s => placePanel(Object.assign(s, { x: COLX[s.col] })));

const FRAMES = { over: frame(-BAND, TITLE.top - BIG, RIGHT + BAND, TITLE.bot + 20, 40, BIG) };
STAGES.forEach((s, k) => { FRAMES[k] = frame(s.x - 16, s.top - 16, s.x + P.w + 16, s.top + P.h + 16, 16); });
const [, , closeW, closeH] = FRAMES[0].split(' ').map(Number);
if ((closeW - P.w) / 2 >= GAP_X) throw new Error('Traffix close shot reaches the neighbouring panel');
if ((closeH - P.h) / 2 >= BAND) throw new Error('Traffix close shot reaches the outline of its row');

const { group } = Film.stage(svg);

/* ---------- the overview: each row outlined and titled as a part of the system ---------- */
const gTitles = group('traffix-titles');
for (const [y, color] of [[Y1, C.cobalt], [Y2, C.violet]]) el(gTitles, 'rect', { x: -BAND, y: y - P.h / 2 - BAND, width: RIGHT + 2 * BAND, height: P.h + 2 * BAND, rx: 8, fill: color, 'fill-opacity': .06, stroke: color, 'stroke-width': 4, 'stroke-dasharray': '18 14' });
label(gTitles, -BAND, TITLE.top, 'IoT device on each camera', C.cobalt, 'start', BIG, BOLD);
label(gTitles, RIGHT + BAND, TITLE.bot, 'platform', C.violet, 'end', BIG, BOLD);

/* ---------- connectors between panels, in the order the data travels ---------- */
const gWires = group('traffix-wires');
gWires.dataset.bleed = '';
const wire = (pts, color) => {
  el(gWires, 'path', { d: 'M' + pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linejoin': 'round', 'marker-end': color === C.cobalt ? 'url(#ahB)' : 'url(#ahV)' });
  return polyline(pts);
};
const DROP_X = COLX[3] + P.w / 2;
const WIRES = [
  ...[0, 1, 2].map(k => wire([[COLX[k] + P.w, Y1], [COLX[k + 1], Y1]], C.cobalt)),
  wire([[DROP_X, Y1 + P.h / 2], [DROP_X, Y2 - P.h / 2]], C.violet),
  ...[2, 1, 0].map(k => wire([[COLX[k + 1], Y2], [COLX[k] + P.w, Y2]], C.violet)),
];

const panels = stagePanels(group, 'traffix', STAGES);
const [s1, s2, s3, s4, s5, s6, s7, s8] = STAGES;
const [p1, p2, p3, p4, p5, p6, p7, p8] = panels;
const rowText = (parent, s, y, left, right, fillL, fillR, extra = {}) => [label(parent, s.bx, y, left, fillL), label(parent, s.bx + BW, y, right, fillR, 'end', FS, extra)];
const rule = (p, s, y) => line(p.body, s.bx, y, s.bx + BW, y, C.rule, 1.5);
const clamp = v => Math.min(1, Math.max(0, v));
const show = (node, on) => node.setAttribute('opacity', on ? 1 : 0);
/* a vehicle seen from above, with the bounding box the detector gives it */
const vehicle = (parent, l, w, pad, color) => {
  const g = el(parent, 'g', {});
  el(g, 'rect', { x: -l / 2, y: -w / 2, width: l, height: w, rx: Math.min(4, w / 3), fill: '#fff', stroke: C.ink, 'stroke-width': Math.min(2, w / 6) });
  const box = el(g, 'rect', { x: -l / 2 - pad, y: -w / 2 - pad, width: l + 2 * pad, height: w + 2 * pad, fill: color, 'fill-opacity': 0, stroke: color, 'stroke-width': 2 });
  return { g, box };
};

/* ---------- 01 detection: a camera frame of moving traffic, every vehicle boxed by class ---------- */
const VIEW = { x0: s1.bx + 8, x1: s1.bx + BW - 8, y0: s1.by, y1: s1.by + 232 };
const LANES = 8, LANE_H = 27, ROAD_Y = (VIEW.y0 + VIEW.y1 - LANES * LANE_H) / 2, BOX_PAD = 3;
/* one string per lane, a letter per vehicle; the upper half of the road runs left, the lower half right */
const TRAFFIC = ['mmcmmmm', 'mcmmmmcm', 'mmmcmmm', 'cmmmmcm', 'mmcmmmm', 'mmmmcmmm', 'cmmmcmm', 'mmmcmmm'];
const LANE_SPEED = [34, 28, 40, 31, 30, 42, 27, 36];           // world units a second
const LETTER = { m: 'motorcycle', c: 'car' };
/* a vehicle wraps the moment it has left the frame, so every vehicle is in the frame at every moment; outside the
   frame it is clipped, and it must still lie inside the panel border */
if (KIND.car.l + BOX_PAD > VIEW.x0 - s1.x - 7) throw new Error('Traffix vehicle leaves its panel while wrapping');
const clip = el(el(svg, 'defs', {}), 'clipPath', { id: 'traffix-camera-frame' });
el(clip, 'rect', { x: VIEW.x0, y: VIEW.y0, width: VIEW.x1 - VIEW.x0, height: VIEW.y1 - VIEW.y0 });
const gView = el(p1.body, 'g', { 'clip-path': 'url(#traffix-camera-frame)' });
el(gView, 'rect', { x: VIEW.x0, y: ROAD_Y, width: VIEW.x1 - VIEW.x0, height: LANES * LANE_H, fill: C.pale });
for (let k = 0; k <= LANES; k++) {
  const y = ROAD_Y + k * LANE_H, edge = k % (LANES / 2) === 0;
  line(gView, VIEW.x0, y, VIEW.x1, y, edge ? C.ink : C.rule, edge ? 2 : 1.5, edge ? {} : { 'stroke-dasharray': '10 10' });
}
const lanes = TRAFFIC.map((_, k) => ({ k, y: ROAD_Y + (k + .5) * LANE_H, dir: k < LANES / 2 ? -1 : 1, speed: LANE_SPEED[k], pass: 0 }));
const vehicles = [];
TRAFFIC.forEach((row, k) => [...row].forEach((letter, i) => {
  const cls = LETTER[letter], kind = KIND[cls];
  const drawn = vehicle(gView, kind.l, kind.w, BOX_PAD, kind.c);
  vehicles.push(Object.assign(drawn, { cls, kind, lane: lanes[k], phase: (i + .5 + .06 * Math.sin(7 * k + 3 * i)) / row.length }));
}));
if (vehicles.length <= PER_FRAME) throw new Error(`Traffix frame holds ${vehicles.length} vehicles, expected more than ${PER_FRAME}`);
corners(p1.body, VIEW.x0, VIEW.y0, VIEW.x1, VIEW.y1, C.cobalt);
const scan = line(p1.body, VIEW.x0, ROAD_Y, VIEW.x1, ROAD_Y, C.cobalt, 3);
const detRow = el(p1.txt, 'g', {}), totalRow = el(p1.txt, 'g', {});
const [frameText, rateText] = rowText(p1.txt, s1, s1.by + 276, '', `${FPS} fps`, C.ink, C.ink, BOLD);
const [motorcycleText, carText] = rowText(detRow, s1, s1.by + 318, '', '', KIND.motorcycle.c, KIND.car.c);
const [, totalText] = rowText(totalRow, s1, s1.by + 360, 'vehicles in frame', '', C.grey, C.ink, BOLD);

/* every vehicle and the frame counter follow one clock; each lane makes whole passes per loop, so the loop has no cut */
const K = { t: 0 }, LOOP = { d: 1 }, DET = { n: 0 };
function renderTraffic() {
  for (const v of vehicles) {
    const f = (v.phase + K.t * v.lane.pass) % 1, span = VIEW.x1 - VIEW.x0 + v.kind.l;
    v.g.setAttribute('transform', `translate(${VIEW.x0 - v.kind.l / 2 + (v.lane.dir > 0 ? f : 1 - f) * span},${v.lane.y})`);
  }
  frameText.textContent = `frame ${String(Math.floor(K.t * LOOP.d * FPS) % 10000).padStart(4, '0')}`;
}
/* the detector's pass reaches lane after lane; a vehicle is boxed and counted once its lane is reached */
function renderDetect() {
  const reached = DET.n * LANES, count = { motorcycle: 0, car: 0 };
  for (const v of vehicles) { const on = v.lane.k < reached; show(v.box, on); if (on) count[v.cls]++; }
  scan.setAttribute('y1', ROAD_Y + reached * LANE_H); scan.setAttribute('y2', ROAD_Y + reached * LANE_H);
  motorcycleText.textContent = `motorcycle ${count.motorcycle}`;
  carText.textContent = `car ${count.car}`;
  totalText.textContent = String(count.motorcycle + count.car);
}

/* ---------- 02 tracking: one identity per vehicle across frames, and the region whose vehicles are kept ---------- */
const TRACK_VIEW = { y1: s2.by + 196 };
const REGION = [[176, 52], [BW - 8, 52], [BW - 8, 190], [112, 190]].map(([x, y]) => [s2.bx + x, s2.by + y]);
const contains = (poly, [x, y]) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
corners(p2.body, s2.bx, s2.by, s2.bx + BW, TRACK_VIEW.y1, C.cobalt);
const region = el(p2.body, 'path', { d: 'M' + REGION.map(q => q.join(',')).join(' L') + ' Z', fill: C.rose, 'fill-opacity': .05, stroke: C.rose, 'stroke-width': 2, 'stroke-dasharray': '8 6' });
const regionTag = label(p2.txt, REGION[0][0], s2.by + 38, 'region', C.rose);
rule(p2, s2, s2.by + 212);
const TABLE2 = { head: s2.by + 252, row: k => s2.by + 296 + 44 * k, cls: s2.bx + 4 * CH };
label(p2.txt, s2.bx, TABLE2.head, 'id', C.grey); label(p2.txt, TABLE2.cls, TABLE2.head, 'class', C.grey); label(p2.txt, s2.bx + BW, TABLE2.head, 'conf', C.grey, 'end');
const TRACK_SIZE = { car: { l: 64, w: 30, y: 104, lead: 0 }, motorcycle: { l: 44, w: 16, y: 174, lead: .15 } };
const tracks = TRACKS.map((tr, k) => {
  const { l, w, y, lead } = TRACK_SIZE[tr.cls], color = KIND[tr.cls].c, tagText = `id ${tr.id}`;
  const half = Math.max(l / 2 + 6, tagText.length * CH / 2), x0 = s2.bx + half + 4, x1 = s2.bx + BW - half - 12;
  const trail = line(p2.body, x0, s2.by + y, x0, s2.by + y, color, 2, { 'stroke-dasharray': '3 6' });
  const drawn = vehicle(p2.body, l, w, 6, color);
  el(drawn.g, 'circle', { r: 3, fill: C.ink });
  const tag = label(p2.txt, x0, s2.by + y - w / 2 - 16, tagText, color, 'middle', FS, BOLD);
  const row = el(p2.txt, 'g', {});
  label(row, s2.bx, TABLE2.row(k), String(tr.id), color, 'start', FS, BOLD);
  label(row, TABLE2.cls, TABLE2.row(k), tr.cls, color);
  label(row, s2.bx + BW, TABLE2.row(k), tr.conf.toFixed(2), C.ink, 'end');
  return Object.assign(drawn, { x0, x1, y: s2.by + y, lead, trail, tag, row });
});
/* how far the vehicles have travelled when the region is drawn: both are still outside it */
const BEFORE_REGION = .25;
const S2 = { u: 0 };
const trackX = (tr, u) => tr.x0 + clamp((u - tr.lead) / (1 - tr.lead)) * (tr.x1 - tr.x0);
for (const tr of tracks) {
  if (contains(REGION, [trackX(tr, BEFORE_REGION), tr.y])) throw new Error('Traffix track is inside the region before the region is drawn');
  if (!contains(REGION, [trackX(tr, 1), tr.y])) throw new Error('Traffix track never enters the region');
}
function renderTracks() {
  for (const tr of tracks) {
    const x = trackX(tr, S2.u), kept = contains(REGION, [x, tr.y]);
    tr.g.setAttribute('transform', `translate(${x},${tr.y})`);
    tr.tag.setAttribute('x', x); tr.trail.setAttribute('x2', x);
    tr.box.setAttribute('fill-opacity', kept ? .18 : 0);
    show(tr.row, kept);
  }
}

/* ---------- 03 counting: a track is counted once it has kept one class for 60 frames in a row ---------- */
/* the first track is read as another class on one frame, which starts its run again */
const MISREAD = { after: 22, cls: 'truck' };
const FIRST_RUN = MISREAD.after + 1 + VERIFY_FRAMES;          // frames until the first track is counted
const [, trackText] = rowText(p3.txt, s3, s3.by + 34, 'track', '', C.grey, C.ink, BOLD);
const [, classText] = rowText(p3.txt, s3, s3.by + 78, 'class', '', C.grey, C.ink, BOLD);
const STRIP = { y: s3.by + 100, h: 36, w: BW / VERIFY_FRAMES };
const held = Array.from({ length: VERIFY_FRAMES }, (_, k) => el(p3.body, 'rect', { x: s3.bx + k * STRIP.w + 1, y: STRIP.y, width: STRIP.w - 2, height: STRIP.h, fill: C.pale }));
const [, heldText] = rowText(p3.txt, s3, s3.by + 182, 'frames held', '', C.grey, C.ink, BOLD);
rule(p3, s3, s3.by + 204);
label(p3.txt, s3.bx, s3.by + 250, 'counted', C.grey);
const counted = TRACKS.map((tr, k) => rowText(p3.txt, s3, s3.by + 294 + 44 * k, tr.cls, '', KIND[tr.cls].c, C.ink, BOLD)[1]);
const S3 = { first: 0, second: 0 };
function renderCount() {
  const onSecond = S3.second > 0, tr = TRACKS[onSecond ? 1 : 0], f = Math.floor(onSecond ? S3.second : S3.first);
  let cls = tr.cls, run = f;
  if (!onSecond && f === MISREAD.after + 1) { cls = MISREAD.cls; run = 1; }
  else if (!onSecond && f > MISREAD.after + 1) run = f - MISREAD.after - 1;
  const color = cls === tr.cls ? KIND[cls].c : C.rose;
  trackText.textContent = `id ${tr.id}`;
  classText.textContent = cls; classText.setAttribute('fill', color);
  held.forEach((cell, k) => cell.setAttribute('fill', k < run ? color : C.pale));
  heldText.textContent = `${run} of ${VERIFY_FRAMES}`;
  counted[0].textContent = S3.first >= FIRST_RUN ? '1' : '0';
  counted[1].textContent = S3.second >= VERIFY_FRAMES ? '1' : '0';
}

/* ---------- 04 speed: the time a vehicle takes between two lines a known distance apart ---------- */
const SP = { begin: s4.bx + 130, end: s4.bx + 350, y: s4.by + 98, l: 72, w: 32, x0: s4.bx + 48, x1: s4.bx + BW - 48 };
line(p4.body, s4.bx, SP.y - 30, s4.bx + BW, SP.y - 30, C.ink);
line(p4.body, s4.bx, SP.y + 30, s4.bx + BW, SP.y + 30, C.ink);
el(p4.body, 'path', { d: `M${SP.begin},${s4.by + 34} V${s4.by + 46} M${SP.end},${s4.by + 34} V${s4.by + 46} M${SP.begin},${s4.by + 40} H${SP.end}`, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 });
label(p4.txt, (SP.begin + SP.end) / 2, s4.by + 30, `${LINE_DISTANCE_M} m`, C.ink, 'middle', FS, BOLD);
const speedLines = [['begin', SP.begin], ['end', SP.end]].map(([name, x]) => {
  label(p4.txt, x, s4.by + 190, name, C.rose, 'middle');
  return line(p4.body, x, s4.by + 52, x, s4.by + 156, C.rose, 3);
});
const timed = vehicle(p4.body, SP.l, SP.w, 6, KIND.car.c);
el(timed.g, 'circle', { r: 3.5, fill: C.ink });
rule(p4, s4, s4.by + 208);
const [, crossingText] = rowText(p4.txt, s4, s4.by + 250, 'crossing time', '', C.grey, C.ink, BOLD);
const speedRows = [el(p4.txt, 'g', {}), el(p4.txt, 'g', {})];
rowText(speedRows[0], s4, s4.by + 294, 'speed', `${LINE_DISTANCE_M} m / ${CROSSING_S.toFixed(2)} s`, C.grey, C.ink);
rowText(speedRows[1], s4, s4.by + 346, 'car', `${SPEED_KMH} km/h`, KIND.car.c, C.ink, BOLD);
const S4 = { u: 0 };
function renderSpeed() {
  const x = SP.x0 + S4.u * (SP.x1 - SP.x0), crossed = clamp((x - SP.begin) / (SP.end - SP.begin));
  timed.g.setAttribute('transform', `translate(${x},${SP.y})`);
  timed.box.setAttribute('fill-opacity', crossed > 0 && crossed < 1 ? .18 : 0);
  speedLines[0].setAttribute('stroke-width', crossed > 0 ? 5 : 3);
  speedLines[1].setAttribute('stroke-width', crossed >= 1 ? 5 : 3);
  crossingText.textContent = `${(crossed * CROSSING_S).toFixed(2)} s`;
  for (const row of speedRows) show(row, crossed >= 1);
}

/* ---------- 05 event stream: the cameras on a schematic map of central Da Nang, all reporting to the platform ---------- */
const MAP = { h: 226, water: '#DDE6F6' };
const mx = x => s5.bx + x, my = y => s5.by + y;
el(p5.body, 'rect', { x: mx(0), y: my(0), width: BW, height: MAP.h, fill: '#fff' });
/* the bay to the north-west, the Han River, and the sea to the east */
el(p5.body, 'path', { d: `M${mx(0)},${my(0)} H${mx(220)} Q${mx(190)},${my(70)} ${mx(0)},${my(84)} Z`, fill: MAP.water });
el(p5.body, 'path', { d: `M${mx(292)},${my(0)} L${mx(300)},${my(90)} L${mx(312)},${my(MAP.h)} H${mx(350)} L${mx(338)},${my(90)} L${mx(330)},${my(0)} Z`, fill: MAP.water });
el(p5.body, 'path', { d: `M${mx(446)},${my(0)} H${mx(BW)} V${my(MAP.h)} H${mx(458)} Z`, fill: MAP.water });
const ROAD = { ys: [112, 160, 200], west: [70, 160, 250], east: 400, x0: 12, x1: 438 };
const RIVER = { x0: 300, x1: 352 };                           // the span a bridge crosses
const roads = [
  `M${mx(236)},${my(0)} Q${mx(204)},${my(84)} ${mx(0)},${my(100)}`,
  ...ROAD.ys.map((y, k) => k === 1 ? `M${mx(ROAD.x0)},${my(y)} H${mx(RIVER.x0)} M${mx(RIVER.x1)},${my(y)} H${mx(ROAD.x1)}` : `M${mx(ROAD.x0)},${my(y)} H${mx(ROAD.x1)}`),
  ...ROAD.west.map((x, k) => `M${mx(x)},${my(k === 2 ? 14 : 98)} V${my(MAP.h)}`),
  `M${mx(ROAD.east)},${my(0)} V${my(MAP.h)}`,
];
el(p5.body, 'path', { d: roads.join(' '), fill: 'none', stroke: C.rule, 'stroke-width': 3 });
for (const y of [ROAD.ys[0], ROAD.ys[2]]) line(p5.body, mx(RIVER.x0 - 6), my(y), mx(RIVER.x1 + 2), my(y), C.ink, 3);
el(p5.body, 'rect', { x: mx(0), y: my(0), width: BW, height: MAP.h, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 });
label(p5.txt, mx(14), my(44), 'Da Nang', C.grey);
const CAMERA_AT = [
  ...ROAD.ys.flatMap(y => [...ROAD.west, ROAD.east].map(x => [x, y])),
  [115, 112], [205, 160], [115, 200], [205, 200], [284, 112], [366, 112], [292, 200], [372, 200], [400, 44],
];
if (CAMERA_AT.length !== CAMERA_COUNT) throw new Error(`Traffix map places ${CAMERA_AT.length} cameras, expected ${CAMERA_COUNT}`);
const NODE = { x: mx(BW / 2), y: my(MAP.h + 12), w: 64, h: 28 };
const MARK = 8;
const dots = CAMERA_AT.map(([x, y]) => el(p5.body, 'circle', { cx: mx(x), cy: my(y), r: 5, fill: C.violet }));
const cameraMarks = CAMERA_AT.map(([x, y]) => {
  const g = el(p5.body, 'g', {});
  el(g, 'rect', { x: mx(x) - MARK, y: my(y) - MARK, width: 2 * MARK, height: 2 * MARK, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(g, 'circle', { cx: mx(x), cy: my(y), r: 3, fill: C.violet });
  return g;
});
el(p5.body, 'rect', { x: NODE.x - NODE.w / 2, y: NODE.y, width: NODE.w, height: NODE.h, rx: 3, fill: '#fff', stroke: C.violet, 'stroke-width': 2.5 });
for (const dy of [9, 19]) line(p5.body, NODE.x - NODE.w / 2 + 8, NODE.y + dy, NODE.x + NODE.w / 2 - 8, NODE.y + dy, C.violet, 2);
label(p5.txt, NODE.x + NODE.w / 2 + 12, NODE.y + NODE.h - 4, 'platform', C.violet, 'start', FS, BOLD);
const [, cameraText] = rowText(p5.txt, s5, s5.by + 314, 'cameras', '', C.grey, C.ink, BOLD);
const [, eventText] = rowText(p5.txt, s5, s5.by + 358, 'events a day', '', C.grey, C.ink, BOLD);
const S5 = { cameras: 0, events: 0 };
function renderStream() {
  const n = Math.round(S5.cameras * CAMERA_COUNT);
  cameraMarks.forEach((g, k) => show(g, k < n));
  cameraText.textContent = String(n);
  eventText.textContent = `≈ ${Math.round(S5.events * EVENTS_PER_DAY_MILLION)} million`;
}

/* ---------- 06 event storage: a camera has recordings, a recording has objects, and each event is one object ---------- */
const SCHEMA = [['cameras', 'id, lat, lng'], ['records', 'camera_id'], ['objects', 'record_id']];
const SCHEMA_Y = k => s6.by + 34 + 44 * k, INDENT = 2 * CH;
const schemaRows = SCHEMA.map(([name, keys], k) => {
  const g = el(p6.txt, 'g', {});
  label(g, s6.bx + k * INDENT, SCHEMA_Y(k), name, C.violet, 'start', FS, BOLD);
  label(g, s6.bx + BW, SCHEMA_Y(k), keys, C.grey, 'end');
  return g;
});
const schemaLinks = [1, 2].map(k => el(p6.txt, 'path', { d: `M${s6.bx + (k - 1) * INDENT + 10},${SCHEMA_Y(k - 1) + 12} V${SCHEMA_Y(k) - 11} H${s6.bx + k * INDENT - 8}`, fill: 'none', stroke: C.violet, 'stroke-width': 2 }));
rule(p6, s6, s6.by + 144);
const COL6 = { type: s6.bx + 10 * CH, head: s6.by + 184, row: k => s6.by + 228 + 44 * k };
const objectHead = el(p6.txt, 'g', {});
label(objectHead, s6.bx, COL6.head, 'ts', C.grey); label(objectHead, COL6.type, COL6.head, 'type', C.grey); label(objectHead, s6.bx + BW, COL6.head, 'speed', C.grey, 'end');
const objectBands = EVENTS.map((_, k) => el(p6.body, 'rect', { x: s6.bx - 10, y: COL6.row(k) - 30, width: BW + 20, height: 40, rx: 3, fill: C.pale }));
const objectRows = EVENTS.map(([ts, cls, speed], k) => {
  const g = el(p6.txt, 'g', {});
  label(g, s6.bx, COL6.row(k), ts, C.ink);
  label(g, COL6.type, COL6.row(k), cls, KIND[cls].c);
  label(g, s6.bx + BW, COL6.row(k), String(speed), C.ink, 'end', FS, BOLD);
  return g;
});

/* ---------- 07 congestion: one cell per monitored route, congested routes and the routes forecast to follow ---------- */
const GRID = { cols: 24, rows: 9, pitch: 20, cell: 16, y: s7.by + 2 };
if (GRID.cols * GRID.rows <= ROUTES) throw new Error(`Traffix route grid holds ${GRID.cols * GRID.rows} routes, expected more than ${ROUTES}`);
if (GRID.cols * GRID.pitch > BW) throw new Error('Traffix route grid is wider than its panel');
const CONGESTED = [[3, 1], [4, 1], [4, 2], [5, 2], [12, 4], [13, 4], [12, 5], [13, 5], [14, 5], [19, 2], [20, 2], [20, 3], [8, 7], [9, 7]];
const FORECAST = [[5, 1], [6, 2], [14, 4], [15, 5], [21, 3], [10, 7]];
const PALE_ORANGE = '#FBE3D0';
const routeCell = {};
for (let r = 0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) {
  routeCell[`${c},${r}`] = el(p7.body, 'rect', { x: s7.bx + c * GRID.pitch + (GRID.pitch - GRID.cell) / 2, y: GRID.y + r * GRID.pitch + (GRID.pitch - GRID.cell) / 2, width: GRID.cell, height: GRID.cell, rx: 2, fill: C.pale, stroke: C.rule, 'stroke-width': 1 });
}
const congestedCells = CONGESTED.map(q => routeCell[q.join(',')]), forecastCells = FORECAST.map(q => routeCell[q.join(',')]);
/* the platform reads the routes column by column */
const sweep = el(p7.body, 'rect', { x: s7.bx, y: GRID.y, width: GRID.pitch, height: GRID.rows * GRID.pitch, fill: C.violet, 'fill-opacity': .22 });
const SWEEP_END = (GRID.cols - 1) * GRID.pitch;
rowText(p7.txt, s7, s7.by + 232, 'routes', `${ROUTES}+`, C.grey, C.ink, BOLD);
const SWATCH = 20, LEGEND_X = s7.bx + SWATCH + 12;
const legendRow = (y, name, attrs) => {
  const g = el(p7.txt, 'g', {});
  el(g, 'rect', Object.assign({ x: s7.bx, y: y - SWATCH - 2, width: SWATCH, height: SWATCH, rx: 2 }, attrs));
  label(g, LEGEND_X, y, name, C.orange);
  return { g, value: label(g, s7.bx + BW, y, '', C.ink, 'end', FS, BOLD) };
};
const FORECAST_STYLE = { fill: PALE_ORANGE, stroke: C.orange, 'stroke-width': 2, 'stroke-dasharray': '4 3' };
const congestedRow = legendRow(s7.by + 276, 'congested', { fill: C.orange });
const forecastRow = legendRow(s7.by + 320, 'forecast', FORECAST_STYLE);
const S7 = { congested: 0, forecast: 0 };
function renderRoutes() {
  const n = Math.round(S7.congested * CONGESTED.length), m = Math.round(S7.forecast * FORECAST.length);
  congestedCells.forEach((cell, k) => { cell.setAttribute('fill', k < n ? C.orange : C.pale); cell.setAttribute('stroke', k < n ? C.orange : C.rule); });
  forecastCells.forEach((cell, k) => {
    const on = k < m;
    cell.setAttribute('fill', on ? FORECAST_STYLE.fill : C.pale); cell.setAttribute('stroke', on ? FORECAST_STYLE.stroke : C.rule);
    cell.setAttribute('stroke-width', on ? FORECAST_STYLE['stroke-width'] : 1); cell.setAttribute('stroke-dasharray', on ? FORECAST_STYLE['stroke-dasharray'] : 'none');
  });
  congestedRow.value.textContent = String(n);
  forecastRow.value.textContent = String(m);
}

/* ---------- 08 accident rate: deployed areas against the baseline ---------- */
const BAR = { h: 36, base: s8.by + 50, deployed: s8.by + 152, mark: s8.by + 214 };
label(p8.txt, s8.bx, BAR.base - 16, 'baseline', C.grey);
el(p8.body, 'rect', { x: s8.bx, y: BAR.base, width: BW, height: BAR.h, fill: C.bar });
label(p8.txt, s8.bx, BAR.deployed - 16, 'deployed areas', C.teal);
el(p8.body, 'rect', { x: s8.bx, y: BAR.deployed, width: BW, height: BAR.h, fill: 'none', stroke: C.rule, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' });
const deployedBar = el(p8.body, 'rect', { x: s8.bx, y: BAR.deployed, width: BW, height: BAR.h, fill: C.teal });
/* the difference, marked from the end of the deployed bar to the end of the baseline */
const gapMark = el(p8.body, 'path', { d: '', fill: 'none', stroke: C.ink, 'stroke-width': 2 });
line(p8.body, s8.bx + BW, BAR.base + BAR.h, s8.bx + BW, BAR.mark + 8, C.grey, 1.5, { 'stroke-dasharray': '4 4' });
rule(p8, s8, s8.by + 262);
label(p8.txt, s8.bx, s8.by + 336, 'accident rate', C.grey);
const dropText = label(p8.txt, s8.bx + BW, s8.by + 340, '', C.teal, 'end', 2 * FS, BOLD);
const S8 = { v: 0 };
function renderRate() {
  const x = s8.bx + BW * (1 - RATE_DROP * S8.v);
  deployedBar.setAttribute('width', x - s8.bx);
  gapMark.setAttribute('d', `M${x},${BAR.mark - 8} V${BAR.mark + 8} M${x},${BAR.mark} H${s8.bx + BW} M${s8.bx + BW},${BAR.mark - 8} V${BAR.mark + 8}`);
  dropText.textContent = `−${Math.round(100 * RATE_DROP * S8.v)}%`;
}

/* a packet carries the data along a wire between stages */
const packet = el(svg, 'g', { id: 'traffix-packet' });
el(packet, 'circle', { r: 11, fill: '#fff', stroke: 'currentColor', 'stroke-width': 3 });
el(packet, 'circle', { r: 4.5, fill: 'currentColor' });

const allTxt = panels.map(p => p.txt), allBody = panels.map(p => p.body), balloons = panels.map(p => p.balloon);
const staged = [scan, detRow, totalRow, region, regionTag, ...dots, ...schemaRows, ...schemaLinks, objectHead, ...objectBands, ...objectRows, sweep, congestedRow.g, forecastRow.g];

/* ---------- the shot ---------- */
function setup({ tl }) {
  tl.set([...allBody, ...allTxt, packet, ...staged], { opacity: 0 }, 0)
    .set([gTitles, ...balloons], { opacity: 1 }, 0)
    .set([gWires, ...panels.map(p => p.g)], { opacity: 0 }, 0)
    .set(sweep, { attr: { x: s7.bx } }, 0)
    .set(DET, { n: 0, onComplete: renderDetect }, 0)
    .set(S2, { u: 0, onComplete: renderTracks }, 0)
    .set(S3, { first: 0, second: 0, onComplete: renderCount }, 0)
    .set(S4, { u: 0, onComplete: renderSpeed }, 0)
    .set(S5, { cameras: 0, events: 0, onComplete: renderStream }, 0)
    .set(S7, { congested: 0, forecast: 0, onComplete: renderRoutes }, 0)
    .set(S8, { v: 0, onComplete: renderRate }, 0);
}

function shots({ tl, beat, cam, enter, leave, hold }) {
  const MOVE = 1.2;
  /* the packet travels wire w; returns when it arrives */
  const send = (t, w, color, dur = .9) => {
    const pos = { u: 0 }, place = () => { const [x, y] = WIRES[w].at(pos.u); packet.setAttribute('transform', `translate(${x},${y})`); };
    tl.set(packet, { opacity: 1, color }, t)
      .fromTo(pos, { u: 0 }, { u: 1, duration: dur, ease: 'power1.inOut', onUpdate: place, onStart: place, immediateRender: false }, t)
      .set(packet, { opacity: 0 }, t + dur);
    return t + dur;
  };
  /* into a close shot of panel k: balloon off, text and drawings on */
  const open = (t, k) => { leave(t, balloons[k]); enter(t + .5, [allBody[k], allTxt[k]], .5); };
  const reveal = (t, targets, each = .3) => tl.fromTo(targets, { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: .35, stagger: each, ease: 'expo.out', immediateRender: false }, t);
  const run = (t, state, vars, dur, render, ease = 'none') => tl.to(state, Object.assign({ duration: dur, ease, onUpdate: render }, vars), t);

  beat('Traffix turns the video from Da Nang’s city cameras into traffic data on one platform.', t => {
    tl.fromTo(panels.map(p => p.g), { opacity: 0 }, { opacity: 1, duration: .5, stagger: .12, ease: 'expo.out', immediateRender: false }, t + .2);
    tl.fromTo(gWires, { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power1.out', immediateRender: false }, t + 1.0);
    return 2.2;
  });

  beat('A city camera in Da Nang watches a street.', t => {
    leave(t, [gTitles, ...balloons]);
    const ZOOM = 1.4;
    cam(t, FRAMES[0], ZOOM);
    // panel text is sized for close shots, so it enters once the camera has closed in
    enter(t + ZOOM, [allBody[0], allTxt[0]], .5);
    return ZOOM + .9;
  });

  beat('An IoT device on the camera detects vehicles in real time with YOLOv8.', t => {
    enter(t, [scan, detRow], .3);
    run(t + .3, DET, { n: 1 }, 2.0, renderDetect);
    leave(t + 2.3, scan);
    return 2.6;
  });

  hold();
  beat(`It runs at ${FPS} frames per second, with more than ${PER_FRAME} vehicles per frame.`, t => {
    tl.to(rateText, { attr: { fill: C.cobalt }, duration: .25, yoyo: true, repeat: 3 }, t + .2);
    reveal(t + .8, totalRow);
    return 1.4;
  });

  beat('ByteTrack keeps one identity for each vehicle from frame to frame.', t => {
    const arrive = send(t, 0, C.cobalt);
    cam(t, FRAMES[1], MOVE);
    open(t + .4, 1);
    run(arrive + .4, S2, { u: BEFORE_REGION }, 2.2, renderTracks);
    return arrive + 2.6 - t;
  });

  beat('Only vehicles inside a marked region of the frame are counted.', t => {
    enter(t, [region, regionTag], .5);
    run(t + .5, S2, { u: 1 }, 4.4, renderTracks, 'sine.out');
    return 4.9;
  });

  beat(`A vehicle is counted once its class has held for ${VERIFY_FRAMES} frames.`, t => {
    const arrive = send(t, 1, C.cobalt);
    cam(t, FRAMES[2], MOVE);
    open(t + .4, 2);
    const t0 = arrive + .4, READ = .028;                      // seconds of film per frame of video
    run(t0, S3, { first: MISREAD.after }, MISREAD.after * READ, renderCount);
    const misread = t0 + MISREAD.after * READ;
    tl.set(S3, { first: MISREAD.after + 1, onComplete: renderCount }, misread);
    const resume = misread + .9;
    run(resume, S3, { first: FIRST_RUN }, VERIFY_FRAMES * READ, renderCount);
    const next = resume + VERIFY_FRAMES * READ + .7;
    run(next, S3, { second: VERIFY_FRAMES }, VERIFY_FRAMES * READ, renderCount);
    return next + VERIFY_FRAMES * READ + .3 - t;
  });

  beat(`Two lines ${LINE_DISTANCE_M} m apart time each car and motorcycle, which gives its speed.`, t => {
    const arrive = send(t, 2, C.cobalt);
    cam(t, FRAMES[3], MOVE);
    open(t + .4, 3);
    run(arrive + .4, S4, { u: 1 }, 3.4, renderSpeed);
    return arrive + 4.0 - t;
  });

  beat(`Across the city, ${CAMERA_COUNT} cameras send about ${EVENTS_PER_DAY_MILLION} million traffic events a day.`, t => {
    const arrive = send(t, 3, C.violet);
    cam(t, FRAMES[4], MOVE);
    open(t + .4, 4);
    run(arrive + .3, S5, { cameras: 1 }, 1.4, renderStream);
    const t1 = arrive + 1.8, TRIP = .8, TRIPS = 4, LAG = .1;
    dots.forEach((dot, k) => {
      const [x, y] = CAMERA_AT[k], t0 = t1 + (k % 7) * LAG;
      tl.set(dot, { opacity: 1 }, t0)
        .fromTo(dot, { attr: { cx: mx(x), cy: my(y) } }, { attr: { cx: NODE.x, cy: NODE.y }, duration: TRIP, ease: 'power1.in', repeat: TRIPS - 1, immediateRender: false }, t0)
        .set(dot, { opacity: 0 }, t0 + TRIPS * TRIP);
    });
    run(t1 + TRIP, S5, { events: 1 }, (TRIPS - 1) * TRIP, renderStream, 'power1.out');
    return t1 + TRIPS * TRIP + 6 * LAG + .2 - t;
  });

  beat('The platform stores each event with its time, type and speed, under its camera.', t => {
    const arrive = send(t, 4, C.violet);
    cam(t, FRAMES[5], MOVE);
    open(t + .4, 5);
    reveal(arrive + .3, schemaRows, .4);
    tl.to(schemaLinks, { opacity: 1, duration: .3, stagger: .4 }, arrive + .7);
    enter(arrive + 1.6, objectHead, .3);
    tl.to(objectBands, { opacity: 1, duration: .35, stagger: .45, ease: 'expo.out' }, arrive + 1.9);
    reveal(arrive + 1.9, objectRows, .45);
    return arrive + 1.9 + EVENTS.length * .45 + .2 - t;
  });

  beat(`The platform monitors congestion on more than ${ROUTES} city routes.`, t => {
    const arrive = send(t, 5, C.violet);
    cam(t, FRAMES[6], MOVE);
    open(t + .4, 6);
    enter(arrive + .3, sweep, .2);
    tl.to(sweep, { attr: { x: s7.bx + SWEEP_END }, duration: 2.4, ease: 'none' }, arrive + .4);
    leave(arrive + 2.8, sweep);
    enter(arrive + .6, congestedRow.g, .3);
    run(arrive + .6, S7, { congested: 1 }, 2.2, renderRoutes);
    return arrive + 3.1 - t;
  });

  beat('It also forecasts where congestion will build next.', t => {
    enter(t + .1, forecastRow.g, .3);
    run(t + .3, S7, { forecast: 1 }, 1.8, renderRoutes);
    return 2.1;
  });

  beat(`Areas where it is deployed recorded a ${Math.round(100 * RATE_DROP)}% lower accident rate.`, t => {
    const arrive = send(t, 6, C.violet);
    cam(t, FRAMES[7], MOVE);
    open(t + .4, 7);
    run(arrive + .5, S8, { v: 1 }, 2.2, renderRate, 'power2.inOut');
    return arrive + 2.7 - t;
  });

  beat('The device detects and measures, and the platform stores, monitors and forecasts.', t => {
    // panel text is sized for close shots, so it is gone before the camera pulls back
    leave(t, allTxt);
    cam(t + .3, FRAMES.over, 1.8);
    enter(t + .6, [gTitles, ...balloons], .6);
    return 2.6;
  });

  beat('', t => {
    leave(t, [...allBody, ...panels.map(p => p.g), gWires]);
    return .6;
  });

  /* one clock for the traffic and the frame counter, spanning the loop */
  LOOP.d = tl.duration();
  for (const lane of lanes) lane.pass = Math.max(1, Math.round(LOOP.d * lane.speed / (VIEW.x1 - VIEW.x0)));
  tl.fromTo(K, { t: 0 }, { t: 1, duration: LOOP.d, ease: 'none', immediateRender: false, onUpdate: renderTraffic }, 0);
}

  const film = Film.run({ svg, sub, open: FRAMES.over, setup, shots });
  renderTraffic(); renderDetect(); renderTracks(); renderCount(); renderSpeed(); renderStream(); renderRoutes(); renderRate();
  return film;
}
