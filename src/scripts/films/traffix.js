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
const WALK = 5 * ZOOM;                                // pavement between a kerb and its block; the map blocks keep the same inset
const ZEBRA = { set: 5, depth: 20, w: 9 };            // pedestrian crossing: stripe length along the road, stripe width and gap
const STOP = RW + ZEBRA.set + ZEBRA.depth + 5;        // stop line distance from the junction centre, behind the crossing
const CAR = { l: 60, w: 30, inset: 5, pad: 8, tick: 10, gap: 26 };
const TRACK = { n: 4, step: 16, r: 3.5 };             // earlier positions drawn behind a tracked vehicle
const BLD = { w: 200, h: 130, gap: 44, set: WALK + 16, shadow: 6 };   // building footprints and their setback from the kerb
const CAM = { x: -140, y: -150, l: 52, w: 30 };       // the city camera on the north-west corner, facing the junction
const LENS = { x: CAM.x + CAM.l / 2 + 6, y: CAM.y };  // in the camera's own axes, before its 45 degree turn
const FOV = { half: 35, r: 560 };                     // field of view: half-angle in degrees, and the distance it fades out over
const COUNT_LINE = { x: 160, over: 10, w: 3, pulse: .6, ring: [8, 34] };   // counting line across the east arm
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
  panel: dframe(PANEL.x0, PANEL.y0, COUNT_LINE.x + 30, RW + 40, 40),   // the device and its panel, with the junction and the counting line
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

/* city blocks: shaded ground set back from each road by the pavement; two blocks with no road between them
   overlap, so they read as one */
const gBlocks = el(gMap, 'g', { id: 'traffix-blocks' });
gBlocks.dataset.bleed = '';
const BLOCK_SET = MAP_RW + WALK / ZOOM;
XS.slice(0, -1).forEach((x, i) => YS.slice(0, -1).forEach((y, j) => {
  const x0 = GAPS.has(`V${x},${y}`) ? x - 1 : x + BLOCK_SET, x1 = GAPS.has(`V${XS[i + 1]},${y}`) ? XS[i + 1] + 1 : XS[i + 1] - BLOCK_SET;
  el(gBlocks, 'rect', { x: x0, y: y + BLOCK_SET, width: x1 - x0, height: YS[j + 1] - y - 2 * BLOCK_SET, fill: C.pale });
}));

const gTint = el(gMap, 'g', { id: 'traffix-tint' });
for (const [x0, y0, x1, y1] of TINT) el(gTint, 'rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: '#DDEFEF' });
const gRoads = el(gMap, 'g', { id: 'traffix-roads' });
gRoads.dataset.bleed = '';            // the city runs on past the edge of every map shot
roads(gRoads, SEGS, MAP_RW, RAIL, { w: 1.5, dash: '1.5 6' });

/* monitored routes: the city's segments take a cobalt centre line, rippling out from the junction. Its dots
   drift along the road as traffic flows, one direction per road. */
const gWatch = el(gMap, 'g', { id: 'traffix-watch' });
gWatch.dataset.bleed = '';
const FLOW = { dot: .1, gap: 9, speed: 12 };          // dot pattern of a monitored route and its drift in map units a second
FLOW.period = FLOW.dot + FLOW.gap;
const dist = ([x1, y1, x2, y2]) => Math.hypot((x1 + x2) / 2 - J.x, (y1 + y2) / 2 - J.y);
const watchedSegs = SEGS.filter(([x1, y1, x2, y2]) => inCity(x1, y1) && inCity(x2, y2)).sort((a, b) => dist(a) - dist(b));
const watched = watchedSegs.map(s => line(gWatch, ...s, C.cobalt, 3.5, { 'stroke-dasharray': `${FLOW.dot} ${FLOW.gap}`, 'stroke-linecap': 'round' }));
const flowDir = watchedSegs.map(([x1, y1, x2]) => ((x1 === x2 ? XS.indexOf(x1) : YS.indexOf(y1)) % 2 ? 1 : -1));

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
const gGround = el(gStreet, 'g', {});
gGround.dataset.bleed = '';
for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
  el(gGround, 'rect', { x: sx > 0 ? RW + WALK : -REACH, y: sy > 0 ? RW + WALK : -REACH, width: REACH - RW - WALK, height: REACH - RW - WALK, fill: C.pale });
}
const gDRoads = el(gStreet, 'g', {});
gDRoads.dataset.bleed = '';
roads(gDRoads, [[-REACH, 0, REACH, 0], [0, -REACH, 0, REACH]], RW, RAIL, { w: 3, dash: '3 14' });
/* a pedestrian crossing on each arm; the stripes run along the arm's direction of travel */
const gZebra = el(gStreet, 'g', {});
const stripes = Math.floor((2 * RW - ZEBRA.w) / (2 * ZEBRA.w));
for (const s of [-1, 1]) for (let k = 0; k < stripes; k++) {
  const across = -(2 * stripes - 1) * ZEBRA.w / 2 + 2 * k * ZEBRA.w, along = s > 0 ? RW + ZEBRA.set : -RW - ZEBRA.set - ZEBRA.depth;
  el(gZebra, 'rect', { x: across, y: along, width: ZEBRA.w, height: ZEBRA.depth, fill: C.rule });
  el(gZebra, 'rect', { x: along, y: across, width: ZEBRA.depth, height: ZEBRA.w, fill: C.rule });
}
line(gStreet, -RW, -STOP, 0, -STOP, C.ink, 4);       // southbound traffic waits north of the junction
line(gStreet, 0, STOP, RW, STOP, C.ink, 4);          // northbound traffic waits south of it

/* building footprints set back from the kerb, in every corner block but the camera's, each over its shadow */
const gBuild = el(gStreet, 'g', {});
gBuild.dataset.bleed = '';
for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1]]) {
  for (let x = RW + BLD.set; x + BLD.w <= REACH; x += BLD.w + BLD.gap) for (let y = RW + BLD.set; y + BLD.h <= REACH; y += BLD.h + BLD.gap) {
    const x0 = sx > 0 ? x : -x - BLD.w, y0 = sy > 0 ? y : -y - BLD.h;
    el(gBuild, 'rect', { x: x0 + BLD.shadow, y: y0 + BLD.shadow, width: BLD.w, height: BLD.h, fill: C.rule, opacity: .55 });
    el(gBuild, 'rect', { x: x0, y: y0, width: BLD.w, height: BLD.h, fill: '#fff', stroke: C.rule, 'stroke-width': 2 });
    el(gBuild, 'rect', { x: x0 + 8, y: y0 + 8, width: BLD.w - 16, height: BLD.h - 16, fill: 'none', stroke: C.rule, 'stroke-width': 1 });
  }
}

/* the camera's field of view: a wedge from the lens that fades with distance, so it has no far edge */
const defs = el(svg, 'defs', {});
for (const [id, near] of [['traffix-fov', .2], ['traffix-fov-edge', .8]]) {
  const g = el(defs, 'radialGradient', { id, gradientUnits: 'userSpaceOnUse', cx: LENS.x, cy: LENS.y, r: FOV.r });
  el(g, 'stop', { offset: 0, 'stop-color': C.cobalt, 'stop-opacity': near });
  el(g, 'stop', { offset: 1, 'stop-color': C.cobalt, 'stop-opacity': 0 });
}
const gFov = el(gStreet, 'g', { transform: `rotate(45 ${CAM.x} ${CAM.y})` });
gFov.dataset.bleed = '';
const fovEdge = s => `${LENS.x + FOV.r * Math.cos(FOV.half * Math.PI / 180)},${LENS.y + s * FOV.r * Math.sin(FOV.half * Math.PI / 180)}`;
el(gFov, 'path', { d: `M${LENS.x},${LENS.y} L${fovEdge(-1)} A${FOV.r},${FOV.r} 0 0 1 ${fovEdge(1)} Z`, fill: 'url(#traffix-fov)' });
el(gFov, 'path', { d: `M${fovEdge(-1)} L${LENS.x},${LENS.y} L${fovEdge(1)}`, fill: 'none', stroke: 'url(#traffix-fov-edge)', 'stroke-width': 2, 'stroke-dasharray': '8 7' });

/* vehicles: a body over its shadow with a shaded cabin. Once the device runs, each takes detection brackets,
   and a moving one keeps them with its earlier positions trailing behind. */
const gCars = el(gStreet, 'g', {});
gCars.dataset.bleed = '';            // traffic runs on past the edge of the junction shots
const boxes = [], tracks = [];
const vehicle = (along, dir) => {
  const g = el(gCars, 'g', {});
  const [w, h] = along === 'x' ? [CAR.l, CAR.w] : [CAR.w, CAR.l];
  el(g, 'rect', { x: -w / 2 + 4, y: -h / 2 + 5, width: w, height: h, rx: 6, fill: C.rule, opacity: .55 });
  el(g, 'rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(g, 'rect', { x: -w / 2 + CAR.inset, y: -h / 2 + CAR.inset, width: w - 2 * CAR.inset, height: h - 2 * CAR.inset, rx: 3, fill: C.pale, stroke: C.ink, 'stroke-width': 1 });
  boxes.push(brackets(g, w + 2 * CAR.pad, h + 2 * CAR.pad, C.teal));
  if (dir) {
    const track = el(g, 'g', {});
    for (let k = 1; k <= TRACK.n; k++) el(track, 'circle', { cx: -dir * (w / 2 + CAR.pad + k * TRACK.step), cy: 0, r: TRACK.r, fill: C.teal, opacity: 1 - (k - 1) / TRACK.n });
    tracks.push(track);
  }
  return g;
};
[[-LN, -1], [LN, 1]].forEach(([x, s]) => [0, 1, 2].forEach(k => {
  vehicle('y', 0).setAttribute('transform', `translate(${x},${s * (STOP + 10 + CAR.l / 2 + k * (CAR.l + CAR.gap))})`);
}));
/* moving traffic: eastbound south of the centre line, westbound north of it */
const SPAN = 2 * REACH, TRAVEL = SPAN + 2 * CAR.l;
const LANES = [{ y: LN, dir: 1, n: 4, speed: 170 }, { y: -LN, dir: -1, n: 3, speed: 150 }];
const movers = [];
LANES.forEach(lane => { for (let k = 0; k < lane.n; k++) movers.push({ g: vehicle('x', lane.dir), lane, phase: k / lane.n }); });

/* the counting line: each vehicle that crosses it is one traffic event. The line thickens and a ring spreads
   from the crossing, and the number under it is the events since the device started. */
const gCount = el(gStreet, 'g', { id: 'traffix-count' });
const countLine = line(gCount, COUNT_LINE.x, -RW - COUNT_LINE.over, COUNT_LINE.x, RW + COUNT_LINE.over, C.teal, COUNT_LINE.w, { 'stroke-dasharray': '10 7' });
for (const lane of LANES) {
  const reached = (COUNT_LINE.x + REACH + CAR.l) / TRAVEL;
  lane.crossing = lane.dir > 0 ? reached : 1 - reached;   // share of a pass at which a vehicle is on the line
  lane.ring = el(gCount, 'circle', { cx: COUNT_LINE.x, cy: lane.y, r: COUNT_LINE.ring[0], fill: 'none', stroke: C.teal, 'stroke-width': 2 });
}
const events = label(gCount, COUNT_LINE.x, RW + COUNT_LINE.over + 10 + FS * .72, '', C.teal, 'middle');   // on the south pavement, clear of the field of view's edge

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

/* the device's panel: what it runs, how fast, and a frame counter that advances 60 times a second. It is an
   opaque card over its shadow, so the block's edge does not show through it. */
const FPS = 60;
const gPanel = el(gStreet, 'g', { id: 'traffix-panel' });
el(gPanel, 'rect', { x: PANEL.x0 + BLD.shadow, y: PANEL.y0 + BLD.shadow, width: PANEL.w, height: PANEL.y1 - PANEL.y0, fill: C.rule, opacity: .55 });
el(gPanel, 'rect', { x: PANEL.x0, y: PANEL.y0, width: PANEL.w, height: PANEL.y1 - PANEL.y0, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 });
el(gPanel, 'rect', { x: PANEL.x0 + 6, y: PANEL.y0 + 6, width: PANEL.w - 12, height: PANEL.y1 - PANEL.y0 - 12, fill: 'none', stroke: C.cobalt, 'stroke-width': 1 });
line(gPanel, PANEL.x1, DEV.y, DEV.x - DEV.w / 2, DEV.y, C.cobalt, 2);
const devTag = label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(0), 'IoT device', C.cobalt);
const panelLines = [
  label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(1), 'YOLOv8', C.violet),
  label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(2), `${FPS} fps`, C.ink),
  label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(3), '', C.ink),
];
const frameCount = panelLines[2];

/* every moving part follows one clock; each lane makes whole passes per loop, so the loop has no cut */
const clamp = v => Math.min(1, Math.max(0, v));
const K = { t: 0 }, BARV = { v: 0 }, COUNT = { n: 0 };
const LOOP = { d: 1, flow: 0 }, DETECT = { at: 0 };   // set once the timeline's length is known
function renderClock() {
  let crossed = 0;
  for (const lane of LANES) lane.since = Infinity;
  for (const m of movers) {
    const lane = m.lane, f = (m.phase + K.t * lane.pass) % 1;
    m.g.setAttribute('transform', `translate(${-REACH - CAR.l + (lane.dir > 0 ? f : 1 - f) * TRAVEL},${lane.y})`);
    const passes = m.phase + K.t * lane.pass - lane.crossing;   // whole part: times this vehicle has crossed the line
    crossed += Math.floor(passes) - Math.floor(m.phase + DETECT.at / LOOP.d * lane.pass - lane.crossing);
    lane.since = Math.min(lane.since, (passes - Math.floor(passes)) * LOOP.d / lane.pass);
  }
  let latest = Infinity;
  for (const lane of LANES) {
    const u = clamp(lane.since / COUNT_LINE.pulse), [r0, r1] = COUNT_LINE.ring;
    lane.ring.setAttribute('r', r0 + (r1 - r0) * (1 - (1 - u) ** 3));
    lane.ring.setAttribute('opacity', 1 - u);
    latest = Math.min(latest, u);
  }
  countLine.setAttribute('stroke-width', COUNT_LINE.w * (2 - latest));
  events.textContent = String(K.t * LOOP.d < DETECT.at ? 0 : crossed);
  frameCount.textContent = `frame ${String(Math.floor(K.t * LOOP.d * FPS) % 10000).padStart(4, '0')}`;
  const drift = (K.t * LOOP.flow * FLOW.period) % FLOW.period;
  watched.forEach((l, k) => l.setAttribute('stroke-dashoffset', -flowDir[k] * drift));
}
function renderBar() {
  bar.setAttribute('width', (BAR.x1 - BAR.x0) * (1 - RATE_DROP * BARV.v));
  rate.setAttribute('x', BAR.x0 + (BAR.x1 - BAR.x0) * (1 - RATE_DROP * BARV.v));
  rate.textContent = `−${Math.round(100 * RATE_DROP * BARV.v)}%`;
}
const renderCount = () => { camCount.textContent = `cameras ${Math.round(COUNT.n)}`; };

/* camera moves: the width changes geometrically, so a zoom over a factor of 20 reads as steady, and the
   centre moves in step with the width. The detail drawing hands over to the map as the frame widens. */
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
    .set([gDevice, devTag, gPanel, ...panelLines, ...boxes, ...tracks, gCount], { opacity: 0 }, 0)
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

  beat('A device on the camera detects and tracks vehicles in real time.', t => {
    enter(t, gDevice, .6);
    enter(t + .4, devTag, .4);
    tl.to(boxes, { opacity: 1, duration: .3, ease: 'expo.out', stagger: .08 }, t + 1.0);
    DETECT.at = t + 1.0 + boxes.length * .08;
    enter(DETECT.at, tracks, .5);
    enter(DETECT.at + .2, gCount, .5);
    return DETECT.at + .7 - t;
  });

  hold();
  beat('YOLOv8 runs at 60 frames per second, over 50 vehicles per frame.', t => {
    leave(t, camTag);
    move(t, FRAMES.open, FRAMES.panel, MOVE);
    enter(t + MOVE - .1, gPanel, .5);
    tl.to(panelLines, { opacity: 1, duration: .5, ease: 'expo.out', stagger: .3 }, t + MOVE + .2);
    return MOVE + .2 + 2 * .3 + .5;
  });

  beat('The city\'s 21 cameras send about 25 million traffic events a day.', t => {
    leave(t, [gPanel, devTag, ...panelLines, gCount]);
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
    tl.set([gDevice, ...boxes, ...tracks], { opacity: 0 }, t + .3);
    move(t + .4, FRAMES.deployed, FRAMES.open, ZOOM_MOVE);
    enter(t + .4 + ZOOM_MOVE, camTag, .4);
    return .4 + ZOOM_MOVE + .4;
  });

  /* one clock for the traffic, the counters and the route flow, spanning the loop; each makes whole cycles in it */
  LOOP.d = tl.duration();
  for (const lane of LANES) lane.pass = Math.max(1, Math.round(LOOP.d * lane.speed / TRAVEL));
  LOOP.flow = Math.round(LOOP.d * FLOW.speed / FLOW.period);
  tl.fromTo(K, { t: 0 }, { t: 1, duration: LOOP.d, ease: 'none', immediateRender: false, onUpdate: renderClock }, 0);
}

  const film = Film.run({ svg, sub, open: FRAMES.open, setup, shots });
  renderClock(); renderBar(); renderCount();
  return film;
}
