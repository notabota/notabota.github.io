import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* A survey sheet: the map with its neat line, and in its east margin the north arrow over the risk key, with the
   scale bar under the map. A slope stands wholly inside the east of the map, drawn as contours; the risk levels
   fill the ground between those contours. Buildings line the roads off the slope. The user stands on a road west
   of the slope, the push notification lies over the south of the map, and the safe points lie on roads away from
   the slope. A shot holds either the whole sheet or a part of the map that no border, building or contour
   crosses the edge of. The terrain, the buildings and the risk levels are illustrative. */
const CH = FS * 0.6;                                 // advance of one IBM Plex Mono character at FS
const MAP = { x: 120, y: 120, w: 680, h: 420, neat: 6, tick: 34 };
const ROAD = { half: 10 };
const ROAD_Y = [MAP.y + 70, MAP.y + 210, MAP.y + 360];
const ROAD_X = [MAP.x + 80, MAP.x + 320, MAP.x + 600];    // cross roads run only between the first and last road
const HILL = { x: MAP.x + 508, y: MAP.y + 148, rx: 110, ry: 90 };
const WOBBLE = [.07, .05];                           // amplitudes of the two waves that bend each contour
const CONTOURS = [.22, .48, .75, 1.05, 1.35];        // contour radii in units of the slope's radii
const LEVELS = [{ contour: 4, tint: .09 }, { contour: 3, tint: .11 }, { contour: 2, tint: .12, hatch: true }];   // lowest first; each lies over the ones before it
const SLOPE_EDGE = CONTOURS[CONTOURS.length - 1] * (1 + WOBBLE[0] + WOBBLE[1]) + .1;   // no contour reaches this radius
const NORTH = { x: MAP.x + MAP.w + 50, y: MAP.y + 60, h: 64, w: 14 };
const BAR = { x: MAP.x, y: MAP.y + MAP.h + 24, seg: 50, n: 4, h: 10 };
const KEY = { x: NORTH.x - 15, y: MAP.y + 190, w: 30, sh: 40, gap: 16 };   // a column of swatches, highest on top
const YOU = [MAP.x + 240, ROAD_Y[1]];
const PIN = { dot: 10, halo: 34, fix: 70, pulse: 6, moving: 16 };   // the accuracy ring closes from `fix` to `halo`
const SAFE = [[ROAD_X[1], ROAD_Y[2]], [ROAD_X[0], ROAD_Y[0]], [ROAD_X[0], ROAD_Y[2]]];   // the first is nearest
const SAFE_HALF = 11;
const NEAR_TAG = { y: SAFE[0][1] + ROAD.half + 34, half: 9 * CH };   // "nearest safe point", centred under its marker
const SEARCH_R = Math.hypot(SAFE[0][0] - YOU[0], SAFE[0][1] - YOU[1]);
const ROUTE = [YOU, [SAFE[0][0], YOU[1]], SAFE[0]];
const STOP = SAFE_HALF + PIN.moving + 6;             // the user's marker stops this short of the safe point
const TRAVEL = [ROUTE[0], ROUTE[1], [SAFE[0][0], SAFE[0][1] - STOP]];
const SPEED = 120;                                   // world units per second along the route
const NOTE = { w: 20 * CH + 96, h: 80, pad: 20, icon: 40, shadow: 6, slide: 12 };   // holds its 20-character line beside the icon
NOTE.x = YOU[0] - 220; NOTE.y = ROAD_Y[2] - NOTE.h / 2;
const LOT = { setback: 10, gap: 8, inset: 12, widths: [34, 26, 44, 30, 38], depths: [24, 30, 20, 28] };
/* the close shot: its east edge stops short of the slope, and its north and south edges run between building rows */
const CLOSE = { x1: HILL.x - SLOPE_EDGE * HILL.rx, y: YOU[1], h: 176 };
CLOSE.w = 1.6 * CLOSE.h; CLOSE.x0 = CLOSE.x1 - CLOSE.w; CLOSE.y0 = CLOSE.y - CLOSE.h / 2; CLOSE.y1 = CLOSE.y + CLOSE.h / 2;

const FRAMES = {
  sheet: frame(MAP.x - MAP.neat, MAP.y - MAP.neat, KEY.x + KEY.w + KEY.gap + 4 * CH, BAR.y + BAR.h + 8),
  close: `${CLOSE.x0} ${CLOSE.y0} ${CLOSE.w} ${CLOSE.h}`,
};

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);

const defs = el(svg, 'defs', {});
const hatch = el(defs, 'pattern', { id: 'landslide-hatch', patternUnits: 'userSpaceOnUse', width: 10, height: 10, patternTransform: 'rotate(45)' });
line(hatch, 0, 0, 0, 10, C.rose, 1.5);

/* the map's ground is larger than the close shot, which lies wholly inside it */
const gMap = group('landslide-map');
gMap.dataset.bleed = '';
el(gMap, 'rect', { x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h, fill: '#fff', stroke: 'none' });

/* buildings: a row of lots on each side of every through road, left out on the slope, beside the cross roads,
   across the edge of the close shot, and wherever a label, the user's accuracy ring or the leader will stand */
const onSlope = (x, y) => Math.hypot((x - HILL.x) / HILL.rx, (y - HILL.y) / HILL.ry) < SLOPE_EDGE;
const youClear = PIN.halo + PIN.pulse + 6;
const CLEAR = [
  [YOU[0] - youClear, YOU[1] - youClear, YOU[0] + youClear, YOU[1] + youClear],
  [YOU[0] - PIN.halo - 6 - 3 * CH - 8, YOU[1] - ROAD.half - 18 - FS, YOU[0], YOU[1]],
  [YOU[0] - 16, YOU[1], YOU[0] + 16, NOTE.y],
  [SAFE[0][0] - NEAR_TAG.half - 8, SAFE[0][1], SAFE[0][0] + NEAR_TAG.half + 8, MAP.y + MAP.h],
  ...ROAD_X.map(x => [x - ROAD.half - LOT.setback, ROAD_Y[0], x + ROAD.half + LOT.setback, ROAD_Y[2]]),
];
const gBuildings = group('landslide-buildings');
ROAD_Y.forEach((ry, row) => [-1, 1].forEach((side, s) => {
  let x = MAP.x + LOT.inset;
  for (let n = 0; ; n++) {
    const w = LOT.widths[(n + 2 * row + s) % LOT.widths.length], d = LOT.depths[(n + row + 2 * s) % LOT.depths.length];
    if (x + w > MAP.x + MAP.w - LOT.inset) break;
    const y = side < 0 ? ry - ROAD.half - LOT.setback - d : ry + ROAD.half + LOT.setback;
    const touchesClose = x < CLOSE.x1 && x + w > CLOSE.x0 && y < CLOSE.y1 && y + d > CLOSE.y0;
    const insideClose = x > CLOSE.x0 && x + w < CLOSE.x1 && y > CLOSE.y0 && y + d < CLOSE.y1;
    const blocked = CLEAR.some(([x0, y0, x1, y1]) => x < x1 && x + w > x0 && y < y1 && y + d > y0)
      || [[x, y], [x + w, y], [x, y + d], [x + w, y + d]].some(([px, py]) => onSlope(px, py))
      || (touchesClose && !insideClose);
    if (!blocked) el(gBuildings, 'rect', { x, y, width: w, height: d, fill: C.pale, stroke: C.rule, 'stroke-width': 1 });
    x += w + LOT.gap;
  }
}));

/* each contour is the slope's ellipse bent by two waves; the risk levels reuse the same outlines */
const outline = k => {
  let d = '';
  for (let i = 0; i <= 96; i++) {
    const a = i / 96 * 2 * Math.PI, s = CONTOURS[k] * (1 + WOBBLE[0] * Math.sin(3 * a + .6 + k) + WOBBLE[1] * Math.cos(5 * a - k));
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

/* roads: double rails with a dotted centre line; every outline first, then every fill, so junctions stay open.
   Roads run on through the close shot, and the map's border encloses it. */
const gRoads = group('landslide-roads');
gRoads.dataset.bleed = '';
const roads = ROAD_Y.map(y => `M${MAP.x},${y} H${MAP.x + MAP.w}`).concat(ROAD_X.map(x => `M${x},${ROAD_Y[0]} V${ROAD_Y[2]}`)).join(' ');
el(gRoads, 'path', { d: roads, fill: 'none', stroke: C.ink, 'stroke-width': 2 * ROAD.half + 3 });
el(gRoads, 'path', { d: roads, fill: 'none', stroke: '#fff', 'stroke-width': 2 * ROAD.half });
el(gRoads, 'path', { d: roads, fill: 'none', stroke: C.rule, 'stroke-width': 2, 'stroke-dasharray': '2 8', 'stroke-linecap': 'round' });
el(gRoads, 'rect', { x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
el(gRoads, 'rect', { x: MAP.x - MAP.neat, y: MAP.y - MAP.neat, width: MAP.w + 2 * MAP.neat, height: MAP.h + 2 * MAP.neat, fill: 'none', stroke: C.ink, 'stroke-width': 1 });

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

/* the search: one line toward each safe point, every tip riding the range ring as it grows from the user;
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
const losing = spokes.slice(1).flatMap(s => [s.line, s.head]);

/* the directions: the road tinted along the route under a dashed line, revealed by a mask that draws along it */
const routeD = 'M' + ROUTE.map(p => p.join(',')).join(' L');
const mask = el(defs, 'mask', { id: 'landslide-route-mask', maskUnits: 'userSpaceOnUse', x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h });
const reveal = el(mask, 'path', { d: routeD, fill: 'none', stroke: '#fff', 'stroke-width': 2 * ROAD.half, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const gRoute = group('landslide-route');
gRoute.setAttribute('mask', 'url(#landslide-route-mask)');
el(gRoute, 'path', { d: routeD, fill: 'none', stroke: C.teal, 'stroke-opacity': .2, 'stroke-width': 2 * ROAD.half - 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
el(gRoute, 'path', { d: routeD, fill: 'none', stroke: C.teal, 'stroke-width': 4, 'stroke-dasharray': '12 9', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

/* safe points: teal squares on the roads; the nearest one is filled and named once the search has found it */
const gSafe = group('landslide-safe');
for (const [x, y] of SAFE) {
  el(gSafe, 'rect', { x: x - SAFE_HALF, y: y - SAFE_HALF, width: 2 * SAFE_HALF, height: 2 * SAFE_HALF, rx: 3, fill: 'none', stroke: '#fff', 'stroke-width': 8 });
  el(gSafe, 'rect', { x: x - SAFE_HALF, y: y - SAFE_HALF, width: 2 * SAFE_HALF, height: 2 * SAFE_HALF, rx: 3, fill: '#fff', stroke: C.teal, 'stroke-width': 2.5 });
}
const nearMark = el(svg, 'rect', { id: 'landslide-near', x: SAFE[0][0] - SAFE_HALF + 5, y: SAFE[0][1] - SAFE_HALF + 5, width: 2 * SAFE_HALF - 10, height: 2 * SAFE_HALF - 10, rx: 1, fill: C.teal });
const nearTag = label(svg, SAFE[0][0], NEAR_TAG.y, 'nearest safe point', C.teal, 'middle');

const gRing = group('landslide-ring');
el(gRing, 'circle', { cx: YOU[0], cy: YOU[1], r: SEARCH_R, fill: 'none', stroke: C.cobalt, 'stroke-width': 2, 'stroke-dasharray': '3 7' });
for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, r0 = SEARCH_R - (k % 6 ? 6 : 12); line(gRing, YOU[0] + Math.cos(a) * r0, YOU[1] + Math.sin(a) * r0, YOU[0] + Math.cos(a) * SEARCH_R, YOU[1] + Math.sin(a) * SEARCH_R, C.cobalt, 1.5); }

/* the push notification: a double-outlined card with a warning icon, laid over the map as the app shows it,
   and a leader from the card to the user */
const gNote = group('landslide-note');
el(gNote, 'rect', { x: NOTE.x + NOTE.shadow, y: NOTE.y + NOTE.shadow, width: NOTE.w, height: NOTE.h, rx: 14, fill: C.rule });
el(gNote, 'rect', { x: NOTE.x, y: NOTE.y, width: NOTE.w, height: NOTE.h, rx: 14, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gNote, 'rect', { x: NOTE.x + 6, y: NOTE.y + 6, width: NOTE.w - 12, height: NOTE.h - 12, rx: 9, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
const ix = NOTE.x + NOTE.pad, iy = NOTE.y + NOTE.pad;
el(gNote, 'rect', { x: ix, y: iy, width: NOTE.icon, height: NOTE.icon, rx: 8, fill: '#fff', stroke: C.rose, 'stroke-width': 2 });
el(gNote, 'path', { d: `M${ix + NOTE.icon / 2},${iy + 8} L${ix + NOTE.icon - 8},${iy + NOTE.icon - 9} H${ix + 8} Z`, fill: 'none', stroke: C.rose, 'stroke-width': 2, 'stroke-linejoin': 'round' });
line(gNote, ix + NOTE.icon / 2, iy + 17, ix + NOTE.icon / 2, iy + 23, C.rose, 2.5, { 'stroke-linecap': 'round' });
label(gNote, ix + NOTE.icon + 16, iy + NOTE.icon - 9, 'landslide risk alert', C.rose);
const leader = line(svg, YOU[0], NOTE.y - 4, YOU[0], YOU[1] + PIN.halo + PIN.pulse + 4, C.rose, 2, { id: 'landslide-leader', 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });

/* the user: a location dot inside its accuracy ring */
const gYou = group('landslide-you');
const halo = el(gYou, 'circle', { cx: 0, cy: 0, r: PIN.halo, fill: C.cobalt, 'fill-opacity': .08, stroke: C.cobalt, 'stroke-width': 1.5, 'stroke-dasharray': '4 5' });
el(gYou, 'circle', { cx: 0, cy: 0, r: PIN.dot, fill: C.cobalt, stroke: '#fff', 'stroke-width': 3 });
const youTag = label(svg, YOU[0] - PIN.halo - 6, YOU[1] - ROAD.half - 18, 'you', C.cobalt, 'end');

/* the user's place along the route, as a share of the way travelled */
const at = p => `translate(${p[0]},${p[1]})`;
const legs = TRAVEL.slice(1).map((p, k) => Math.hypot(p[0] - TRAVEL[k][0], p[1] - TRAVEL[k][1]));
const travelLength = legs.reduce((a, b) => a + b);
const walk = { share: 0 };
function place() {
  let d = walk.share * travelLength, k = 0;
  while (k < legs.length - 1 && d > legs[k]) d -= legs[k++];
  const a = TRAVEL[k], b = TRAVEL[k + 1], f = d / legs[k];
  gYou.setAttribute('transform', at([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]));
}

/* ---------- the shot ---------- */
const SHOT_ONLY = ['#landslide-key', '#landslide-note', leader, '#landslide-spokes', '#landslide-route', '#landslide-safe', nearMark, nearTag, '#landslide-ring', '#landslide-you', youTag];

function setup({ tl }) {
  tl.set(SHOT_ONLY, { opacity: 0 }, 0)
    .set(['#landslide-map', '#landslide-buildings', '#landslide-roads', '#landslide-sheet', '#landslide-heat', '#landslide-contours'], { opacity: 1 }, 0)
    .set(bands, { opacity: 0, scale: .3, svgOrigin: `${HILL.x} ${HILL.y}` }, 0)
    .set(keySwatches, { opacity: 0 }, 0)
    .set(contours, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set('#landslide-note', { y: NOTE.slide }, 0)
    .set(leader, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set('#landslide-ring', { scale: 0, svgOrigin: `${YOU[0]} ${YOU[1]}` }, 0)
    .set(spokes.flatMap(s => [s.line, s.head]), { opacity: 1 }, 0)
    .set(spokes.map(s => s.line), { attr: { x2: YOU[0], y2: YOU[1] } }, 0)
    .set(spokes.map(s => s.head), { attr: { cx: YOU[0], cy: YOU[1] } }, 0)
    .set(walk, { share: 0 }, 0)
    .set(gYou, { attr: { transform: at(YOU) } }, 0)
    .set(halo, { attr: { r: PIN.halo } }, 0)
    .set(reveal, { attr: { 'stroke-dashoffset': 1 } }, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  beat('A prototype app shows landslide risk on a map.', t => {
    contours.forEach((c, k) => draw(t + .4 + k * .3, c, 1.6));
    return .4 + (contours.length - 1) * .3 + 1.6;
  });

  beat('A heatmap over the map marks where landslide risk is high.', t => {
    enter(t + .2, '#landslide-key', .5);
    bands.forEach((band, k) => {
      enter(t + .6 + k * .7, band, .9, { scale: 1 });
      enter(t + .6 + k * .7, keySwatches[k], .5);
    });
    return .6 + (bands.length - 1) * .7 + .9;
  });

  beat('The map shows the user’s current location.', t => {
    cam(t, FRAMES.close, 1.4);
    enter(t + 1.2, '#landslide-you', .5);
    tl.fromTo(halo, { attr: { r: PIN.fix } }, { attr: { r: PIN.halo }, duration: 1.1, ease: 'power3.out', immediateRender: false }, t + 1.2);
    enter(t + 2.2, youTag, .4);
    tl.to(halo, { attr: { r: PIN.halo + PIN.pulse }, duration: .5, ease: 'sine.inOut', yoyo: true, repeat: 1 }, t + 2.6);
    return 3.6;
  });

  beat('Alerts reach the user as push notifications.', t => {
    cam(t, FRAMES.sheet, 1.4);
    enter(t + 1.2, '#landslide-note', .7, { y: 0 });
    tl.set(leader, { opacity: 1 }, t + 1.9);
    draw(t + 1.9, leader, .5);
    tl.to(halo, { attr: { r: PIN.halo + PIN.pulse }, duration: .3, ease: 'sine.inOut', yoyo: true, repeat: 1 }, t + 2.4);
    return 3.0;
  });

  beat('The app finds the safe point nearest to the user.', t => {
    leave(t, ['#landslide-note', leader, youTag]);
    enter(t + .4, '#landslide-safe', .5);
    tl.to(['#landslide-ring', '#landslide-spokes'], { opacity: 1, duration: .2 }, t + .9)
      .to('#landslide-ring', { scale: 1, duration: 1.6, ease: 'power2.out' }, t + .9);
    for (const s of spokes) {
      tl.to(s.line, { attr: { x2: s.tip[0], y2: s.tip[1] }, duration: 1.6, ease: 'power2.out' }, t + .9)
        .to(s.head, { attr: { cx: s.tip[0], cy: s.tip[1] }, duration: 1.6, ease: 'power2.out' }, t + .9);
    }
    enter(t + 2.5, nearMark, .3);
    leave(t + 2.7, ['#landslide-ring', ...losing]);
    enter(t + 3.1, nearTag, .4);
    return 3.5;
  });

  hold();
  beat('It gives directions there along the roads.', t => {
    leave(t, '#landslide-spokes');
    tl.set('#landslide-route', { opacity: 1 }, t);
    draw(t + .2, reveal, 1.4);
    tl.to(halo, { attr: { r: PIN.moving }, duration: .4, ease: 'sine.inOut' }, t + 1.4);
    const d = travelLength / SPEED;
    tl.to(walk, { share: 1, duration: d, ease: 'sine.inOut', onUpdate: place }, t + 1.8);
    return 1.8 + d;
  });

  beat('', t => {
    leave(t, ['#landslide-heat', '#landslide-key', '#landslide-safe', '#landslide-you', '#landslide-route', '#landslide-contours', nearMark, nearTag]);
    return .7;
  });
}

  return Film.run({ svg, sub, open: FRAMES.sheet, setup, shots });
}
