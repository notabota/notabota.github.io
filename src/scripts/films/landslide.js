import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* A survey sheet: the map with its neat line, and in its east margin the north arrow over the risk key, with the
   scale bar, the push notification and the count of active alerts under the map. A slope stands wholly inside the east of the map, drawn
   as contours, with ground sensors on it; the risk levels fill the ground between those contours. Buildings line
   the roads off the slope, and the middle road crosses the slope's high-risk ground. The resident stands on that
   road at the foot of the slope, and the safe points lie on roads off the slope. The sensor readings, the rainfall forecast and the risk the model computes from them are
   charted under the sheet. A shot holds either the whole sheet or the whole chart. The terrain, the buildings, the
   readings and the risk levels are illustrative. */
const CH = FS * 0.6;                                 // advance of one IBM Plex Mono character at FS
const CAP = FS * 0.72, DESCENT = FS * 0.25;          // cap height and descender depth of a label
const MAP = { x: 120, y: 120, w: 680, h: 420, neat: 6, tick: 34 };
const ROAD = { half: 10 };
const ROAD_Y = [MAP.y + 70, MAP.y + 210, MAP.y + 360];
const ROAD_X = [MAP.x + 80, MAP.x + 320, MAP.x + 620];    // cross roads run only between the first and last road
const HILL = { x: MAP.x + 486, y: MAP.y + 180, rx: 74, ry: 78 };
const WOBBLE = [.07, .05];                           // amplitudes of the two waves that bend each contour
const CONTOURS = [.22, .48, .75, 1.05, 1.35];        // contour radii in units of the slope's radii
const LEVELS = [{ contour: 4, tint: .09 }, { contour: 3, tint: .11 }, { contour: 2, tint: .12, hatch: true }];   // lowest first; each lies over the ones before it
const HIGH = LEVELS[LEVELS.length - 1].contour, OUTER = LEVELS[0].contour;
const SLOPE_EDGE = CONTOURS[CONTOURS.length - 1] * (1 + WOBBLE[0] + WOBBLE[1]) + .1;   // no contour reaches this radius
const SENSORS = [[.35, -2.2], [.62, -.6], [.62, 3.0], [.9, -1.7], [.9, -.1], [1.2, -2.6]];   // each sensor's radius on the slope and its bearing
const NORTH = { x: MAP.x + MAP.w + 50, y: MAP.y + 60, h: 64, w: 14 };
const BAR = { x: MAP.x, y: MAP.y + MAP.h + 24, seg: 50, n: 4, h: 10 };
const COUNT_Y = BAR.y + BAR.h + 12;                  // baseline of the count of active alerts
const KEY = { x: NORTH.x - 15, y: MAP.y + 190, w: 30, sh: 40, gap: 16 };   // a column of swatches, highest on top
const YOU = [MAP.x + 420, ROAD_Y[1]];
const PIN = { dot: 10, halo: 34, fix: 70, pulse: 6, moving: 13 };   // the accuracy ring closes from `fix` to `halo`
/* the safe points: the first is the closest in a straight line, across the slope; the second is the nearest by
   roads that stay off the high-risk ground */
const SAFE = [[ROAD_X[2], ROAD_Y[1]], [MAP.x + 140, ROAD_Y[2]], [ROAD_X[0], ROAD_Y[0]]];
const SAFE_HALF = 11;
const SAFE_TAG = { y: SAFE[1][1] + ROAD.half + 38, half: 5 * CH };   // "safe point", centred under its marker
const SEARCH_R = Math.hypot(SAFE[0][0] - YOU[0], SAFE[0][1] - YOU[1]);
const ROUTE = [YOU, [ROAD_X[1], YOU[1]], [ROAD_X[1], SAFE[1][1]], SAFE[1]];
const STOP = SAFE_HALF + PIN.moving + 6;             // the resident's marker stops this short of the safe point
const TRAVEL = ROUTE.slice(0, -1).concat([[SAFE[1][0] + STOP, SAFE[1][1]]]);
const SPEED = 190;                                   // world units per second along the route
const NOTE = { w: 20 * CH + 96, h: 80, pad: 20, icon: 40, slide: 12 };   // holds its 20-character line beside the icon
NOTE.x = MAP.x + MAP.w + MAP.neat - NOTE.w; NOTE.y = MAP.y + MAP.h + MAP.neat + 6;   // under the sheet, beside the scale bar
const LEADER = 16;                                   // half-width of the lane the note's leader keeps clear of buildings
const ALERTS = [[MAP.x + 570, ROAD_Y[1]], [MAP.x + 492, MAP.y + 240], [MAP.x + 528, MAP.y + 265], [MAP.x + 446, MAP.y + 252]];   // other residents on the risk ground
const LOT = { setback: 10, gap: 8, inset: 12, widths: [34, 26, 44, 30, 38], depths: [24, 30, 20, 28] };
/* the chart: one row each for the three readings and the risk, on a shared time axis that runs past the present
   into the forecast */
const CHART = { x: 150, y: 800, pitch: 76, band: 52, x1: 870, now: .62, bars: 26, bar: 10, samples: 60, threshold: .55 };
CHART.x0 = CHART.x + 'soil moisture'.length * CH + 24;
CHART.nowX = CHART.x0 + CHART.now * (CHART.x1 - CHART.x0);
CHART.top = CHART.y - CHART.band / 2 - 14 - FS; CHART.bottom = CHART.y + 3 * CHART.pitch + CHART.band / 2 + 12;

/* where a point lies on the slope: its radius in units of the slope's radii, against each contour's at that bearing */
const contourAt = (k, a) => CONTOURS[k] * (1 + WOBBLE[0] * Math.sin(3 * a + .6 + k) + WOBBLE[1] * Math.cos(5 * a - k));
const inside = (k, [x, y]) => { const nx = (x - HILL.x) / HILL.rx, ny = (y - HILL.y) / HILL.ry; return Math.hypot(nx, ny) < contourAt(k, Math.atan2(ny, nx)); };
if (!inside(OUTER, YOU) || inside(HIGH, YOU)) throw new Error('Landslide resident must stand on risk ground outside the high-risk level');
if (SAFE.some(p => inside(OUTER, p))) throw new Error('Landslide safe point lies on the slope');
if (ROUTE.some(p => inside(HIGH, p))) throw new Error('Landslide route enters high-risk ground');
if (ALERTS.some(p => !inside(OUTER, p))) throw new Error('Landslide alert lies off the risk ground');
/* where the road to the closest safe point enters the high-risk ground */
let blockX = YOU[0];
while (!inside(HIGH, [blockX, YOU[1]])) { if (++blockX > SAFE[0][0]) throw new Error('Landslide road to the closest safe point misses the high-risk ground'); }

const FRAMES = {
  sheet: frame(MAP.x - MAP.neat, MAP.y - MAP.neat, KEY.x + KEY.w + KEY.gap + 4 * CH, NOTE.y + NOTE.h, 40),
  chart: frame(CHART.x, CHART.top, CHART.x1, CHART.bottom),
};
const edges = f => { const [x, y, w, h] = f.split(' ').map(Number); return { y0: y, y1: y + h }; };
if (edges(FRAMES.sheet).y1 >= CHART.top || edges(FRAMES.chart).y0 <= NOTE.y + NOTE.h) throw new Error('Landslide sheet and chart shots reach each other');

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const stroked = (p, d, stroke, w = 2, extra = {}) => el(p, 'path', Object.assign({ d, fill: 'none', stroke, 'stroke-width': w }, extra));
const drawn = { pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 };   // a path revealed along its length

const defs = el(svg, 'defs', {});
const hatch = el(defs, 'pattern', { id: 'landslide-hatch', patternUnits: 'userSpaceOnUse', width: 10, height: 10, patternTransform: 'rotate(45)' });
line(hatch, 0, 0, 0, 10, C.rose, 1.5);

const gMap = group('landslide-map');
gMap.dataset.bleed = '';
el(gMap, 'rect', { x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h, fill: '#fff', stroke: 'none' });

/* buildings: a row of lots on each side of every through road, left out on the slope, beside the cross roads, and
   wherever a label will stand */
const onSlope = (x, y) => Math.hypot((x - HILL.x) / HILL.rx, (y - HILL.y) / HILL.ry) < SLOPE_EDGE;
const CLEAR = [
  [YOU[0] - LEADER, YOU[1], YOU[0] + LEADER, MAP.y + MAP.h],
  [SAFE[1][0] - SAFE_TAG.half - 8, SAFE[1][1], SAFE[1][0] + SAFE_TAG.half + 8, MAP.y + MAP.h],
  ...ROAD_X.map(x => [x - ROAD.half - LOT.setback, ROAD_Y[0], x + ROAD.half + LOT.setback, ROAD_Y[2]]),
];
const gBuildings = group('landslide-buildings');
ROAD_Y.forEach((ry, row) => [-1, 1].forEach((side, s) => {
  let x = MAP.x + LOT.inset;
  for (let n = 0; ; n++) {
    const w = LOT.widths[(n + 2 * row + s) % LOT.widths.length], d = LOT.depths[(n + row + 2 * s) % LOT.depths.length];
    if (x + w > MAP.x + MAP.w - LOT.inset) break;
    const y = side < 0 ? ry - ROAD.half - LOT.setback - d : ry + ROAD.half + LOT.setback;
    const blocked = CLEAR.some(([x0, y0, x1, y1]) => x < x1 && x + w > x0 && y < y1 && y + d > y0)
      || [[x, y], [x + w, y], [x, y + d], [x + w, y + d]].some(([px, py]) => onSlope(px, py));
    if (!blocked) el(gBuildings, 'rect', { x, y, width: w, height: d, fill: C.pale, stroke: C.rule, 'stroke-width': 1 });
    x += w + LOT.gap;
  }
}));

/* each contour is the slope's ellipse bent by two waves; the risk levels reuse the same outlines */
const outline = k => {
  let d = '';
  for (let i = 0; i <= 96; i++) {
    const a = i / 96 * 2 * Math.PI, s = contourAt(k, a);
    d += `${i ? 'L' : 'M'}${(HILL.x + Math.cos(a) * s * HILL.rx).toFixed(1)},${(HILL.y + Math.sin(a) * s * HILL.ry).toFixed(1)}`;
  }
  return d + 'Z';
};

/* a risk level is drawn as its own tint over every lower level's, on the map and in the key alike */
const gHeat = group('landslide-heat');
const bands = LEVELS.map(lv => {
  const g = el(gHeat, 'g', {});
  el(g, 'path', { d: outline(lv.contour), fill: C.rose, 'fill-opacity': lv.tint });
  if (lv.hatch) el(g, 'path', { d: outline(lv.contour), fill: 'url(#landslide-hatch)' });
  return g;
});

const gContours = group('landslide-contours');
const contours = CONTOURS.map((_, k) => el(gContours, 'path', { d: outline(k), fill: 'none', stroke: C.bar, 'stroke-width': k % 2 ? 1.2 : 1.8, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 0 }));
el(gContours, 'path', { d: `M${HILL.x},${HILL.y - 7} L${HILL.x + 7},${HILL.y + 5} H${HILL.x - 7} Z`, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });

/* roads: double rails with a dotted centre line; every outline first, then every fill, so junctions stay open */
const gRoads = group('landslide-roads');
gRoads.dataset.bleed = '';
const roads = ROAD_Y.map(y => `M${MAP.x},${y} H${MAP.x + MAP.w}`).concat(ROAD_X.map(x => `M${x},${ROAD_Y[0]} V${ROAD_Y[2]}`)).join(' ');
el(gRoads, 'path', { d: roads, fill: 'none', stroke: C.ink, 'stroke-width': 2 * ROAD.half + 3 });
el(gRoads, 'path', { d: roads, fill: 'none', stroke: '#fff', 'stroke-width': 2 * ROAD.half });
el(gRoads, 'path', { d: roads, fill: 'none', stroke: C.rule, 'stroke-width': 2, 'stroke-dasharray': '2 8', 'stroke-linecap': 'round' });
el(gRoads, 'rect', { x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
el(gRoads, 'rect', { x: MAP.x - MAP.neat, y: MAP.y - MAP.neat, width: MAP.w + 2 * MAP.neat, height: MAP.h + 2 * MAP.neat, fill: 'none', stroke: C.ink, 'stroke-width': 1 });

/* the ground sensors: a staked station at each point of the slope, and the ring it sends out with a reading */
const gSensors = group('landslide-sensors');
const sensors = SENSORS.map(([s, a]) => {
  const x = HILL.x + Math.cos(a) * s * HILL.rx, y = HILL.y + Math.sin(a) * s * HILL.ry, g = el(gSensors, 'g', {});
  const ping = el(g, 'circle', { cx: x, cy: y, r: 7, fill: 'none', stroke: C.cobalt, 'stroke-width': 1.5 });
  line(g, x, y, x, y + 11, C.ink, 2);
  el(g, 'rect', { x: x - 6, y: y - 6, width: 12, height: 12, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(g, 'circle', { cx: x, cy: y, r: 2, fill: C.cobalt });
  return { g, ping, origin: `${x} ${y}` };
});

/* the sheet's furniture: ticks on the neat line, the north arrow and the scale bar */
const gSheet = group('landslide-sheet');
for (let x = MAP.x + MAP.tick; x < MAP.x + MAP.w; x += MAP.tick) for (const y of [MAP.y - MAP.neat, MAP.y + MAP.h]) line(gSheet, x, y, x, y + MAP.neat, C.ink, 1);
for (let y = MAP.y + MAP.tick; y < MAP.y + MAP.h; y += MAP.tick) for (const x of [MAP.x - MAP.neat, MAP.x + MAP.w]) line(gSheet, x, y, x + MAP.neat, y, C.ink, 1);
label(gSheet, NORTH.x, NORTH.y - 14, 'N', C.ink, 'middle');
el(gSheet, 'path', { d: `M${NORTH.x},${NORTH.y} L${NORTH.x + NORTH.w / 2},${NORTH.y + NORTH.h} L${NORTH.x},${NORTH.y + NORTH.h * .78} Z`, fill: C.ink, stroke: C.ink, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
el(gSheet, 'path', { d: `M${NORTH.x},${NORTH.y} L${NORTH.x - NORTH.w / 2},${NORTH.y + NORTH.h} L${NORTH.x},${NORTH.y + NORTH.h * .78} Z`, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
for (let k = 0; k < BAR.n; k++) el(gSheet, 'rect', { x: BAR.x + k * BAR.seg, y: BAR.y, width: BAR.seg, height: BAR.h, fill: k % 2 ? '#fff' : C.ink, stroke: C.ink, 'stroke-width': 1.5 });
for (let k = 0; k <= 2 * BAR.n; k++) line(gSheet, BAR.x + k * BAR.seg / 2, BAR.y - (k % 2 ? 4 : 8), BAR.x + k * BAR.seg / 2, BAR.y, C.ink, 1.2);

/* the key: the three levels on a ticked scale, each swatch tinted as its level is on the map */
const gKey = group('landslide-key');
const keyBottom = KEY.y + LEVELS.length * KEY.sh;
const keySwatches = LEVELS.map((lv, k) => {
  const g = el(gKey, 'g', {}), box = { x: KEY.x, y: keyBottom - (k + 1) * KEY.sh, width: KEY.w, height: KEY.sh };
  for (const under of LEVELS.slice(0, k + 1)) el(g, 'rect', Object.assign({ fill: C.rose, 'fill-opacity': under.tint }, box));
  if (lv.hatch) el(g, 'rect', Object.assign({ fill: 'url(#landslide-hatch)' }, box));
  return g;
});
el(gKey, 'rect', { x: KEY.x, y: KEY.y, width: KEY.w, height: LEVELS.length * KEY.sh, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 });
for (let k = 0; k <= 2 * LEVELS.length; k++) line(gKey, KEY.x + KEY.w, KEY.y + k * KEY.sh / 2, KEY.x + KEY.w + (k % 2 ? 5 : 9), KEY.y + k * KEY.sh / 2, C.ink, 1.2);
label(gKey, KEY.x + KEY.w + KEY.gap, KEY.y + KEY.sh / 2 + 11, 'high', C.grey);
label(gKey, KEY.x + KEY.w + KEY.gap, keyBottom - KEY.sh / 2 + 11, 'low', C.grey);

/* the search: one line toward each safe point, every tip riding the range ring as it grows from the resident;
   the ring stops at the first safe point a line reaches */
const gSpokes = group('landslide-spokes');
const spokes = SAFE.map(([x, y]) => {
  const k = SEARCH_R / Math.hypot(x - YOU[0], y - YOU[1]);
  return {
    tip: [YOU[0] + (x - YOU[0]) * k, YOU[1] + (y - YOU[1]) * k],
    line: line(gSpokes, YOU[0], YOU[1], YOU[0], YOU[1], C.cobalt, 1.5),
    head: el(gSpokes, 'circle', { cx: YOU[0], cy: YOU[1], r: 4, fill: C.cobalt }),
  };
});

/* the road to the closest safe point, as far as the high-risk ground, where a cross closes it */
const gBlocked = group('landslide-blocked');
const blockedRoad = stroked(gBlocked, `M${YOU[0]},${YOU[1]} H${blockX - 6}`, C.rose, 4, Object.assign({ 'stroke-linecap': 'round' }, drawn));
const closed = stroked(gBlocked, `M${blockX + 2},${YOU[1] - 9} l18,18 m0,-18 l-18,18`, C.rose, 3.5, { 'stroke-linecap': 'round' });

/* the directions: the road tinted along the route under a dashed line, revealed by a mask that draws along it */
const routeD = 'M' + ROUTE.map(p => p.join(',')).join(' L');
const mask = el(defs, 'mask', { id: 'landslide-route-mask', maskUnits: 'userSpaceOnUse', x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h });
const reveal = el(mask, 'path', Object.assign({ d: routeD, fill: 'none', stroke: '#fff', 'stroke-width': 2 * ROAD.half, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, drawn));
const gRoute = group('landslide-route');
gRoute.setAttribute('mask', 'url(#landslide-route-mask)');
el(gRoute, 'path', { d: routeD, fill: 'none', stroke: C.teal, 'stroke-opacity': .2, 'stroke-width': 2 * ROAD.half - 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
el(gRoute, 'path', { d: routeD, fill: 'none', stroke: C.teal, 'stroke-width': 4, 'stroke-dasharray': '12 9', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

/* safe points: teal squares on the roads; the one the route leads to is filled and named */
const gSafe = group('landslide-safe');
for (const [x, y] of SAFE) {
  el(gSafe, 'rect', { x: x - SAFE_HALF, y: y - SAFE_HALF, width: 2 * SAFE_HALF, height: 2 * SAFE_HALF, rx: 3, fill: 'none', stroke: '#fff', 'stroke-width': 8 });
  el(gSafe, 'rect', { x: x - SAFE_HALF, y: y - SAFE_HALF, width: 2 * SAFE_HALF, height: 2 * SAFE_HALF, rx: 3, fill: '#fff', stroke: C.teal, 'stroke-width': 2.5 });
}
const closest = el(svg, 'circle', { id: 'landslide-closest', cx: SAFE[0][0], cy: SAFE[0][1], r: SAFE_HALF + 9, fill: 'none', stroke: C.cobalt, 'stroke-width': 2 });
const chosen = el(svg, 'rect', { id: 'landslide-chosen', x: SAFE[1][0] - SAFE_HALF + 5, y: SAFE[1][1] - SAFE_HALF + 5, width: 2 * SAFE_HALF - 10, height: 2 * SAFE_HALF - 10, rx: 1, fill: C.teal });
const safeTag = label(svg, SAFE[1][0], SAFE_TAG.y, 'safe point', C.teal, 'middle');

const gRing = group('landslide-ring');
el(gRing, 'circle', { cx: YOU[0], cy: YOU[1], r: SEARCH_R, fill: 'none', stroke: C.cobalt, 'stroke-width': 2, 'stroke-dasharray': '3 7' });
for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, r0 = SEARCH_R - (k % 6 ? 6 : 12); line(gRing, YOU[0] + Math.cos(a) * r0, YOU[1] + Math.sin(a) * r0, YOU[0] + Math.cos(a) * SEARCH_R, YOU[1] + Math.sin(a) * SEARCH_R, C.cobalt, 1.5); }

/* every other active alert: a resident's position inside a warning ring */
const gAlerts = group('landslide-alerts');
const alerts = ALERTS.map(([x, y]) => {
  const g = el(gAlerts, 'g', {});
  el(g, 'circle', { cx: x, cy: y, r: 13, fill: '#fff', stroke: C.rose, 'stroke-width': 2.5 });
  el(g, 'circle', { cx: x, cy: y, r: 5, fill: C.cobalt });
  return { g, origin: `${x} ${y}` };
});
const count = label(svg, MAP.x + MAP.w, COUNT_Y, '', C.rose, 'end');

/* the push notification: an outlined card with a warning icon, and a leader from the card to the resident */
const gNote = group('landslide-note');
el(gNote, 'rect', { x: NOTE.x, y: NOTE.y, width: NOTE.w, height: NOTE.h, rx: 14, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
const ix = NOTE.x + NOTE.pad, iy = NOTE.y + NOTE.pad;
el(gNote, 'rect', { x: ix, y: iy, width: NOTE.icon, height: NOTE.icon, rx: 8, fill: '#fff', stroke: C.rose, 'stroke-width': 2 });
el(gNote, 'path', { d: `M${ix + NOTE.icon / 2},${iy + 8} L${ix + NOTE.icon - 8},${iy + NOTE.icon - 9} H${ix + 8} Z`, fill: 'none', stroke: C.rose, 'stroke-width': 2, 'stroke-linejoin': 'round' });
line(gNote, ix + NOTE.icon / 2, iy + 17, ix + NOTE.icon / 2, iy + 23, C.rose, 2.5, { 'stroke-linecap': 'round' });
label(gNote, ix + NOTE.icon + 16, iy + NOTE.icon - 9, 'landslide risk alert', C.rose);
const leader = line(svg, YOU[0], NOTE.y - 4, YOU[0], YOU[1] + PIN.halo + PIN.pulse + 4, C.rose, 2, Object.assign({ id: 'landslide-leader', 'stroke-linecap': 'round' }, drawn));

/* the resident: a location dot inside its accuracy ring */
const gYou = group('landslide-you');
const halo = el(gYou, 'circle', { cx: 0, cy: 0, r: PIN.halo, fill: C.cobalt, 'fill-opacity': .08, stroke: C.cobalt, 'stroke-width': 1.5, 'stroke-dasharray': '4 5' });
el(gYou, 'circle', { cx: 0, cy: 0, r: PIN.dot, fill: C.cobalt, stroke: '#fff', 'stroke-width': 3 });

/* the chart: the readings up to the present in cobalt, their forecast beyond it dashed or in outline, and the risk
   in rose against the level at which an alert goes out */
const gChart = group('landslide-chart');
const rowY = k => CHART.y + k * CHART.pitch, chartX = u => CHART.x0 + u * (CHART.x1 - CHART.x0);
const level = (k, v) => rowY(k) + CHART.band / 2 - v * CHART.band;
const curve = (k, f, u0, u1) => Array.from({ length: CHART.samples + 1 }, (_, i) => { const u = u0 + (u1 - u0) * i / CHART.samples; return `${i ? 'L' : 'M'}${chartX(u).toFixed(1)},${level(k, f(u)).toFixed(1)}`; }).join('');
const smooth = p => p * p * (3 - 2 * p);
const READINGS = {
  moisture: u => .18 + .62 * smooth(u / CHART.now),
  tilt: u => .14 + .5 * Math.max(0, (u - .3) / (CHART.now - .3)) ** 2,
  rain: u => Math.min(1, (.15 + .6 * Math.abs(Math.sin(u * 49 + .4))) * (.35 + u)),
  risk: u => .1 + .85 * u * u,
};
/* past the present, soil moisture rises with the forecast rain and tilt creeps on; each projection widens with time, tilt's the more */
const ahead = u => (u - CHART.now) / (1 - CHART.now);
const PROJECTED = [
  { mid: u => READINGS.moisture(CHART.now) + .13 * smooth(ahead(u)), spread: .1 },
  { mid: u => READINGS.tilt(CHART.now) + .16 * ahead(u), spread: .26 },
];
el(gChart, 'rect', { x: CHART.nowX, y: CHART.y - CHART.band / 2 - 6, width: CHART.x1 - CHART.nowX, height: 3 * CHART.pitch + CHART.band + 6, fill: C.pale });
label(gChart, CHART.nowX + 10, CHART.y - CHART.band / 2 - 14, 'forecast', C.grey);
['soil moisture', 'tilt', 'rainfall', 'risk'].forEach((name, k) => {
  label(gChart, CHART.x, rowY(k) + CAP / 2, name, k === 3 ? C.rose : C.ink);
  line(gChart, CHART.x0, level(k, 0), CHART.x1, level(k, 0), C.rule, 1);
});
stroked(gChart, Array.from({ length: CHART.bars + 1 }, (_, i) => `M${chartX(i / CHART.bars)},${level(3, 0)} v${i % 2 ? 5 : 10}`).join(' '), C.ink, 1.2);
line(gChart, CHART.nowX, CHART.y - CHART.band / 2 - 6, CHART.nowX, level(3, 0), C.ink, 1.5, { 'stroke-dasharray': '3 3' });
line(gChart, CHART.x0, level(3, CHART.threshold), CHART.x1, level(3, CHART.threshold), C.rose, 1, { 'stroke-dasharray': '6 5' });
const measured = [stroked(gChart, curve(0, READINGS.moisture, 0, CHART.now), C.cobalt, 2.5, Object.assign({ 'stroke-linejoin': 'round' }, drawn)),
  stroked(gChart, curve(1, READINGS.tilt, 0, CHART.now), C.cobalt, 2.5, Object.assign({ 'stroke-linejoin': 'round' }, drawn))];
const projected = PROJECTED.flatMap(({ mid, spread }, k) => {
  const edge = (sign, from, to) => curve(k, u => mid(u) + sign * spread * ahead(u), from, to);
  return [el(gChart, 'path', { d: edge(1, CHART.now, 1) + 'L' + edge(-1, 1, CHART.now).slice(1) + 'Z', fill: C.cobalt, 'fill-opacity': .18 }),
    stroked(gChart, curve(k, mid, CHART.now, 1), C.cobalt, 2.5, { 'stroke-linejoin': 'round', 'stroke-dasharray': '7 5' })];
});
const rain = { measured: [], forecast: [] };
for (let i = 0; i < CHART.bars; i++) {
  const u = (i + .5) / CHART.bars, h = READINGS.rain(u) * CHART.band, past = u < CHART.now;
  rain[past ? 'measured' : 'forecast'].push(el(gChart, 'rect', Object.assign({ x: chartX(u) - CHART.bar / 2, y: level(2, 0) - h, width: CHART.bar, height: h, stroke: C.cobalt, 'stroke-width': 1.5 },
    past ? { fill: C.cobalt, 'fill-opacity': .14 } : { fill: '#fff', 'stroke-dasharray': '3 2' })));
}
const riskNow = stroked(gChart, curve(3, READINGS.risk, 0, CHART.now), C.rose, 2.5, Object.assign({ 'stroke-linejoin': 'round' }, drawn));
const riskAhead = stroked(gChart, curve(3, READINGS.risk, CHART.now, 1), C.rose, 2.5, { 'stroke-linejoin': 'round', 'stroke-dasharray': '7 5' });

/* the resident's place along the route, as a share of the way travelled */
const at = p => `translate(${p[0]},${p[1]})`;
const legs = TRAVEL.slice(1).map((p, k) => Math.hypot(p[0] - TRAVEL[k][0], p[1] - TRAVEL[k][1]));
const travelLength = legs.reduce((a, b) => a + b);
const S = { share: 0, alerts: 0 };
function render() {
  let d = S.share * travelLength, k = 0;
  while (k < legs.length - 1 && d > legs[k]) d -= legs[k++];
  const a = TRAVEL[k], b = TRAVEL[k + 1], f = d / legs[k];
  gYou.setAttribute('transform', at([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]));
  count.textContent = `active alerts ${Math.round(S.alerts)}`;
}

/* ---------- the shot ---------- */
const SHOT_ONLY = [...projected, gKey, gNote, leader, gSpokes, gBlocked, gRoute, gSafe, closest, chosen, safeTag, gRing, gYou, gAlerts, count, gSensors, riskAhead, ...rain.measured, ...rain.forecast];

function setup({ tl, redraw }) {
  // each ping scales about its own sensor; the origin is set once, at scale 1, so every frame is independent of the last
  for (const s of sensors) tl.set(s.ping, { scale: 1, svgOrigin: s.origin, smoothOrigin: false }, 0);
  redraw(render);
  tl.set(SHOT_ONLY, { opacity: 0 }, 0)
    .set([gMap, gBuildings, gRoads, gSheet, gHeat, gContours, gChart], { opacity: 1 }, 0)
    .set(bands, { opacity: 0, scale: .3, svgOrigin: `${HILL.x} ${HILL.y}`, smoothOrigin: false }, 0)
    .set(keySwatches, { opacity: 0 }, 0)
    .set([...contours, ...measured, riskNow, blockedRoad, leader, reveal], { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(sensors.map(s => s.g), { opacity: 0 }, 0)
    .set(sensors.map(s => s.ping), { opacity: 0 }, 0)
    .set(alerts.map(a => a.g), { opacity: 0 }, 0)
    .set(closed, { opacity: 0 }, 0)
    .set(gNote, { y: NOTE.slide }, 0)
    .set(gRing, { scale: 0, svgOrigin: `${YOU[0]} ${YOU[1]}`, smoothOrigin: false }, 0)
    .set(spokes.flatMap(s => [s.line, s.head]), { opacity: 1 }, 0)
    .set(spokes.map(s => s.line), { attr: { x2: YOU[0], y2: YOU[1] } }, 0)
    .set(spokes.map(s => s.head), { attr: { cx: YOU[0], cy: YOU[1] } }, 0)
    .set(halo, { attr: { r: PIN.halo } }, 0)
    .set(S, { share: 0, alerts: 0 }, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  const MOVE = 1.4;
  /* a sensor sends a reading: a ring opens out from it and fades */
  const ping = (t, s) => tl.fromTo(s.ping, { scale: 1, opacity: 1 }, { scale: 3.2, opacity: 0, duration: .8, ease: 'power1.out', immediateRender: false }, t);

  beat('Ground sensors along a slope measure soil moisture, tilt and rainfall.', t => {
    contours.forEach((c, k) => draw(t + .3 + k * .2, c, 1.2));
    tl.set(gSensors, { opacity: 1 }, t + 1.9);
    sensors.forEach((s, k) => {
      enter(t + 1.9 + k * .22, s.g, .4);
      ping(t + 2.1 + k * .22, s);
    });
    return 2.1 + (sensors.length - 1) * .22 + .9;
  });

  beat('A risk model combines the readings with rainfall forecasts.', t => {
    cam(t, FRAMES.chart, MOVE);
    const t0 = t + MOVE - .2;
    measured.forEach(m => draw(t0, m, 1.3));
    enter(t0, rain.measured, .3, { stagger: 1.3 / rain.measured.length });
    enter(t0 + 1.4, rain.forecast, .3, { stagger: .6 / rain.forecast.length });
    enter(t0 + 2.0, projected, .6);
    draw(t0 + 2.5, riskNow, .9);
    enter(t0 + 3.4, riskAhead, .6);
    return MOVE + 3.9;
  });

  beat('The model keeps a live risk map up to date.', t => {
    cam(t, FRAMES.sheet, MOVE);
    enter(t + MOVE - .3, gKey, .5);
    sensors.forEach((s, k) => ping(t + MOVE - .2 + k * .12, s));
    bands.forEach((band, k) => {
      enter(t + MOVE + .1 + k * .6, band, .9, { scale: 1 });
      enter(t + MOVE + .1 + k * .6, keySwatches[k], .5);
    });
    return MOVE + .1 + (bands.length - 1) * .6 + .9;
  });

  beat('A resident inside a zone of rising risk receives an alert.', t => {
    enter(t + .2, gYou, .5);
    tl.fromTo(halo, { attr: { r: PIN.fix } }, { attr: { r: PIN.halo }, duration: 1.1, ease: 'power3.out', immediateRender: false }, t + .2);
    tl.to(gHeat, { opacity: .45, duration: .35, ease: 'sine.inOut', yoyo: true, repeat: 3 }, t + 1.0);
    enter(t + 1.6, gNote, .7, { y: 0 });
    tl.set(leader, { opacity: 1 }, t + 2.3);
    draw(t + 2.3, leader, .5);
    tl.to(halo, { attr: { r: PIN.halo + PIN.pulse }, duration: .3, ease: 'sine.inOut', yoyo: true, repeat: 1 }, t + 2.8);
    return 3.4;
  });

  beat('The road to the closest safe point crosses the high-risk slope.', t => {
    leave(t, [gNote, leader]);
    enter(t + .4, gSafe, .5);
    tl.to([gRing, gSpokes], { opacity: 1, duration: .2 }, t + .8)
      .to(gRing, { scale: 1, duration: 1.4, ease: 'power2.out' }, t + .8);
    for (const s of spokes) {
      tl.to(s.line, { attr: { x2: s.tip[0], y2: s.tip[1] }, duration: 1.4, ease: 'power2.out' }, t + .8)
        .to(s.head, { attr: { cx: s.tip[0], cy: s.tip[1] }, duration: 1.4, ease: 'power2.out' }, t + .8);
    }
    enter(t + 2.2, closest, .3);
    leave(t + 2.5, [gRing, gSpokes]);
    tl.set(gBlocked, { opacity: 1 }, t + 2.8);
    draw(t + 2.8, blockedRoad, .6);
    tl.fromTo(closed, { opacity: 0, scale: 1.8, svgOrigin: `${blockX + 11} ${YOU[1]}`, smoothOrigin: false }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2)', immediateRender: false }, t + 3.4);
    return 4.0;
  });

  hold();
  beat('The app routes the resident to the nearest safe point by roads that avoid the slope.', t => {
    leave(t, closest);
    tl.set(gRoute, { opacity: 1 }, t);
    draw(t + .3, reveal, 1.4);
    tl.to(halo, { attr: { r: PIN.moving }, duration: .4, ease: 'sine.inOut' }, t + 1.5);
    const d = travelLength / SPEED;
    tl.to(S, { share: 1, duration: d, ease: 'sine.inOut' }, t + 1.9);
    enter(t + 1.9 + d, chosen, .3);
    enter(t + 2.1 + d, safeTag, .4);
    return 2.5 + d;
  });

  beat('Authorities see the same map with every active alert.', t => {
    enter(t + .2, count, .4);
    tl.set(gAlerts, { opacity: 1 }, t + .5);
    alerts.forEach((a, k) => {
      tl.fromTo(a.g, { opacity: 0, scale: 1.8, svgOrigin: a.origin, smoothOrigin: false }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, t + .6 + k * .4);
      tl.to(S, { alerts: k + 1, duration: .05 }, t + .6 + k * .4);
    });
    return .6 + (alerts.length - 1) * .4 + 1.0;
  });

  beat('', t => {
    leave(t, [gHeat, gKey, gSafe, gYou, gRoute, gBlocked, gContours, gSensors, gAlerts, count, chosen, safeTag]);
    return .7;
  });
}

  render();
  return Film.run({ svg, sub, open: FRAMES.sheet, setup, shots });
}
