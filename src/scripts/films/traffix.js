import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame, MAX_FRAME_W } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* The city map is drawn in map units. The junction J is drawn again in detail units inside a group scaled by
   1 / ZOOM about its place on the map, so a detail road of half-width RW lies exactly on its map road of
   half-width MAP_RW. The camera zooms between the two drawings by moving the viewBox alone. */
const ZOOM = 12;
const MAP_RW = 6, RW = MAP_RW * ZOOM;                 // road half-widths in map and in detail units
const RAIL = 2;                                       // stroke of a road edge in the units of its drawing
const XS = [-170, 0, 180, 340, 520, 700, 900, 1070];  // map roads; the outermost run on past every frame
const YS = [-150, 0, 190, 360, 540, 690];
const CITY = { x0: 0, y0: 0, x1: 900, y1: 540 };      // the cameras' extent
const J = { x: 340, y: 190 };                         // the junction drawn in detail
/* segments left out so that labels sit inside merged blocks, and three junctions without a camera */
const GAPS = new Set(['V180,0', 'V520,190', 'V700,360']);
const NO_CAMERA = new Set(['180,0', '900,540', '0,360']);
const CAMERA_COUNT = 21;                              // the platform runs on 21 city cameras
const CH = FS * 0.6;                                  // advance of one IBM Plex Mono character at FS
const MARK = 12, PULSE = 34;                          // camera marker half-side, radius a pulse grows to

/* detail units, origin at the junction centre */
const REACH = 1100;                                   // detail roads run this far each way, past every junction frame
const LN = RW / 2;                                    // lane centre offset from the road centre
const STOP = RW + 16;                                 // stop line distance from the junction centre
const CAR = { l: 60, w: 30, inset: 5, pad: 8, tick: 10, gap: 26 };
const BLD = { w: 200, h: 130, gap: 44, set: 48 };    // building footprints and their setback from the kerb
const CAM = { x: -140, y: -150, l: 52, w: 30 };       // the city camera on the north-west corner, facing the junction
const DEV = { x: CAM.x, y: -270, w: 72, h: 44 };
const PANEL = { x1: DEV.x - DEV.w / 2 - 24, w: 10 * CH + 56, pad: 28, lh: 46 };
PANEL.x0 = PANEL.x1 - PANEL.w;
const LINE_Y = k => DEV.y + 11 + k * PANEL.lh;        // baselines of the device panel; line 0 is level with the device
PANEL.y0 = LINE_Y(0) - FS - 14; PANEL.y1 = LINE_Y(3) + 22;

/* map shots */
const CONGESTED = 'M520,190 H700 V360';
const FORECAST = [[700, 190], [700, 360]];            // each runs east from the end of the congestion to the next junction
const FORECAST_END = 900;
const DASH = { l: 14, gap: 10 };
const LBL = { cameras: [170, 106], congested: [680, 240], forecast: [800, 286], deployed: [520, 286] };
const TINT = [[340, 190, 700, 360], [340, 360, 520, 540]];   // deployed area
const BAR = { x0: 548, x1: 848, y: 440, h: 22, tick: 6, major: 14 };
const RATE_DROP = 0.27;                               // 27% lower accident rate in deployed areas

const dframe = (x0, y0, x1, y1, pad) => {
  const box = frame(J.x + x0 / ZOOM, J.y + y0 / ZOOM, J.x + x1 / ZOOM, J.y + y1 / ZOOM, pad / ZOOM);
  if (+box.split(' ')[2] * ZOOM > MAX_FRAME_W) throw new Error(`Junction frame wider than ${Math.round(MAX_FRAME_W)} detail units: ${box}`);
  return box;
};
const FRAMES = {
  open: dframe(PANEL.x0 + 8, -290, 400, 250, 30),
  panel: dframe(PANEL.x0, PANEL.y0, RW + 20, RW + 40, 40),   // the device and its panel, with the junction it watches
  wide: frame(CITY.x0, CITY.y0, CITY.x1, CITY.y1, 36),
  forecast: frame(500, 150, 920, 400),
  deployed: frame(330, 180, 910, 550),
};
const box = s => s.split(' ').map(Number);
const W_DETAIL = box(FRAMES.open)[2], W_MAP = box(FRAMES.wide)[2];

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const brackets = (p, w, h, color) => {
  const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, L = CAR.tick;
  return el(p, 'path', { d: `M${x0},${y0 + L} V${y0} H${x0 + L} M${x1 - L},${y0} H${x1} V${y0 + L} M${x1},${y1 - L} V${y1} H${x1 - L} M${x0 + L},${y1} H${x0} V${y1 - L}`, fill: 'none', stroke: color, 'stroke-width': 2 });
};

/* roads as double rails: an ink casing under a white carriageway leaves open junctions, then a dotted centre
   line, then a white square over each crossing so the centre lines stop at it */
function roads(p, segs, hw, rail, dots) {
  for (const s of segs) line(p, ...s, C.ink, 2 * hw + rail);
  for (const s of segs) line(p, ...s, '#fff', 2 * hw - rail);
  for (const s of segs) line(p, ...s, C.rule, dots.w, { 'stroke-dasharray': dots.dash, 'stroke-linecap': 'round' });
  const v = new Set(), h = new Set();
  for (const [x1, y1, x2, y2] of segs) for (const q of [`${x1},${y1}`, `${x2},${y2}`]) (x1 === x2 ? v : h).add(q);
  for (const q of v) if (h.has(q)) { const [x, y] = q.split(',').map(Number); el(p, 'rect', { x: x - hw + rail / 2, y: y - hw + rail / 2, width: 2 * hw - rail, height: 2 * hw - rail, fill: '#fff' }); }
}

/* the city map */
const gMap = group('traffix-map');
const SEGS = [];
XS.forEach(x => YS.slice(0, -1).forEach((y, j) => { if (!GAPS.has(`V${x},${y}`)) SEGS.push([x, y, x, YS[j + 1]]); }));
YS.forEach(y => XS.slice(0, -1).forEach((x, i) => { if (!GAPS.has(`H${x},${y}`)) SEGS.push([x, y, XS[i + 1], y]); }));
const inCity = (x, y) => x >= CITY.x0 && x <= CITY.x1 && y >= CITY.y0 && y <= CITY.y1;
const CAMERAS = [];
for (const y of YS) for (const x of XS) if (inCity(x, y) && !NO_CAMERA.has(`${x},${y}`)) CAMERAS.push([x, y]);
if (CAMERAS.length !== CAMERA_COUNT) throw new Error(`Traffix map places ${CAMERAS.length} cameras, expected ${CAMERA_COUNT}`);

const gTint = el(gMap, 'g', { id: 'traffix-tint' });
for (const [x0, y0, x1, y1] of TINT) el(gTint, 'rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: '#DDEFEF' });
const gRoads = el(gMap, 'g', { id: 'traffix-roads' });
gRoads.dataset.bleed = '';            // the city runs on past the edge of every map shot
roads(gRoads, SEGS, MAP_RW, RAIL, { w: 1.5, dash: '1.5 6' });

/* monitored routes: the city's segments take a cobalt centre line, rippling out from the junction */
const gWatch = el(gMap, 'g', { id: 'traffix-watch' });
gWatch.dataset.bleed = '';
const dist = ([x1, y1, x2, y2]) => Math.hypot((x1 + x2) / 2 - J.x, (y1 + y2) / 2 - J.y);
const watched = SEGS.filter(([x1, y1, x2, y2]) => inCity(x1, y1) && inCity(x2, y2)).sort((a, b) => dist(a) - dist(b))
  .map(s => line(gWatch, ...s, C.cobalt, 3.5, { 'stroke-dasharray': '0.1 9', 'stroke-linecap': 'round' }));

const congested = el(gMap, 'path', { id: 'traffix-congested', d: CONGESTED, fill: 'none', stroke: C.orange, 'stroke-width': 2 * MAP_RW - RAIL - 2, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const gForecast = el(gMap, 'g', { id: 'traffix-forecast' });
const dashes = [];
FORECAST.forEach(([x, y]) => {
  for (let k = 0, a = x + MARK + 4; a + DASH.l <= FORECAST_END - MARK - 4; a += DASH.l + DASH.gap, k++) {
    (dashes[k] = dashes[k] || []).push(line(gForecast, a, y, a + DASH.l, y, C.orange, 2 * MAP_RW - RAIL - 2));
  }
});

const gRings = el(gMap, 'g', { id: 'traffix-rings' }), gMarks = el(gMap, 'g', { id: 'traffix-marks' });
const rings = [], marks = [];
CAMERAS.forEach(([x, y]) => {
  rings.push(el(gRings, 'circle', { cx: x, cy: y, r: MARK, fill: 'none', stroke: C.cobalt, 'stroke-width': 2 }));
  const g = el(gMarks, 'g', {});
  el(g, 'rect', { x: x - MARK, y: y - MARK, width: 2 * MARK, height: 2 * MARK, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(g, 'rect', { x: x - MARK + 4, y: y - MARK + 4, width: 2 * MARK - 8, height: 2 * MARK - 8, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
  marks.push(g);
});
const camCount = label(gMap, ...LBL.cameras, '', C.ink, 'middle');
const congestedTag = label(gMap, ...LBL.congested, 'congested', C.orange, 'end');
const forecastTag = label(gMap, ...LBL.forecast, 'forecast', C.orange, 'middle');
label(gTint, ...LBL.deployed, 'deployed', C.teal, 'middle');

/* the accident rate in deployed areas: a ticked scale, a bar that shortens by 27%, and its live readout */
const gPlot = el(gMap, 'g', { id: 'traffix-plot' });
label(gPlot, BAR.x0, BAR.y - 30, 'accident rate', C.ink);
for (let k = 0; k <= 10; k++) { const x = BAR.x0 + k * (BAR.x1 - BAR.x0) / 10; line(gPlot, x, BAR.y + BAR.h + 4, x, BAR.y + BAR.h + 4 + (k % 5 ? BAR.tick : BAR.major), C.ink, 1.5); }
line(gPlot, BAR.x1, BAR.y - 8, BAR.x1, BAR.y + BAR.h + 4 + BAR.major, C.grey, 1.5, { 'stroke-dasharray': '3 3' });
const bar = el(gPlot, 'rect', { x: BAR.x0, y: BAR.y, width: BAR.x1 - BAR.x0, height: BAR.h, fill: '#DDEFEF', stroke: C.teal, 'stroke-width': 2 });
const rate = label(gPlot, BAR.x1, BAR.y + BAR.h + BAR.major + 48, '', C.teal, 'middle');

/* the junction in detail, scaled down to its place on the map */
const gStreet = group('traffix-street');
gStreet.setAttribute('transform', `translate(${J.x} ${J.y}) scale(${1 / ZOOM})`);
const gDRoads = el(gStreet, 'g', {});
gDRoads.dataset.bleed = '';
roads(gDRoads, [[-REACH, 0, REACH, 0], [0, -REACH, 0, REACH]], RW, RAIL, { w: 3, dash: '3 14' });
line(gStreet, -RW, -STOP, 0, -STOP, C.ink, 4);       // southbound traffic waits north of the junction
line(gStreet, 0, STOP, RW, STOP, C.ink, 4);          // northbound traffic waits south of it

/* building footprints set back from the kerb, in every corner block but the camera's */
const gBuild = el(gStreet, 'g', {});
gBuild.dataset.bleed = '';
for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1]]) {
  for (let x = RW + BLD.set; x + BLD.w <= REACH; x += BLD.w + BLD.gap) for (let y = RW + BLD.set; y + BLD.h <= REACH; y += BLD.h + BLD.gap) {
    const x0 = sx > 0 ? x : -x - BLD.w, y0 = sy > 0 ? y : -y - BLD.h;
    el(gBuild, 'rect', { x: x0, y: y0, width: BLD.w, height: BLD.h, fill: 'none', stroke: C.rule, 'stroke-width': 2 });
    el(gBuild, 'rect', { x: x0 + 8, y: y0 + 8, width: BLD.w - 16, height: BLD.h - 16, fill: 'none', stroke: C.rule, 'stroke-width': 1 });
  }
}

/* vehicles: double outlines, each with detection brackets that appear once the device runs */
const gCars = el(gStreet, 'g', {});
gCars.dataset.bleed = '';            // traffic runs on past the edge of the junction shots
const boxes = [];
const vehicle = along => {
  const g = el(gCars, 'g', {});
  const [w, h] = along === 'x' ? [CAR.l, CAR.w] : [CAR.w, CAR.l];
  el(g, 'rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(g, 'rect', { x: -w / 2 + CAR.inset, y: -h / 2 + CAR.inset, width: w - 2 * CAR.inset, height: h - 2 * CAR.inset, rx: 3, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
  boxes.push(brackets(g, w + 2 * CAR.pad, h + 2 * CAR.pad, C.teal));
  return g;
};
[[-LN, -1], [LN, 1]].forEach(([x, s]) => [0, 1, 2].forEach(k => {
  vehicle('y').setAttribute('transform', `translate(${x},${s * (STOP + 10 + CAR.l / 2 + k * (CAR.l + CAR.gap))})`);
}));
/* moving traffic: eastbound south of the centre line, westbound north of it */
const LANES = [{ y: LN, dir: 1, n: 4, speed: 170 }, { y: -LN, dir: -1, n: 3, speed: 150 }];
const SPAN = 2 * REACH;
const movers = [];
LANES.forEach(lane => { for (let k = 0; k < lane.n; k++) movers.push({ g: vehicle('x'), lane, phase: k / lane.n }); });

/* the camera and its device */
const gCam = el(gStreet, 'g', { transform: `rotate(45 ${CAM.x} ${CAM.y})` });
el(gCam, 'rect', { x: CAM.x - CAM.l / 2, y: CAM.y - CAM.w / 2, width: CAM.l, height: CAM.w, rx: 4, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gCam, 'rect', { x: CAM.x - CAM.l / 2 + 5, y: CAM.y - CAM.w / 2 + 5, width: CAM.l - 10, height: CAM.w - 10, rx: 2, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
el(gCam, 'circle', { cx: CAM.x + CAM.l / 2 + 6, cy: CAM.y, r: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
const camTag = label(gStreet, CAM.x - 60, CAM.y + 11, 'city camera', C.ink, 'end');

const gDevice = el(gStreet, 'g', { id: 'traffix-device' });
line(gDevice, DEV.x, DEV.y + DEV.h / 2, DEV.x, CAM.y - CAM.l / 2, C.cobalt, 2);
el(gDevice, 'rect', { x: DEV.x - DEV.w / 2, y: DEV.y - DEV.h / 2, width: DEV.w, height: DEV.h, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 });
el(gDevice, 'rect', { x: DEV.x - DEV.w / 2 + 6, y: DEV.y - DEV.h / 2 + 6, width: DEV.w - 12, height: DEV.h - 12, fill: 'none', stroke: C.cobalt, 'stroke-width': 1 });
for (let k = 1; k <= 3; k++) line(gDevice, DEV.x - DEV.w / 2 + 6 + k * (DEV.w - 12) / 4, DEV.y - 6, DEV.x - DEV.w / 2 + 6 + k * (DEV.w - 12) / 4, DEV.y + 6, C.cobalt, 1.5);
const devTag = label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(0), 'IoT device', C.cobalt);

/* the device's panel: what it runs, how fast, and a frame counter that advances 60 times a second */
const FPS = 60;
const gPanel = el(gStreet, 'g', { id: 'traffix-panel' });
el(gPanel, 'rect', { x: PANEL.x0, y: PANEL.y0, width: PANEL.w, height: PANEL.y1 - PANEL.y0, fill: 'none', stroke: C.cobalt, 'stroke-width': 2 });
el(gPanel, 'rect', { x: PANEL.x0 + 6, y: PANEL.y0 + 6, width: PANEL.w - 12, height: PANEL.y1 - PANEL.y0 - 12, fill: 'none', stroke: C.cobalt, 'stroke-width': 1 });
line(gPanel, PANEL.x1, DEV.y, DEV.x - DEV.w / 2, DEV.y, C.cobalt, 2);
const panelLines = [
  label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(1), 'YOLOv8', C.violet),
  label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(2), `${FPS} fps`, C.ink),
  label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(3), '', C.ink),
];
const frameCount = panelLines[2];

/* every moving part follows one clock; each lane makes whole passes per loop, so the loop has no cut */
const K = { t: 0 }, BARV = { v: 0 }, COUNT = { n: 0 };
const LOOP = { d: 1 }, pass = {};     // set once the timeline's length is known
function renderClock() {
  for (const m of movers) {
    const f = (m.phase + K.t * (pass[m.lane.y] || 0)) % 1;
    m.g.setAttribute('transform', `translate(${-REACH - CAR.l + (m.lane.dir > 0 ? f : 1 - f) * (SPAN + 2 * CAR.l)},${m.lane.y})`);
  }
  frameCount.textContent = `frame ${String(Math.floor(K.t * LOOP.d * FPS) % 10000).padStart(4, '0')}`;
}
function renderBar() {
  bar.setAttribute('width', (BAR.x1 - BAR.x0) * (1 - RATE_DROP * BARV.v));
  rate.setAttribute('x', BAR.x0 + (BAR.x1 - BAR.x0) * (1 - RATE_DROP * BARV.v));
  rate.textContent = `−${Math.round(100 * RATE_DROP * BARV.v)}%`;
}
const renderCount = () => { camCount.textContent = `cameras ${Math.round(COUNT.n)}`; };

/* camera moves: the width changes geometrically, so a zoom over a factor of 20 reads as steady, and the
   centre moves in step with the width. The detail drawing hands over to the map as the frame widens. */
const clamp = v => Math.min(1, Math.max(0, v));
const S_EDGE = Math.log(2 * REACH / ZOOM / W_DETAIL * 0.9) / Math.log(W_MAP / W_DETAIL), FADE = .18;
function view(A, B, k) {
  const w = A[2] * Math.pow(B[2] / A[2], k), f = B[2] === A[2] ? k : (w - A[2]) / (B[2] - A[2]);
  const cx = A[0] + A[2] / 2 + f * (B[0] + B[2] / 2 - A[0] - A[2] / 2), cy = A[1] + A[3] / 2 + f * (B[1] + B[3] / 2 - A[1] - A[3] / 2);
  const h = w * A[3] / A[2];
  svg.setAttribute('viewBox', `${cx - w / 2} ${cy - h / 2} ${w} ${h}`);
  const s = Math.log(w / W_DETAIL) / Math.log(W_MAP / W_DETAIL);   // 0 at the junction, 1 over the city
  gStreet.style.opacity = clamp((S_EDGE - s) / FADE);           // gone before its roads' ends come into view
  gMap.style.opacity = clamp((s - S_EDGE + 1.5 * FADE) / FADE);
}

/* ---------- the shot ---------- */
function setup({ tl }) {
  tl.set(gStreet, { opacity: 1 }, 0).set(gMap, { opacity: 0 }, 0)
    .set([gTint, ...watched, ...dashes.flat(), ...rings, ...marks, camCount, congestedTag, forecastTag, gPlot], { opacity: 0 }, 0)
    .set(congested, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set([gDevice, devTag, gPanel, ...panelLines, ...boxes], { opacity: 0 }, 0)
    .set(camTag, { opacity: 1 }, 0)
    .set(BARV, { v: 0 }, 0).set(COUNT, { n: 0 }, 0);
}

function shots({ tl, beat, enter, leave, draw, hold }) {
  const move = (at, from, to, dur) => {
    const A = box(from), B = box(to), p = { k: 0 };
    tl.fromTo(p, { k: 0 }, { k: 1, duration: dur, ease: 'expo.inOut', immediateRender: false, onUpdate: () => view(A, B, p.k) }, at);
  };
  const MOVE = 1.4, ZOOM_MOVE = 2.2;

  beat('A city camera in Da Nang watches a junction.', () => 0);

  beat('An IoT device on the camera detects vehicles in real time with YOLOv8.', t => {
    enter(t, gDevice, .6);
    enter(t + .4, devTag, .4);
    tl.to(boxes, { opacity: 1, duration: .3, ease: 'expo.out', stagger: .08 }, t + 1.0);
    return 1.0 + boxes.length * .08 + .3;
  });

  hold();
  beat('It runs at 60 frames per second, with more than 50 vehicles per frame.', t => {
    leave(t, camTag);
    move(t, FRAMES.open, FRAMES.panel, MOVE);
    enter(t + MOVE - .1, gPanel, .5);
    tl.to(panelLines, { opacity: 1, duration: .5, ease: 'expo.out', stagger: .3 }, t + MOVE + .2);
    return MOVE + .2 + 2 * .3 + .5;
  });

  beat('Across the city, 21 cameras send about 25 million traffic events a day.', t => {
    leave(t, [gPanel, devTag, ...panelLines]);
    move(t + .4, FRAMES.panel, FRAMES.wide, ZOOM_MOVE);
    const t1 = t + .4 + ZOOM_MOVE, each = .05;
    tl.to(marks, { opacity: 1, duration: .4, ease: 'expo.out', stagger: each }, t1);
    enter(t1, camCount, .4);
    tl.fromTo(COUNT, { n: 0 }, { n: CAMERA_COUNT, duration: CAMERA_COUNT * each, ease: 'none', immediateRender: false, onUpdate: renderCount }, t1);
    const t2 = t1 + CAMERA_COUNT * each + .2;
    rings.forEach((r, k) => {
      for (let n = 0; n < 2; n++) tl.fromTo(r, { attr: { r: MARK }, opacity: 1 }, { attr: { r: PULSE }, opacity: 0, duration: 1.2, ease: 'expo.out', immediateRender: false }, t2 + n * 1.3 + (k % 7) * .12);
    });
    return t2 + 1.3 + 6 * .12 + 1.2 - t;
  });

  beat('The platform monitors congestion on more than 200 city routes.', t => {
    leave(t, camCount);
    tl.to(watched, { opacity: 1, duration: .4, ease: 'expo.out', stagger: .03 }, t + .2);
    const t1 = t + .2 + watched.length * .03 + .4;
    draw(t1, congested, 1.2);
    enter(t1 + 1.2, congestedTag, .4);
    return t1 + 1.6 - t;
  });

  beat('It also forecasts where congestion will build next.', t => {
    move(t, FRAMES.wide, FRAMES.forecast, MOVE);
    dashes.forEach((row, k) => tl.to(row, { opacity: 1, duration: .3, ease: 'expo.out' }, t + MOVE + .1 + k * .12));
    enter(t + MOVE + .1 + dashes.length * .12 + .2, forecastTag, .4);
    return MOVE + .1 + dashes.length * .12 + .6;
  });

  beat('Areas where it is deployed recorded a 27% lower accident rate.', t => {
    leave(t, [congested, ...dashes.flat(), congestedTag, forecastTag, ...watched]);
    move(t + .2, FRAMES.forecast, FRAMES.deployed, MOVE);
    enter(t + .2 + MOVE, gTint, .6);
    enter(t + .4 + MOVE, gPlot, .5);
    tl.fromTo(BARV, { v: 0 }, { v: 1, duration: 2.2, ease: 'power2.inOut', immediateRender: false, onUpdate: renderBar }, t + .4 + MOVE);
    return .4 + MOVE + 2.2;
  });

  beat('', t => {
    leave(t, [gTint, gPlot, ...marks]);
    tl.set([gDevice, ...boxes], { opacity: 0 }, t + .3);
    move(t + .4, FRAMES.deployed, FRAMES.open, ZOOM_MOVE);
    enter(t + .4 + ZOOM_MOVE, camTag, .4);
    return .4 + ZOOM_MOVE + .4;
  });

  /* one clock for the traffic and the frame counter, spanning the loop */
  LOOP.d = tl.duration();
  for (const lane of LANES) pass[lane.y] = Math.max(1, Math.round(LOOP.d * lane.speed / (SPAN + 2 * CAR.l)));
  tl.fromTo(K, { t: 0 }, { t: 1, duration: LOOP.d, ease: 'none', immediateRender: false, onUpdate: renderClock }, 0);
}

  const film = Film.run({ svg, sub, open: FRAMES.open, setup, shots });
  renderClock(); renderBar(); renderCount();
  return film;
}
