import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* The junction is drawn in detail units, which are the units of the viewBox, with its centre at the origin. The
   city map is drawn in map units inside a group scaled by ZOOM about the junction's place J on the map, so a map
   road of half-width MAP_RW lies exactly on its detail road of half-width RW. The camera zooms between the two
   drawings by moving the viewBox alone. */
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
const CAP = FS * 0.72;                                // cap height of a label
const LABEL_BOX = { up: FS * 1.05, down: FS * 0.3 };  // a label's text box above and below its baseline
const MARK = 12, PULSE = 34;                          // camera marker half-side, radius a pulse grows to

/* detail units, origin at the junction centre */
const REACH = 1100;                                   // detail roads run this far each way, past every junction frame
const LN = RW / 2;                                    // lane centre offset from the road centre
const WALK = 5 * ZOOM;                                // pavement between a kerb and its block; the map blocks keep the same inset
const ZEBRA = { set: 5, depth: 20, w: 9 };            // pedestrian crossing: stripe length along the road, stripe width and gap
const STOP = RW + ZEBRA.set + ZEBRA.depth + 5;        // stop line distance from the junction centre, behind the crossing
/* vehicle classes seen from above: length and width */
const CLASSES = { car: { l: 60, w: 30 }, motorcycle: { l: 34, w: 14 }, bus: { l: 110, w: 34 } };
const VEH = { inset: 5, pad: 8, tick: 10, gap: 26 };  // cabin inset, bracket padding and corner length, gap in a queue
const TRACK = { n: 4, step: 16, r: 3.5 };             // earlier positions drawn behind a tracked vehicle
const EDGE = REACH + CLASSES.bus.l;                   // where moving traffic enters and leaves, past every junction frame
const TRAVEL = 2 * EDGE;                              // length of one pass
/* a right turn from the northbound lane into the eastbound lane, about the south-east corner */
const TURN = { r: RW - LN, s1: EDGE - RW };
TURN.arc = TURN.r * Math.PI / 2;
TURN.lead = 2 * RW - TURN.arc;                        // how far a turned vehicle is ahead of one that entered from the west at the same time
const BLD = { w: 200, h: 130, gap: 44, set: WALK + 16 };   // building footprints and their setback from the kerb
const CAM = { x: -140, y: -150, l: 52, w: 30 };       // the city camera on the north-west corner, facing the junction
const LENS = { x: CAM.x + CAM.l / 2 + 6, y: CAM.y };  // in the camera's own axes, before its 45 degree turn
const FOV = { half: 35, r: REACH, tint: .07 };        // field of view: half-angle in degrees, a reach past every junction frame, fill opacity
const COUNT_LINE = { x: 240, over: 10, w: 3, pulse: .6, ring: [8, 34], turn: [14, 58] };   // counting line across the east arm; the turn's line runs between these distances from the corner
const STOPPED = { x: -LN, y: 165, ring: 48, tag: [-90, 130] };   // a vehicle standing in the southbound exit lane, and its incident label
const DEVICE_NAME = 'edge device';
const DEV = { x: CAM.x, y: -270, w: 72, h: 44 };
const PANEL = { x1: DEV.x - DEV.w / 2 - 24, w: DEVICE_NAME.length * CH + 56, pad: 28, lh: 46 };
PANEL.x0 = PANEL.x1 - PANEL.w;
const LINE_Y = k => DEV.y + 11 + k * PANEL.lh;        // baselines of the device panel; line 0 is level with the device
PANEL.y0 = LINE_Y(0) - FS - 14; PANEL.y1 = LINE_Y(3) + 22;
const TALLY = { n: 12, pitch: 6, group: 5, h: 18, gap: 14 };   // tally marks per class: count, spacing, extra space after each fifth

/* map shots */
const CONGESTED = 'M520,190 H700 V360';
const FORECAST = [[700, 190], [700, 360]];            // each runs east from the end of the congestion to the next junction
const FORECAST_END = 900;
const DASH = { l: 14, gap: 10 };
const LBL = { cameras: [170, 106], congested: [680, 240], forecast: [800, 286], deployed: [520, 286] };
const TINT = [[340, 190, 700, 360], [340, 360, 520, 540]];   // deployed area
const TINT_OPACITY = .14;                             // flat fill of the deployed area, the accident-rate bar and the signal phases
const BAR = { x0: 548, x1: 848, y: 440, h: 22, tick: 6, major: 14 };
const RATE_DROP = 0.27;                               // 27% lower accident rate in deployed areas
/* the signal at the end of the congested route: the share of its cycle given to the congested approach, now and as recommended (illustrative) */
const SIGNAL = { at: [700, 360], ring: 22, y: BAR.y + 16, now: .45, to: .62, label: 36, mark: 8 };   // y: top of its bar, clear of the ring about the junction

/* a frame given in map units; its labels are ZOOM times their size in the viewBox */
const mframe = (x0, y0, x1, y1, pad = 48) => frame((x0 - J.x) * ZOOM, (y0 - J.y) * ZOOM, (x1 - J.x) * ZOOM, (y1 - J.y) * ZOOM, pad * ZOOM, FS * ZOOM);
const FRAMES = {
  open: frame(PANEL.x0, PANEL.y0, 400, 240, 30),     // the junction, the device and its panel
  wide: mframe(CITY.x0, CITY.y0, CITY.x1, CITY.y1, 36),
  district: mframe(330, 180, 910, 550),                // the congested route, its forecast and the block under them
};
const box = s => s.split(' ').map(Number);
const W_DETAIL = box(FRAMES.open)[2], W_MAP = box(FRAMES.wide)[2];

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const brackets = (p, w, h, color) => {
  const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, L = VEH.tick;
  return el(p, 'path', { d: `M${x0},${y0 + L} V${y0} H${x0 + L} M${x1 - L},${y0} H${x1} V${y0 + L} M${x1},${y1 - L} V${y1} H${x1 - L} M${x0 + L},${y1} H${x0} V${y1 - L}`, fill: 'none', stroke: color, 'stroke-width': 2 });
};
/* a pointer above a scale: a triangle whose tip rests on the scale at x = 0, solid for the chosen value and hollow for the one it replaces */
const pointer = (p, y, fill, stroke) => el(p, 'path', { d: `M${-SIGNAL.mark},${y - 2 * SIGNAL.mark} H${SIGNAL.mark} L0,${y - 2} Z`, fill, stroke, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });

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
gMap.setAttribute('transform', `scale(${ZOOM}) translate(${-J.x} ${-J.y})`);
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
for (const [x0, y0, x1, y1] of TINT) el(gTint, 'rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: C.teal, 'fill-opacity': TINT_OPACITY });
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
/* the incident the junction's device raised, carried onto the map: an orange outline about its camera */
const INCIDENT_AT = CAMERAS.findIndex(([x, y]) => x === J.x && y === J.y);
const incidentMark = el(gMap, 'rect', { id: 'traffix-incident-mark', x: J.x - MARK - 7, y: J.y - MARK - 7, width: 2 * MARK + 14, height: 2 * MARK + 14, fill: 'none', stroke: C.orange, 'stroke-width': 2.5 });
const camCount = label(gMap, ...LBL.cameras, '', C.ink, 'middle');
const congestedTag = label(gMap, ...LBL.congested, 'congested', C.orange, 'end');
const forecastTag = label(gMap, ...LBL.forecast, 'forecast', C.orange, 'middle');
label(gTint, ...LBL.deployed, 'deployed', C.teal, 'middle');

/* a ticked scale under a bar */
const ticks = (p, y) => { for (let k = 0; k <= 10; k++) { const x = BAR.x0 + k * (BAR.x1 - BAR.x0) / 10; line(p, x, y + BAR.h + 4, x, y + BAR.h + 4 + (k % 5 ? BAR.tick : BAR.major), C.ink, 1.5); } };

/* the recommended signal timing: one cycle of the signal as a bar, split between the congested approach and the
   cross street. A grey pointer keeps the current split; the cobalt pointer moves to the recommended one. */
const gSignal = el(gMap, 'g', { id: 'traffix-signal' });
el(gSignal, 'circle', { cx: SIGNAL.at[0], cy: SIGNAL.at[1], r: SIGNAL.ring, fill: 'none', stroke: C.cobalt, 'stroke-width': 2 });
label(gSignal, BAR.x0, SIGNAL.y - SIGNAL.label, 'signal timing', C.cobalt);
const phaseGo = el(gSignal, 'rect', { x: BAR.x0, y: SIGNAL.y, height: BAR.h, fill: C.teal, 'fill-opacity': TINT_OPACITY, stroke: C.teal, 'stroke-width': 2 });
const phaseStop = el(gSignal, 'rect', { y: SIGNAL.y, height: BAR.h, fill: C.rose, 'fill-opacity': TINT_OPACITY, stroke: C.rose, 'stroke-width': 2 });
ticks(gSignal, SIGNAL.y);
const splitX = v => BAR.x0 + v * (BAR.x1 - BAR.x0);
pointer(gSignal, SIGNAL.y, '#fff', C.grey).setAttribute('transform', `translate(${splitX(SIGNAL.now)},0)`);
const splitMark = pointer(gSignal, SIGNAL.y, C.cobalt, C.cobalt);

/* the accident rate in deployed areas: a ticked scale, a bar that shortens by 27%, and its live readout */
const gPlot = el(gMap, 'g', { id: 'traffix-plot' });
label(gPlot, BAR.x0, BAR.y - 30, 'accident rate', C.ink);
ticks(gPlot, BAR.y);
line(gPlot, BAR.x1, BAR.y - 8, BAR.x1, BAR.y + BAR.h + 4 + BAR.major, C.grey, 1.5, { 'stroke-dasharray': '3 3' });
const bar = el(gPlot, 'rect', { x: BAR.x0, y: BAR.y, width: BAR.x1 - BAR.x0, height: BAR.h, fill: C.teal, 'fill-opacity': TINT_OPACITY, stroke: C.teal, 'stroke-width': 2 });
const rate = label(gPlot, BAR.x1, BAR.y + BAR.h + BAR.major + 48, '', C.teal, 'middle');

/* the junction in detail */
const gStreet = group('traffix-street');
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
line(gStreet, 0, STOP, RW, STOP, C.ink, 4);          // the northbound stop line; traffic turning right passes it

/* building footprints set back from the kerb, in every corner block but the camera's */
const gBuild = el(gStreet, 'g', {});
gBuild.dataset.bleed = '';
for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1]]) {
  for (let x = RW + BLD.set; x + BLD.w <= REACH; x += BLD.w + BLD.gap) for (let y = RW + BLD.set; y + BLD.h <= REACH; y += BLD.h + BLD.gap) {
    const x0 = sx > 0 ? x : -x - BLD.w, y0 = sy > 0 ? y : -y - BLD.h;
    el(gBuild, 'rect', { x: x0, y: y0, width: BLD.w, height: BLD.h, fill: '#fff', stroke: C.rule, 'stroke-width': 2 });
    el(gBuild, 'rect', { x: x0 + 8, y: y0 + 8, width: BLD.w - 16, height: BLD.h - 16, fill: 'none', stroke: C.rule, 'stroke-width': 1 });
  }
}

/* the camera's field of view: a wedge from the lens between two dashed edges */
const gFov = el(gStreet, 'g', { transform: `rotate(45 ${CAM.x} ${CAM.y})` });
gFov.dataset.bleed = '';
const fovEdge = s => `${LENS.x + FOV.r * Math.cos(FOV.half * Math.PI / 180)},${LENS.y + s * FOV.r * Math.sin(FOV.half * Math.PI / 180)}`;
el(gFov, 'path', { d: `M${LENS.x},${LENS.y} L${fovEdge(-1)} A${FOV.r},${FOV.r} 0 0 1 ${fovEdge(1)} Z`, fill: C.cobalt, 'fill-opacity': FOV.tint });
el(gFov, 'path', { d: `M${fovEdge(-1)} L${LENS.x},${LENS.y} L${fovEdge(1)}`, fill: 'none', stroke: C.cobalt, 'stroke-width': 1.5, 'stroke-dasharray': '8 7' });

/* a vehicle of one class in outline, drawn along the x axis with its front towards +x: a car with its cabin,
   a motorcycle with its handlebar and rider, a bus with its roof and two hatches */
function vehicle(p, cls) {
  const { l, w } = CLASSES[cls], g = el(p, 'g', {});
  if (cls === 'motorcycle') {
    el(g, 'rect', { x: -l / 2, y: -w / 4, width: l, height: w / 2, rx: w / 4, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
    line(g, l / 2 - 8, -w / 2, l / 2 - 8, w / 2, C.ink, 2, { 'stroke-linecap': 'round' });
    el(g, 'circle', { cx: -3, cy: 0, r: w / 2 - 1.5, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
    return g;
  }
  el(g, 'rect', { x: -l / 2, y: -w / 2, width: l, height: w, rx: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(g, 'rect', { x: -l / 2 + VEH.inset, y: -w / 2 + VEH.inset, width: l - 2 * VEH.inset, height: w - 2 * VEH.inset, rx: 3, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
  if (cls === 'bus') for (const x of [-l / 4, l / 4]) el(g, 'rect', { x: x - 8, y: -6, width: 16, height: 12, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
  return g;
}

/* Once the device runs, every vehicle takes detection brackets, and a moving one trails its earlier positions. */
const gTracks = el(gStreet, 'g', { id: 'traffix-tracks' });
gTracks.dataset.bleed = '';
const gCars = el(gStreet, 'g', {});
gCars.dataset.bleed = '';            // traffic runs on past the edge of the junction shots
const boxes = [];
const detected = (cls) => {
  const g = vehicle(gCars, cls), { l, w } = CLASSES[cls], b = brackets(g, l + 2 * VEH.pad, w + 2 * VEH.pad, C.teal);
  boxes.push(b);
  return { g, box: b };
};
/* southbound traffic waiting at its stop line, one vehicle of each class */
['motorcycle', 'car', 'bus'].reduce((y, cls) => {
  detected(cls).g.setAttribute('transform', `translate(${-LN},${y - CLASSES[cls].l / 2}) rotate(90)`);
  return y - CLASSES[cls].l - VEH.gap;
}, -STOP - 2 * VEH.pad - 4);
const stopped = detected('car');
stopped.g.setAttribute('transform', `translate(${STOPPED.x},${STOPPED.y}) rotate(90)`);

/* moving traffic. A path gives a vehicle's place and heading at distance s into its pass: eastbound south of the
   centre line, westbound north of it, and a right turn from the south arm that joins the eastbound lane. */
const PATHS = {
  east: s => ({ x: -EDGE + s, y: LN, a: 0 }),
  west: s => ({ x: EDGE - s, y: -LN, a: 180 }),
  turn: s => {
    if (s <= TURN.s1) return { x: LN, y: EDGE - s, a: -90 };
    if (s >= TURN.s1 + TURN.arc) return { x: RW + s - TURN.s1 - TURN.arc, y: LN, a: 0 };
    const q = (s - TURN.s1) / TURN.r;
    return { x: RW - TURN.r * Math.cos(q), y: RW - TURN.r * Math.sin(q), a: -90 + q * 180 / Math.PI };
  },
};
/* where on its pass a vehicle crosses a counting line */
const CROSS = {
  east: [{ counter: 'east', s: COUNT_LINE.x + EDGE }],
  west: [{ counter: 'west', s: EDGE - COUNT_LINE.x }],
  turn: [{ counter: 'turn', s: TURN.s1 + TURN.arc / 2 }, { counter: 'east', s: COUNT_LINE.x + EDGE - TURN.lead }],
};
const FLOWS = { east: { speed: 170 }, west: { speed: 150 } };
/* the turning vehicle takes the fourth eastbound slot, so it joins the lane between two vehicles */
const movers = [
  ['car', 'east', 'east', 0], ['motorcycle', 'east', 'east', 1 / 4], ['bus', 'east', 'east', 2 / 4], ['car', 'turn', 'east', 3 / 4 - TURN.lead / TRAVEL],
  ['bus', 'west', 'west', 0], ['car', 'west', 'west', 1 / 3], ['motorcycle', 'west', 'west', 2 / 3],
].map(([cls, path, flow, phase]) => ({
  cls, path: PATHS[path], marks: CROSS[path], flow: FLOWS[flow], phase, g: detected(cls).g,
  back: CLASSES[cls].l / 2 + VEH.pad + TRACK.step,
  dots: Array.from({ length: TRACK.n }, (_, k) => el(gTracks, 'circle', { r: TRACK.r, fill: C.teal, opacity: 1 - k / TRACK.n })),
}));

/* the counting lines: one across both lanes of the east arm with a count for each lane on its own side, and one
   across the turn. A line thickens and a ring spreads from each crossing. */
const gCount = el(gStreet, 'g', { id: 'traffix-count' });
const countLine = line(gCount, COUNT_LINE.x, -RW - COUNT_LINE.over, COUNT_LINE.x, RW + COUNT_LINE.over, C.teal, COUNT_LINE.w, { 'stroke-dasharray': '10 7' });
const DIAG = Math.SQRT1_2, [T0, T1] = COUNT_LINE.turn;
const turnLine = line(gCount, RW - T0 * DIAG, RW - T0 * DIAG, RW - T1 * DIAG, RW - T1 * DIAG, C.teal, COUNT_LINE.w, { 'stroke-dasharray': '10 7' });
const TURN_TAG = { x: RW + 12, y: RW + 16 + CAP };    // on the south-east corner's pavement
el(gCount, 'path', { d: `M${TURN_TAG.x + 3},${TURN_TAG.y - 1} v-9 q0,-8 8,-8 h6 m-5,-5 l5,5 l-5,5`, fill: 'none', stroke: C.teal, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const COUNTERS = {
  east: { at: [COUNT_LINE.x, LN], line: countLine, text: label(gCount, COUNT_LINE.x, RW + COUNT_LINE.over + 10 + LABEL_BOX.up, '', C.teal, 'middle') },
  west: { at: [COUNT_LINE.x, -LN], line: countLine, text: label(gCount, COUNT_LINE.x, -RW - COUNT_LINE.over - 10 - LABEL_BOX.down, '', C.teal, 'middle') },
  turn: { at: [RW - TURN.r * DIAG, RW - TURN.r * DIAG], line: turnLine, text: label(gCount, TURN_TAG.x + 24, TURN_TAG.y, '', C.teal) },
};
for (const c of Object.values(COUNTERS)) c.ring = el(gCount, 'circle', { cx: c.at[0], cy: c.at[1], r: COUNT_LINE.ring[0], fill: 'none', stroke: C.teal, 'stroke-width': 2 });

/* the incident: the time the standing vehicle has not moved fills a ring about it; when the ring closes its
   brackets turn orange and the incident is raised */
const dwell = el(gStreet, 'circle', { id: 'traffix-dwell', cx: STOPPED.x, cy: STOPPED.y, r: STOPPED.ring, fill: 'none', stroke: C.orange, 'stroke-width': 2.5, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, transform: `rotate(-90 ${STOPPED.x} ${STOPPED.y})` });
const alarm = el(gStreet, 'circle', { cx: STOPPED.x, cy: STOPPED.y, r: STOPPED.ring, fill: 'none', stroke: C.orange, 'stroke-width': 2 });
const incidentTag = label(gStreet, ...STOPPED.tag, 'incident', C.orange, 'end');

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

/* the device's panel. It first shows what the device runs, how fast, and a frame counter that advances 60 times
   a second; then one row per vehicle class, with a tally mark for each vehicle of that class counted. It is an
   opaque card, so the block's edge does not show through it. */
const FPS = 60;
const gPanel = el(gStreet, 'g', { id: 'traffix-panel' });
el(gPanel, 'rect', { x: PANEL.x0, y: PANEL.y0, width: PANEL.w, height: PANEL.y1 - PANEL.y0, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 });
el(gPanel, 'rect', { x: PANEL.x0 + 6, y: PANEL.y0 + 6, width: PANEL.w - 12, height: PANEL.y1 - PANEL.y0 - 12, fill: 'none', stroke: C.cobalt, 'stroke-width': 1 });
line(gPanel, PANEL.x1, DEV.y, DEV.x - DEV.w / 2, DEV.y, C.cobalt, 2);
const devTag = label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(0), DEVICE_NAME, C.cobalt);
const panelLines = [
  label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(1), 'YOLOv8', C.violet),
  label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(2), `${FPS} fps`, C.ink),
  label(gStreet, PANEL.x0 + PANEL.pad, LINE_Y(3), '', C.ink),
];
const frameCount = panelLines[2];
const gTally = el(gStreet, 'g', { id: 'traffix-tally' });
const tally = {};
Object.keys(CLASSES).forEach((cls, k) => {
  const y = LINE_Y(k + 1) - CAP / 2, x = PANEL.x0 + PANEL.pad + CLASSES.bus.l + TALLY.gap;
  vehicle(gTally, cls).setAttribute('transform', `translate(${PANEL.x0 + PANEL.pad + CLASSES.bus.l / 2},${y})`);
  tally[cls] = { n: 0, marks: Array.from({ length: TALLY.n }, (_, i) => { const at = x + i * TALLY.pitch + Math.floor(i / TALLY.group) * TALLY.pitch; return line(gTally, at, y - TALLY.h / 2, at, y + TALLY.h / 2, C.teal, 2.5); }) };
});

/* every moving part follows one clock; each flow makes whole passes per loop, so the loop has no cut */
const clamp = v => Math.min(1, Math.max(0, v));
const K = { t: 0 }, BARV = { v: 0 }, COUNT = { n: 0 }, SPLIT = { v: 0 };
const LOOP = { d: 1, flow: 0 }, COUNTING = { at: 0 };   // set once the timeline's length is known
function renderClock() {
  const now = K.t * LOOP.d, counting = now >= COUNTING.at;
  for (const c of Object.values(COUNTERS)) { c.n = 0; c.since = Infinity; }
  for (const row of Object.values(tally)) row.n = 0;
  for (const m of movers) {
    const passes = m.phase + K.t * m.flow.pass, s = (passes - Math.floor(passes)) * TRAVEL, p = m.path(s);
    m.g.setAttribute('transform', `translate(${p.x},${p.y}) rotate(${p.a})`);
    m.dots.forEach((d, k) => { const q = m.path(s - m.back - k * TRACK.step); d.setAttribute('cx', q.x); d.setAttribute('cy', q.y); });
    for (const mark of m.marks) {
      const made = passes - mark.s / TRAVEL;                // whole part: times this vehicle has crossed the line
      const n = counting ? Math.floor(made) - Math.floor(m.phase + COUNTING.at / LOOP.d * m.flow.pass - mark.s / TRAVEL) : 0;
      const c = COUNTERS[mark.counter];
      c.n += n;
      c.since = Math.min(c.since, (made - Math.floor(made)) * LOOP.d / m.flow.pass);
      if (mark.counter !== 'turn') tally[m.cls].n += n;      // the east arm's line counts each vehicle once, by class
    }
  }
  const fresh = new Map();
  for (const c of Object.values(COUNTERS)) {
    const u = clamp(c.since / COUNT_LINE.pulse), [r0, r1] = COUNT_LINE.ring;
    c.ring.setAttribute('r', r0 + (r1 - r0) * (1 - (1 - u) ** 3));
    c.ring.setAttribute('opacity', 1 - u);
    c.text.textContent = String(c.n);
    fresh.set(c.line, Math.min(u, fresh.has(c.line) ? fresh.get(c.line) : 1));
  }
  for (const [l, u] of fresh) l.setAttribute('stroke-width', COUNT_LINE.w * (2 - u));
  for (const [cls, row] of Object.entries(tally)) {
    if (row.n > row.marks.length) throw new Error(`Traffix tally for ${cls} needs ${row.n} marks, has ${row.marks.length}`);
    row.marks.forEach((l, i) => l.setAttribute('opacity', i < row.n ? 1 : 0));
  }
  frameCount.textContent = `frame ${String(Math.floor(now * FPS) % 10000).padStart(4, '0')}`;
  const drift = (K.t * LOOP.flow * FLOW.period) % FLOW.period;
  watched.forEach((l, k) => l.setAttribute('stroke-dashoffset', -flowDir[k] * drift));
}
function renderBar() {
  bar.setAttribute('width', (BAR.x1 - BAR.x0) * (1 - RATE_DROP * BARV.v));
  rate.setAttribute('x', BAR.x0 + (BAR.x1 - BAR.x0) * (1 - RATE_DROP * BARV.v));
  rate.textContent = `−${Math.round(100 * RATE_DROP * BARV.v)}%`;
}
function renderSplit() {
  const x = splitX(SIGNAL.now + (SIGNAL.to - SIGNAL.now) * SPLIT.v);
  phaseGo.setAttribute('width', x - BAR.x0);
  phaseStop.setAttribute('x', x); phaseStop.setAttribute('width', BAR.x1 - x);
  splitMark.setAttribute('transform', `translate(${x},0)`);
}
const renderCount = () => { camCount.textContent = `cameras ${Math.round(COUNT.n)}`; };

/* camera moves: the width changes geometrically, so a zoom over a factor of 20 reads as steady, and the
   centre moves in step with the width. The detail drawing hands over to the map as the frame widens. */
const S_EDGE = Math.log(2 * REACH / W_DETAIL * 0.9) / Math.log(W_MAP / W_DETAIL), FADE = .18;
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
/* the junction as the film opens: no device, nothing detected, no incident */
function reset(tl, t) {
  tl.set([gDevice, devTag, gPanel, ...panelLines, gTally, ...boxes, gTracks, gCount, dwell, alarm, incidentTag], { opacity: 0 }, t)
    .set(dwell, { attr: { 'stroke-dashoffset': 1 } }, t)
    .set(stopped.box, { attr: { stroke: C.teal } }, t);
}

function setup({ tl, redraw }) {
  redraw(renderCount);
  redraw(renderSplit);
  redraw(renderBar);
  redraw(renderClock);
  tl.set(gStreet, { opacity: 1 }, 0).set(gMap, { opacity: 0 }, 0)
    .set([gTint, ...watched, ...dashes.flat(), ...rings, ...marks, incidentMark, camCount, congestedTag, forecastTag, gSignal, gPlot], { opacity: 0 }, 0)
    .set(congested, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(camTag, { opacity: 1 }, 0)
    .set(BARV, { v: 0 }, 0).set(COUNT, { n: 0 }, 0).set(SPLIT, { v: 0 }, 0);
  reset(tl, 0);
}

function shots({ tl, beat, enter, leave, draw, hold, redraw }) {
  /* the camera is drawn by the latest move that has started; before the first, the opening frame stands */
  const moves = [];
  const move = (at, from, to, dur) => {
    const m = { at, A: box(from), B: box(to), p: { k: 0 } };
    moves.push(m);
    tl.fromTo(m.p, { k: 0 }, { k: 1, duration: dur, ease: 'expo.inOut', immediateRender: false }, at);
  };
  redraw(() => {
    const now = tl.time();
    let current = null;
    for (const m of moves) if (m.at <= now && (!current || m.at >= current.at)) current = m;
    if (current) view(current.A, current.B, current.p.k);
  });
  const MOVE = 1.4, ZOOM_MOVE = 2.2;
  const CUE = { turn: 0, west: 0 };                     // when the first turn and the first westbound crossing are counted

  beat('An edge device on a Da Nang city camera detects and tracks every vehicle.', t => {
    enter(t + .8, gDevice, .6);
    enter(t + 1.2, devTag, .4);
    tl.to(boxes, { opacity: 1, duration: .3, ease: 'expo.out', stagger: .07 }, t + 1.8);
    const tracked = t + 1.8 + boxes.length * .07;
    enter(tracked, gTracks, .5);
    return tracked + .5 - t;
  });

  beat('YOLOv8 runs at 60 frames per second, over 50 vehicles per frame.', t => {
    leave(t, camTag);
    enter(t + .2, gPanel, .5);
    tl.to(panelLines, { opacity: 1, duration: .5, ease: 'expo.out', stagger: .3 }, t + .6);
    return .6 + 2 * .3 + .5;
  });

  hold();
  beat('It classifies each vehicle and counts every lane and turn.', t => {
    leave(t, panelLines);
    enter(t + .4, gTally, .5);
    COUNTING.at = t + .6;
    enter(COUNTING.at, gCount, .5);
    CUE.west = COUNTING.at + .7; CUE.turn = COUNTING.at + 1.5;
    return 1.2;
  });

  beat('A stopped vehicle, a collision or a wrong-way driver raises an incident.', t => {
    const raised = t + .3 + 1.5;
    tl.set(dwell, { opacity: 1 }, t + .3)
      .to(dwell, { attr: { 'stroke-dashoffset': 0 }, duration: 1.5, ease: 'none' }, t + .3)
      .to(stopped.box, { attr: { stroke: C.orange }, duration: .3 }, raised)
      .fromTo(alarm, { attr: { r: STOPPED.ring }, opacity: 1 }, { attr: { r: STOPPED.ring + 30 }, opacity: 0, duration: .9, ease: 'expo.out', immediateRender: false }, raised);
    enter(raised + .1, incidentTag, .4);
    return raised + .9 - t;
  });

  beat('The platform fuses 21 cameras, about 25 million events a day, into one live map.', t => {
    leave(t, [gPanel, devTag, gTally, gCount, dwell, incidentTag]);
    move(t + .4, FRAMES.open, FRAMES.wide, ZOOM_MOVE);
    const t1 = t + .4 + ZOOM_MOVE, each = .05;
    tl.to(marks, { opacity: 1, duration: .4, ease: 'expo.out', stagger: each }, t1);
    enter(t1, camCount, .4);
    tl.fromTo(COUNT, { n: 0 }, { n: CAMERA_COUNT, duration: CAMERA_COUNT * each, ease: 'none', immediateRender: false }, t1);
    enter(t1 + INCIDENT_AT * each + .3, incidentMark, .4);
    tl.to(watched, { opacity: 1, duration: .4, ease: 'expo.out', stagger: .03 }, t1 + .5);
    const t2 = t1 + CAMERA_COUNT * each + .2;
    rings.forEach((r, k) => tl.fromTo(r, { attr: { r: MARK }, opacity: 1 }, { attr: { r: PULSE }, opacity: 0, duration: 1.2, ease: 'expo.out', immediateRender: false }, t2 + (k % 7) * .12));
    return t2 + 6 * .12 + 1.2 - t;
  });

  beat('It forecasts congestion across more than 200 city routes.', t => {
    leave(t, [camCount, incidentMark]);
    draw(t + .3, congested, 1.2);
    enter(t + 1.5, congestedTag, .4);
    dashes.forEach((row, k) => tl.to(row, { opacity: 1, duration: .3, ease: 'expo.out' }, t + 1.7 + k * .12));
    enter(t + 1.7 + dashes.length * .12 + .2, forecastTag, .4);
    return 1.7 + dashes.length * .12 + .6;
  });

  beat('It recommends signal timing changes to the city\'s operators.', t => {
    move(t, FRAMES.wide, FRAMES.district, MOVE);
    enter(t + MOVE, gSignal, .5);
    tl.fromTo(SPLIT, { v: 0 }, { v: 1, duration: 1.2, ease: 'expo.inOut', immediateRender: false }, t + MOVE + .6);
    return MOVE + .6 + 1.2;
  });

  beat('Areas where it is deployed recorded a 27% lower accident rate.', t => {
    leave(t, [congested, ...dashes.flat(), congestedTag, forecastTag, ...watched, gSignal]);
    enter(t + .4, gTint, .6);
    enter(t + .6, gPlot, .5);
    tl.fromTo(BARV, { v: 0 }, { v: 1, duration: 2.2, ease: 'power2.inOut', immediateRender: false }, t + .6);
    return .6 + 2.2;
  });

  beat('', t => {
    leave(t, [gTint, gPlot, ...marks]);
    reset(tl, t + .3);
    move(t + .4, FRAMES.district, FRAMES.open, ZOOM_MOVE);
    enter(t + .4 + ZOOM_MOVE, camTag, .4);
    return .4 + ZOOM_MOVE + .4;
  });

  /* one clock for the traffic, the counters and the route flow, spanning the loop; each makes whole cycles in it */
  LOOP.d = tl.duration();
  for (const flow of Object.values(FLOWS)) flow.pass = Math.max(1, Math.round(LOOP.d * flow.speed / TRAVEL));
  LOOP.flow = Math.round(LOOP.d * FLOW.speed / FLOW.period);
  /* each flow is phased as a whole so that one of its vehicles is counted soon after counting starts */
  const cue = (flow, m, mark, at) => {
    const made = m.phase + at / LOOP.d * flow.pass - mark.s / TRAVEL, shift = Math.ceil(made) - made;
    for (const o of movers) if (o.flow === flow) o.phase += shift;
  };
  const turning = movers.find(m => m.marks === CROSS.turn), westbound = movers.find(m => m.marks === CROSS.west);
  cue(FLOWS.east, turning, CROSS.turn[0], CUE.turn);
  cue(FLOWS.west, westbound, CROSS.west[0], CUE.west);
  tl.fromTo(K, { t: 0 }, { t: 1, duration: LOOP.d, ease: 'none', immediateRender: false }, 0);
}

  const film = Film.run({ svg, sub, open: FRAMES.open, setup, shots });
  renderClock(); renderBar(); renderSplit(); renderCount();
  return film;
}
