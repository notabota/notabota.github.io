import * as Film from './runtime.js';
import { CH, PANEL as P, BODY, line, label, chip, polyline, placePanel, stagePanels } from './kit.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- the app's own data ---------- */
/* the ends of the ten driving steps in the app's bundled Google Directions response, as [latitude, longitude],
   with each step's length in metres and as the response words it */
const ROUTE = [[16.0299892, 108.2143864], [16.0296474, 108.2137655], [16.0309164, 108.2131721], [16.0310855, 108.2148563],
  [16.0358954, 108.2142754], [16.0377386, 108.2236839], [16.0470925, 108.2226799], [16.0609659, 108.2239627],
  [16.0648985, 108.2241573], [16.0650623, 108.2223499], [16.0706197, 108.2228382]];
const STEP_M = [76, 157, 181, 538, 1032, 1059, 1589, 439, 194, 621];
const STEP_TEXT = ['76 m', '0.2 km', '0.2 km', '0.5 km', '1.0 km', '1.1 km', '1.6 km', '0.4 km', '0.2 km', '0.6 km'];
const STEPS = STEP_M.length;
const LEG = { km: '5.9 km', time: '15 mins' };
const SHELTER = [16.0706555, 108.2231188];
const LOCATION = '16.0303°N 108.2142°E';
const STATES = [{ value: 'danger', shown: 'dangerous', c: C.rose }, { value: 'warning', shown: 'warning', c: C.orange }, { value: 'safe', shown: 'safe', c: C.teal }];
const ZONE_FILL = 0.3, ALERT_FILL = 0.2;             // the opacities the app gives a zone's fill and an alert's row
const RADIUS_PX = [['Android', 200], ['iOS', 40], ['web', 10]];
const ALERTS = [['Son Tra Mountain', '15.7 km', 0], ['Ban Co Peak', '23.4 km', 1], ['Nguyen Khuyen school', '0 km', 2]];
const NEAREST_DANGER = '15.7 km';
if (STEP_M.reduce((a, b) => a + b, 0) !== 5886) throw new Error('Landslide step lengths do not sum to the route length');

/* ---------- layout: every position comes from these constants ---------- */
/* Top: the map, drawn with north to the right so that the route, which runs north, crosses the frame. One scale
   projects every coordinate, so the graticule, the scale bar, the route and the shelter agree. Far below: five
   stage panels in a row, the last under the map; a wire carries the directions from it up into the map. */
const M_PER_DEG = { lat: 110659, lng: 107034 };      // the length of a degree at the map's latitude, 16°N
const MAP = { x: 0, y: 0, w: 860, h: 440, neat: 6 };
const INSET = { left: 60, right: 64, top: 180 };     // the route's south, north and west ends from the map's edges
const lats = ROUTE.map(p => p[0]), lngs = ROUTE.map(p => p[1]);
const SOUTH = Math.min(...lats), WEST = Math.min(...lngs), SPAN_M = (Math.max(...lats) - SOUTH) * M_PER_DEG.lat;
const SCALE = (MAP.w - INSET.left - INSET.right) / SPAN_M;                   // world units per metre
const px = lat => MAP.x + INSET.left + (lat - SOUTH) * M_PER_DEG.lat * SCALE;
const py = lng => MAP.y + INSET.top + (lng - WEST) * M_PER_DEG.lng * SCALE;
const at = ([lat, lng]) => [px(lat), py(lng)];
const PATH = polyline(ROUTE.map(at));
const START = PATH.pts[0], SAFE = at(SHELTER);
const GRAT = 0.01;                                   // degrees between graticule lines
const gratLines = (min, max) => { const out = []; for (let k = Math.ceil(min / GRAT); k * GRAT < max; k++) out.push(+(k * GRAT).toFixed(2)); return out; };
const LAT_LINES = gratLines(SOUTH - INSET.left / (M_PER_DEG.lat * SCALE), SOUTH + (MAP.w - INSET.left) / (M_PER_DEG.lat * SCALE));
const LNG_LINES = gratLines(WEST - INSET.top / (M_PER_DEG.lng * SCALE), WEST + (MAP.h - INSET.top) / (M_PER_DEG.lng * SCALE));
const LAT_LABEL_Y = MAP.y + MAP.h + 36;
const BAR = { x: MAP.x + 24, y: MAP.y + MAP.h - 32, h: 10, m: 1000, parts: 2 };
BAR.w = BAR.m * SCALE;
const PLACE = 'Da Nang';
const NORTH = { x: MAP.x + 16 + (PLACE.length + 2) * CH, y: MAP.y + 40, len: 56 };
/* the risk zones' places and sizes are illustrative: the app reads them from Firestore */
const ZONES = [{ at: [MAP.x + 620, MAP.y + 80], r: 60 }, { at: [MAP.x + 775, MAP.y + 140], r: 44 }, { at: [MAP.x + 50, MAP.y + 348], r: 28, beside: true }];
const PIN = { dot: 10, halo: 34 };
const YOU_TEXT = { x: START[0] + PIN.halo + 14, y: START[1] - 10, lead: 40 };
const SAFE_HALF = PIN.dot + 8;                       // the shelter's outline stays visible around the user's dot on arrival
const SAFE_TEXT = { x: MAP.x + MAP.w - 10, y: SAFE[1] - PIN.halo - 18, lead: 40 };   // clear of the user's ring on arrival
const READ = { x: BAR.x + BAR.w + 12 + 4 * CH + 44, y: BAR.y + BAR.h + 6 };
const BOLD = { 'font-weight': 600 };

const GAP_X = 200;
/* the wire into the map runs between two latitude labels */
const WIRE_X = (px(LAT_LINES[2]) + px(LAT_LINES[3])) / 2;
const STAGES = [
  { n: '01', name: 'risk zones', spec: 'Firestore: locations', c: C.rose },
  { n: '02', name: 'heatmap layer', spec: 'weighted points', c: C.rose },
  { n: '03', name: 'alert list', spec: `Firestore, ${ALERTS.length} latest`, c: C.orange },
  { n: '04', name: 'alert', spec: 'warning dialog', c: C.orange },
  { n: '05', name: 'directions', spec: 'Google Directions', c: C.cobalt },
];
const Y1 = MAP.y + 1000;
STAGES.forEach((s, k) => placePanel(Object.assign(s, { x: WIRE_X - P.w / 2 - (STAGES.length - 1 - k) * (P.w + GAP_X), y: Y1 })));
const BW = BODY.w;

const FRAMES = {
  map: frame(MAP.x, MAP.y, MAP.x + MAP.w, LAT_LABEL_Y + 8, 30),
  you: frame(MAP.x, START[1] - 100, YOU_TEXT.x + LOCATION.length * CH, START[1] + 100, 32),
};
STAGES.forEach((s, k) => { FRAMES[k] = frame(s.x - 16, s.top - 16, s.x + P.w + 16, s.top + P.h + 16, 16); });
const box = f => { const [x, y, w, h] = f.split(' ').map(Number); return { x, y, w, h }; };
if ((box(FRAMES[0]).w - P.w) / 2 >= GAP_X) throw new Error('Landslide close shot reaches the neighbouring panel');
if (box(FRAMES.map).y + box(FRAMES.map).h >= box(FRAMES[0]).y) throw new Error('Landslide map shot reaches the panels');
if (box(FRAMES.you).x + box(FRAMES.you).w >= ZONES[0].at[0] - 'dangerous'.length * CH / 2) throw new Error('Landslide location shot cuts the danger zone');
if (READ.x + `step ${STEPS} of ${STEPS}, ${LEG.km}`.length * CH > MAP.x + MAP.w) throw new Error('Landslide route readout is wider than the map');

/* ---------- the map ---------- */
const { group } = Film.stage(svg);
const show = (node, on) => node.setAttribute('opacity', on ? 1 : 0);
const clamp = v => Math.max(0, Math.min(1, v));
const doubleBox = (p, x, y, w, h, stroke) => {
  const outer = el(p, 'rect', { x, y, width: w, height: h, rx: 3, fill: '#fff', stroke, 'stroke-width': 2 });
  el(p, 'rect', { x: x + 7, y: y + 7, width: w - 14, height: h - 14, rx: 2, fill: 'none', stroke, 'stroke-width': 1 });
  return outer;
};

/* the sheet: graticule, neat line, north arrow and scale bar; closer shots cut across it */
const gBase = group('landslide-map');
gBase.dataset.bleed = '';
el(gBase, 'rect', { x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h, fill: '#fff' });
const TICKS = 5;                                     // border ticks per graticule interval
LAT_LINES.forEach(lat => {
  line(gBase, px(lat), MAP.y, px(lat), MAP.y + MAP.h, C.rule, 1.2);
  label(gBase, px(lat), LAT_LABEL_Y, `${lat.toFixed(2)}°N`, C.grey, 'middle');
});
LNG_LINES.forEach(lng => {
  line(gBase, MAP.x, py(lng), MAP.x + MAP.w, py(lng), C.rule, 1.2);
  label(gBase, MAP.x + 10, py(lng) - 10, `${lng.toFixed(2)}°E`, C.grey);
});
for (let x = px(LAT_LINES[0] - GRAT); x < MAP.x + MAP.w; x += GRAT * M_PER_DEG.lat * SCALE / TICKS) if (x > MAP.x) line(gBase, x, MAP.y + MAP.h - 8, x, MAP.y + MAP.h, C.ink, 1.2);
for (let y = py(LNG_LINES[0] - GRAT); y < MAP.y + MAP.h; y += GRAT * M_PER_DEG.lng * SCALE / TICKS) if (y > MAP.y) line(gBase, MAP.x, y, MAP.x + 8, y, C.ink, 1.2);
el(gBase, 'rect', { x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
el(gBase, 'rect', { x: MAP.x - MAP.neat, y: MAP.y - MAP.neat, width: MAP.w + 2 * MAP.neat, height: MAP.h + 2 * MAP.neat, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
/* the title row sits on the sheet's top edge; the location shot would cut through it, so it leaves for that shot */
const gTitle = group('landslide-title');
label(gTitle, MAP.x + 16, NORTH.y, PLACE, C.ink, 'start', FS, BOLD);
label(gTitle, NORTH.x, NORTH.y, 'N', C.ink);
line(gTitle, NORTH.x + CH + 10, NORTH.y - 11, NORTH.x + CH + 10 + NORTH.len, NORTH.y - 11, C.ink, 2.5, { 'marker-end': 'url(#ah)' });
for (let k = 0; k < BAR.parts; k++) el(gBase, 'rect', { x: BAR.x + k * BAR.w / BAR.parts, y: BAR.y, width: BAR.w / BAR.parts, height: BAR.h, fill: k % 2 ? '#fff' : C.ink, stroke: C.ink, 'stroke-width': 1.5 });
label(gBase, BAR.x + BAR.w + 12, BAR.y + BAR.h + 6, `${BAR.m / 1000} km`, C.ink);

/* risk zones: a circle per record, coloured by its state */
const gZones = group('landslide-zones');
gZones.dataset.bleed = '';
const zones = ZONES.map((z, k) => {
  const s = STATES[k], g = el(gZones, 'g', {});
  const ring = el(g, 'circle', { cx: z.at[0], cy: z.at[1], r: z.r, fill: s.c, 'fill-opacity': ZONE_FILL, stroke: s.c, 'stroke-width': 2 });
  el(g, 'circle', { cx: z.at[0], cy: z.at[1], r: 5, fill: s.c });
  const tag = z.beside ? label(gZones, z.at[0] + z.r + 12, z.at[1] + 11, s.shown, s.c) : label(gZones, z.at[0], z.at[1] + z.r + 32, s.shown, s.c, 'middle');
  return { g, ring, tag, z };
});

/* the route: the step ends joined into one line, and the joints between steps */
const gRoute = group('landslide-route');
const routeD = 'M' + PATH.pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' L');
el(gRoute, 'path', { d: routeD, fill: 'none', stroke: '#fff', 'stroke-width': 10, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, class: 'landslide-run' });
el(gRoute, 'path', { d: routeD, fill: 'none', stroke: C.cobalt, 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, class: 'landslide-run' });
const runs = [...gRoute.querySelectorAll('.landslide-run')];
const joints = PATH.pts.slice(1, -1).map(p => el(gRoute, 'circle', { cx: p[0], cy: p[1], r: 5, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 }));
const readout = label(gRoute, READ.x, READ.y, '', C.cobalt, 'start', FS, BOLD);

const gSafe = group('landslide-shelter');
el(gSafe, 'rect', { x: SAFE[0] - SAFE_HALF, y: SAFE[1] - SAFE_HALF, width: 2 * SAFE_HALF, height: 2 * SAFE_HALF, rx: 3, fill: '#fff', stroke: C.teal, 'stroke-width': 2.5 });
el(gSafe, 'rect', { x: SAFE[0] - 6, y: SAFE[1] - 6, width: 12, height: 12, rx: 1, fill: C.teal });
label(gSafe, SAFE_TEXT.x, SAFE_TEXT.y - SAFE_TEXT.lead, 'shelter', C.teal, 'end', FS, BOLD);
label(gSafe, SAFE_TEXT.x, SAFE_TEXT.y, 'Hai Chau District Police', C.teal, 'end');

/* the user: a location dot with its accuracy ring */
const gYou = group('landslide-you');
const halo = el(gYou, 'circle', { cx: 0, cy: 0, r: PIN.halo, fill: 'none', stroke: C.cobalt, 'stroke-width': 1.5, 'stroke-dasharray': '4 5' });
el(gYou, 'circle', { cx: 0, cy: 0, r: PIN.dot, fill: C.cobalt, stroke: '#fff', 'stroke-width': 3 });
const gYouText = group('landslide-location');
label(gYouText, YOU_TEXT.x, YOU_TEXT.y, 'current location', C.cobalt, 'start', FS, BOLD);
label(gYouText, YOU_TEXT.x, YOU_TEXT.y + YOU_TEXT.lead, LOCATION, C.ink);

/* u is the fraction of the route travelled; the readout counts the step and the road distance behind the user */
const CUM = PATH.pts.slice(1).reduce((a, p, i) => a.concat(a[i] + Math.hypot(p[0] - PATH.pts[i][0], p[1] - PATH.pts[i][1])), [0]);
const travelled = steps => { const k = Math.min(Math.floor(steps), STEPS - 1); return (STEP_M.slice(0, k).reduce((a, b) => a + b, 0) + (steps - k) * STEP_M[k]) / 1000; };
const R = { u: 0 };
function renderRoute() {
  const d = R.u * PATH.len, k = Math.min(CUM.findIndex((c, i) => i > 0 && d <= c) - 1, STEPS - 1), [x, y] = PATH.at(R.u);
  gYou.setAttribute('transform', `translate(${x},${y})`);
  runs.forEach(r => r.setAttribute('stroke-dashoffset', 1 - R.u));
  joints.forEach((j, i) => show(j, d >= CUM[i + 1]));
  const steps = R.u >= 1 ? STEPS : k + (d - CUM[k]) / (CUM[k + 1] - CUM[k]);
  readout.textContent = R.u > 0 ? `step ${Math.min(k + 1, STEPS)} of ${STEPS}, ${travelled(steps).toFixed(1)} km` : '';
}

/* ---------- the panels ---------- */
const gWires = group('landslide-wires');
gWires.dataset.bleed = '';
const wire = pts => {
  const path = el(gWires, 'path', { d: 'M' + pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: C.cobalt, 'stroke-width': 3, 'marker-end': 'url(#ahB)' });
  return Object.assign(polyline(pts), { path });
};
const [s1, s2, s3, s4, s5] = STAGES;
const WIRES = {
  move: wire([[s4.x + P.w, Y1], [s5.x, Y1]]),
  toMap: wire([[WIRE_X, s5.top], [WIRE_X, MAP.y + MAP.h + MAP.neat + 4]]),
};
const panels = stagePanels(group, 'landslide', STAGES);
const [p1, p2, p3, p4, p5] = panels;
const rowText = (parent, s, y, left, right, fillL, fillR, extra = {}) => [label(parent, s.bx, y, left, fillL), label(parent, s.bx + BW, y, right, fillR, 'end', FS, extra)];
const rule = (p, s, y) => line(p.body, s.bx, y, s.bx + BW, y, C.rule, 1.5);

/* ---------- 01 risk zones: the three fields of a record, and the circle each one draws ---------- */
const REC = { pad: 20, h: 146, lead: 44 };
el(p1.body, 'rect', { x: s1.bx, y: s1.by, width: BW, height: REC.h, rx: 3, fill: C.pale, stroke: C.rule, 'stroke-width': 1.5 });
const FIELDS = [['coordinate', 'GeoPoint'], ['radius', 'metres'], ['state', '']];
const fields = FIELDS.map(([k, v], r) => {
  const g = el(p1.txt, 'g', {}), y = s1.by + 40 + r * REC.lead;
  label(g, s1.bx + REC.pad, y, k, C.grey);
  return { g, value: label(g, s1.bx + BW - REC.pad, y, v, C.ink, 'end', FS, BOLD) };
});
const ZC = { r: 88 };
ZC.x = s1.bx + ZC.r + 22; ZC.y = s1.by + REC.h + (BODY.h - REC.h) / 2 + 6;
const zFill = el(p1.body, 'circle', { cx: ZC.x, cy: ZC.y, r: ZC.r, stroke: 'none' });
const zEdge = el(p1.body, 'path', { d: `M${ZC.x},${ZC.y - ZC.r} A${ZC.r},${ZC.r} 0 1 1 ${ZC.x - .01},${ZC.y - ZC.r}`, fill: 'none', 'stroke-width': 2.5, pathLength: 1, 'stroke-dasharray': 1 });
const zArm = line(p1.body, ZC.x, ZC.y, ZC.x, ZC.y - ZC.r, C.ink, 1.5, { 'stroke-dasharray': '4 5' });
const zPin = el(p1.body, 'circle', { cx: ZC.x, cy: ZC.y, r: 6, fill: C.ink });
const KEY = { x: s1.bx + 2 * ZC.r + 62, sw: 22, lead: 44 };
const keys = STATES.map((s, k) => {
  const y = ZC.y + (k - 1) * KEY.lead;
  return { sw: el(p1.body, 'rect', { x: KEY.x, y: y - KEY.sw / 2, width: KEY.sw, height: KEY.sw, rx: 3, 'stroke-width': 2 }), tag: label(p1.txt, KEY.x + KEY.sw + 12, y + 11, s.value, C.grey) };
});
if (KEY.x + KEY.sw + 12 + 'warning'.length * CH > s1.bx + BW) throw new Error('Landslide state key is wider than its panel');
/* pin: the coordinate is placed; sweep: the radius has drawn this fraction of the circle; state: 0 unset, k+1 = STATES[k] */
const Z = { pin: 0, sweep: 0, state: 0 };
function renderZone() {
  const s = STATES[Math.round(Z.state) - 1], color = s ? s.c : C.ink, a = Z.sweep * 2 * Math.PI - Math.PI / 2;
  show(zPin, Z.pin);
  show(zArm, Z.sweep > 0 && Z.sweep < 1);
  zArm.setAttribute('x2', ZC.x + ZC.r * Math.cos(a)); zArm.setAttribute('y2', ZC.y + ZC.r * Math.sin(a));
  show(zEdge, Z.sweep > 0);
  zEdge.setAttribute('stroke-dashoffset', 1 - Z.sweep);
  zEdge.setAttribute('stroke', color);
  zFill.setAttribute('fill', color);
  zFill.setAttribute('fill-opacity', s ? ZONE_FILL : 0);
  zPin.setAttribute('fill', color);
  fields[2].value.textContent = s ? s.value : '';
  fields[2].value.setAttribute('fill', color);
  keys.forEach(({ sw, tag }, k) => {
    const on = STATES[k] === s;
    sw.setAttribute('fill', on ? STATES[k].c : '#fff'); sw.setAttribute('stroke', on ? STATES[k].c : C.rule);
    tag.setAttribute('fill', on ? STATES[k].c : C.grey);
  });
}

/* ---------- 02 heatmap layer: each weighted point is spread over the radius, and overlapping spreads add up.
   The points are illustrative. ---------- */
const HEAT = { cols: 12, rows: 5, radius: 1.5, full: 1.5, ink: .8 };   // radius in cells; the summed weight drawn at full strength
HEAT.cell = BW / HEAT.cols;
const POINTS = [[2.2, 2.4], [3.4, 1.6], [4.3, 3.0], [7.6, 2.1], [8.8, 3.3], [9.7, 1.7]];
if (POINTS.some(([x, y]) => x < HEAT.radius || x > HEAT.cols - HEAT.radius || y < HEAT.radius || y > HEAT.rows - HEAT.radius)) throw new Error('Landslide heatmap radius leaves its grid');
const heatCells = [];
for (let i = 0; i < HEAT.cols; i++) for (let j = 0; j < HEAT.rows; j++) heatCells.push({ i, j, node: el(p2.body, 'rect', { x: s2.bx + i * HEAT.cell, y: s2.by + j * HEAT.cell, width: HEAT.cell, height: HEAT.cell, fill: C.rose, 'fill-opacity': 0, stroke: C.rule, 'stroke-width': 1 }) });
const hx = x => s2.bx + x * HEAT.cell, hy = y => s2.by + y * HEAT.cell;
const spread = el(p2.body, 'circle', { fill: 'none', stroke: C.ink, 'stroke-width': 1.5, 'stroke-dasharray': '4 5' });
const reach = line(p2.body, 0, 0, 0, 0, C.ink, 1.5);
const dots = POINTS.map(([x, y]) => el(p2.body, 'circle', { cx: hx(x), cy: hy(y), r: 5, fill: C.ink }));
const radiusRows = RADIUS_PX.map(([platform, v], r) => { const g = el(p2.txt, 'g', {}); rowText(g, s2, s2.by + HEAT.rows * HEAT.cell + 50 + r * 44, `radius, ${platform}`, `${v} px`, C.grey, C.ink, BOLD); return g; });
/* n counts the points placed; the fraction is the spread of the point being placed */
const H = { n: 0 };
function renderHeat() {
  const weight = k => clamp(H.n - k);
  heatCells.forEach(({ i, j, node }) => {
    const sum = POINTS.reduce((a, [x, y], k) => a + weight(k) * Math.max(0, 1 - (Math.hypot(i + .5 - x, j + .5 - y) / HEAT.radius) ** 2), 0);
    node.setAttribute('fill-opacity', Math.min(sum, HEAT.full) / HEAT.full * HEAT.ink);
  });
  dots.forEach((d, k) => show(d, H.n > k));
  const k = Math.min(Math.floor(H.n), POINTS.length - 1), placing = H.n > 0 && H.n < POINTS.length, r = weight(k) * HEAT.radius * HEAT.cell;
  show(spread, placing); show(reach, placing);
  spread.setAttribute('cx', hx(POINTS[k][0])); spread.setAttribute('cy', hy(POINTS[k][1])); spread.setAttribute('r', r);
  reach.setAttribute('x1', hx(POINTS[k][0])); reach.setAttribute('y1', hy(POINTS[k][1])); reach.setAttribute('x2', hx(POINTS[k][0]) + r); reach.setAttribute('y2', hy(POINTS[k][1]));
}

/* ---------- 03 alert list: each place with its distance and risk level, as the app's screen lists them ---------- */
const LIST = { h: 88, pitch: 96, pad: 20 };
const alertRows = ALERTS.map(([name, km, state], r) => {
  const g = el(p3.txt, 'g', {}), y = s3.by + r * LIST.pitch, s = STATES[state];
  el(g, 'rect', { x: s3.bx, y, width: BW, height: LIST.h, rx: 6, fill: s.c, 'fill-opacity': ALERT_FILL });
  el(g, 'rect', { x: s3.bx, y, width: 8, height: LIST.h, fill: s.c });
  label(g, s3.bx + LIST.pad, y + 36, name, C.ink);
  label(g, s3.bx + LIST.pad, y + 72, km, C.ink, 'start', FS, BOLD);
  label(g, s3.bx + BW - LIST.pad, y + 72, s.shown, s.c, 'end', FS, BOLD);
  return g;
});
if (Math.max(...ALERTS.map(a => a[0].length)) * CH + 2 * LIST.pad > BW) throw new Error('Landslide alert name is wider than its row');
const FOOT_Y = s3.by + ALERTS.length * LIST.pitch + 12;
const nearest = el(p3.txt, 'g', {});
line(nearest, s3.bx, FOOT_Y, s3.bx + BW, FOOT_Y, C.rule, 1.5);
rowText(nearest, s3, FOOT_Y + 42, 'nearest danger', NEAREST_DANGER, C.grey, C.rose, BOLD);

/* ---------- 04 alert: the prototype's test button raises the warning dialog, whose button asks for directions ---------- */
const press = (c, color, on) => { c.g.children[0].setAttribute('fill', on ? color : '#fff'); c.g.children[1].setAttribute('fill', on ? '#fff' : color); };
const TEST = 'test notification';
const testButton = chip(p4.txt, s4.bx + (BW - TEST.length * CH - 24) / 2, s4.by + 36, TEST, C.ink);
const DIALOG = { y: s4.by + 100, h: BODY.h - 100, pad: 24, icon: 48 };
const raise = el(p4.body, 'path', { d: `M${s4.bx + BW / 2},${s4.by + 56} V${DIALOG.y - 8}`, stroke: C.ink, 'stroke-width': 2, 'marker-end': 'url(#ah)' });
const dialog = el(p4.body, 'g', {}), dialogText = el(p4.txt, 'g', {});
const dialogEdge = doubleBox(dialog, s4.bx, DIALOG.y, BW, DIALOG.h, C.orange);
const IX = s4.bx + DIALOG.pad, IY = DIALOG.y + DIALOG.pad;
el(dialog, 'path', { d: `M${IX + DIALOG.icon / 2},${IY + 2} L${IX + DIALOG.icon},${IY + DIALOG.icon - 4} H${IX} Z`, fill: '#fff', stroke: C.orange, 'stroke-width': 3, 'stroke-linejoin': 'round' });
line(dialog, IX + DIALOG.icon / 2, IY + 18, IX + DIALOG.icon / 2, IY + 30, C.orange, 3.5, { 'stroke-linecap': 'round' });
el(dialog, 'circle', { cx: IX + DIALOG.icon / 2, cy: IY + 37, r: 2.4, fill: C.orange });
const WARNING = [['Landslide risk', 'detected nearby'], ['Move at once to the', 'nearest safe area']];
WARNING[0].forEach((w, k) => label(dialogText, IX + DIALOG.icon + 16, DIALOG.y + 50 + k * 40, w, C.rose, 'start', FS, BOLD));
WARNING[1].forEach((w, k) => label(dialogText, IX, DIALOG.y + 142 + k * 40, w, C.grey));
const MOVE_W = 'Move'.length * CH + 24;
const moveButton = chip(dialogText, s4.bx + BW - DIALOG.pad - MOVE_W, DIALOG.y + DIALOG.h - DIALOG.pad - 14, 'Move', C.cobalt);
if (Math.max(...WARNING[0].map(w => w.length)) * CH + 2 * DIALOG.pad + DIALOG.icon + 16 > BW || Math.max(...WARNING[1].map(w => w.length)) * CH + 2 * DIALOG.pad > BW) throw new Error('Landslide warning text is wider than its dialog');
const A = { test: 0, move: 0 };
function renderAlert() { press(testButton, C.ink, A.test); press(moveButton, C.cobalt, A.move); }

/* ---------- 05 directions: the response's ten steps joined end to end, on the map's own projection ---------- */
const MINI = { y: s5.by + 14, scale: BW / SPAN_M };
const mini = ([lat, lng]) => [s5.bx + (lat - SOUTH) * M_PER_DEG.lat * MINI.scale, MINI.y + (lng - WEST) * M_PER_DEG.lng * MINI.scale];
const miniPts = ROUTE.map(mini);
el(p5.body, 'path', { d: 'M' + miniPts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: C.rule, 'stroke-width': 2, 'stroke-dasharray': '3 6' });
const stepLines = miniPts.slice(1).map((q, k) => line(p5.body, miniPts[k][0], miniPts[k][1], q[0], q[1], C.cobalt, 4, { 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1 }));
const stepEnds = miniPts.map(p => el(p5.body, 'circle', { cx: p[0], cy: p[1], r: 5, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 }));
const ROWS_Y = s5.by + 190;
const [, stepText] = rowText(p5.txt, s5, ROWS_Y, 'step', '', C.grey, C.ink, BOLD);
const [, lengthText] = rowText(p5.txt, s5, ROWS_Y + 44, 'length', '', C.grey, C.ink, BOLD);
const [, travelText] = rowText(p5.txt, s5, ROWS_Y + 88, 'travelled', '', C.grey, C.cobalt, BOLD);
rule(p5, s5, ROWS_Y + 106);
const total = el(p5.txt, 'g', {});
rowText(total, s5, ROWS_Y + 148, 'route', `${LEG.km}, ${LEG.time}`, C.grey, C.ink, BOLD);
/* u counts the steps joined so far */
const D = { u: 0 };
function renderSteps() {
  const k = Math.min(Math.ceil(D.u), STEPS);
  stepLines.forEach((l, i) => { show(l, D.u > i); l.setAttribute('stroke-dashoffset', 1 - clamp(D.u - i)); });
  stepEnds.forEach((e, i) => show(e, D.u > 0 && D.u >= i));
  stepText.textContent = `${k} of ${STEPS}`;
  lengthText.textContent = k ? STEP_TEXT[k - 1] : '';
  travelText.textContent = `${travelled(D.u).toFixed(1)} km`;
}

/* a packet carries the request for directions, then the route, along a wire */
const packet = el(svg, 'g', { id: 'landslide-packet', color: C.cobalt });
el(packet, 'circle', { r: 11, fill: '#fff', stroke: 'currentColor', 'stroke-width': 3 });
el(packet, 'circle', { r: 4.5, fill: 'currentColor' });

const allTxt = panels.map(p => p.txt), allBody = panels.map(p => p.body);

/* ---------- the shot ---------- */
function setup({ tl }) {
  tl.set([gRoute, gSafe, gYou, gYouText, packet, dialog, dialogText, raise, nearest, total, ...allBody, ...allTxt, ...panels.map(p => p.balloon), ...Object.values(WIRES).map(w => w.path)], { opacity: 0 }, 0)
    .set([gBase, gZones, ...panels.map(p => p.g)], { opacity: 1 }, 0)
    .set(zones.map(z => z.ring), { attr: { r: 0 } }, 0)
    .set([...zones.map(z => z.g), ...zones.map(z => z.tag), ...fields.map(f => f.g), ...radiusRows, ...alertRows], { opacity: 0 }, 0)
    .set(halo, { attr: { r: PIN.halo } }, 0)
    .set(dialogEdge, { attr: { 'stroke-width': 2 } }, 0)
    .set(R, { u: 0, onComplete: renderRoute }, 0)
    .set(Z, { pin: 0, sweep: 0, state: 0, onComplete: renderZone }, 0)
    .set(H, { n: 0, onComplete: renderHeat }, 0)
    .set(A, { test: 0, move: 0, onComplete: renderAlert }, 0)
    .set(D, { u: 0, onComplete: renderSteps }, 0);
}

function shots({ tl, beat, cam, enter, leave, hold }) {
  const MOVE = 1.2, FAR = 1.6;                       // camera moves between neighbouring panels, and between the map and a panel
  /* the packet travels a wire; returns when it arrives */
  const send = (t, path, dur = .9) => {
    const pos = { u: 0 }, place = () => { const [x, y] = path.at(pos.u); packet.setAttribute('transform', `translate(${x},${y})`); };
    tl.set(path.path, { opacity: 1 }, t).set(packet, { opacity: 1 }, t)
      .fromTo(pos, { u: 0 }, { u: 1, duration: dur, ease: 'power1.inOut', onUpdate: place, onStart: place, immediateRender: false }, t)
      .set(packet, { opacity: 0 }, t + dur);
    return t + dur;
  };
  /* panel text and drawings enter as the camera closes in on panel k */
  const open = (t, k) => enter(t, [allBody[k], allTxt[k]], .5);
  const run = (t, state, vars, dur, render, ease = 'none') => tl.to(state, Object.assign({ duration: dur, ease, onUpdate: render }, vars), t);
  const flip = (t, state, vars, render) => tl.set(state, Object.assign({ onComplete: render }, vars), t);
  const rows = (t, nodes, each) => tl.fromTo(nodes, { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: .4, stagger: each, ease: 'expo.out', immediateRender: false }, t);

  beat('A prototype app shows landslide risk on a map.', t => {
    zones.forEach((z, k) => {
      enter(t + .4 + k * .5, z.g, .2);
      tl.to(z.ring, { attr: { r: z.z.r }, duration: .9, ease: 'expo.out' }, t + .4 + k * .5);
      enter(t + .9 + k * .5, z.tag, .4);
    });
    return .9 + (zones.length - 1) * .5 + .5;
  });

  beat('Each risk zone is a Firestore record: a coordinate, a radius and a state.', t => {
    cam(t, FRAMES[0], FAR);
    open(t + FAR - .5, 0);
    const a = t + FAR + .2;
    rows(a, fields[0].g, 0); flip(a + .3, Z, { pin: 1 }, renderZone);
    rows(a + .9, fields[1].g, 0); run(a + 1.2, Z, { sweep: 1 }, 1.4, renderZone, 'power1.inOut');
    rows(a + 2.9, fields[2].g, 0);
    STATES.forEach((_, k) => flip(a + 3.2 + k * 1.1, Z, { state: k + 1 }, renderZone));
    return a + 3.2 + STATES.length * 1.1 - t;
  });

  beat('A heatmap layer spreads each weighted point over a radius and sums the overlaps.', t => {
    cam(t, FRAMES[1], MOVE);
    open(t + MOVE - .5, 1);
    run(t + MOVE + .3, H, { n: POINTS.length }, POINTS.length * .7, renderHeat);
    rows(t + MOVE + 1.0, radiusRows, .9);
    return MOVE + .3 + POINTS.length * .7 + .3;
  });

  beat('The map shows the user’s current location.', t => {
    cam(t, FRAMES.you, FAR);
    leave(t, gTitle);
    enter(t + FAR - .3, gYou, .5);
    tl.to(halo, { attr: { r: PIN.halo + 10 }, duration: .6, ease: 'sine.inOut', yoyo: true, repeat: 3 }, t + FAR);
    enter(t + FAR + .3, gYouText, .5);
    return FAR + 2.4;
  });

  beat('The alert list gives each place its distance and its risk level.', t => {
    cam(t, FRAMES[2], FAR);
    leave(t + .6, gYouText);
    open(t + FAR - .5, 2);
    rows(t + FAR + .2, alertRows, .7);
    enter(t + FAR + .2 + ALERTS.length * .7, nearest, .5);
    return FAR + .2 + ALERTS.length * .7 + .5;
  });

  beat('In the prototype, a test button raises the alert of landslide risk nearby.', t => {
    cam(t, FRAMES[3], MOVE);
    open(t + MOVE - .5, 3);
    const tap = t + MOVE + .6;
    flip(tap, A, { test: 1 }, renderAlert);
    enter(tap + .3, raise, .3);
    tl.fromTo([dialog, dialogText], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .6, ease: 'expo.out', immediateRender: false }, tap + .5);
    tl.to(dialogEdge, { attr: { 'stroke-width': 5 }, duration: .2, yoyo: true, repeat: 3, ease: 'sine.inOut' }, tap + 1.1);
    return tap + 2.2 - t;
  });

  beat('Pressing Move loads a Google Directions route of ten driving steps.', t => {
    flip(t + .3, A, { move: 1 }, renderAlert);
    const arrive = send(t + .7, WIRES.move);
    cam(t + .7, FRAMES[4], MOVE);
    open(t + .7 + MOVE - .5, 4);
    run(arrive + .6, D, { u: STEPS }, STEPS * .42, renderSteps);
    enter(arrive + .6 + STEPS * .42, total, .5);
    return arrive + .6 + STEPS * .42 + .6 - t;
  });

  hold();
  beat('The route leads 5.9 km to the nearest shelter, the Hai Chau District Police.', t => {
    const arrive = send(t, WIRES.toMap, 1.5);
    cam(t, FRAMES.map, FAR);
    enter(t + FAR - .4, gTitle, .4);
    leave(arrive, Object.values(WIRES).map(w => w.path));
    enter(arrive - .3, gRoute, .3);
    enter(arrive, gSafe, .5);
    run(arrive + .4, R, { u: 1 }, 5.0, renderRoute, 'power1.inOut');
    return arrive + 5.6 - t;
  });

  beat('', t => {
    leave(t, [gRoute, gSafe, gYou, ...zones.map(z => z.g), ...zones.map(z => z.tag)]);
    return .6;
  });
}

  const film = Film.run({ svg, sub, open: FRAMES.map, setup, shots });
  renderRoute(); renderZone(); renderHeat(); renderAlert(); renderSteps();
  return film;
}
