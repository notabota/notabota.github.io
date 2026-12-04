import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* A survey sheet: the map with its neat line, the north arrow east of it and the scale bar under it. The risk
   surface sits on a slope in the east of the map, its key east of the map; the user stands on a road west of
   the slope, the push notification arrives above the map, and the safe points lie at junctions away from the
   slope. The surface is illustrative: a smooth slope stepped into three levels. */
const CH = FS * 0.6;                                 // advance of one IBM Plex Mono character at FS
const MAP = { x: 120, y: 120, w: 680, h: 420, neat: 6 };
const ROAD = { half: 10 };
const ROAD_Y = [MAP.y + 70, MAP.y + 210, MAP.y + 360];
const ROAD_X = [MAP.x + 120, MAP.x + 370, MAP.x + 600];   // cross roads run only between the first and last road
const HILL = { x: MAP.x + 540, y: MAP.y + 150, rx: 160, ry: 110 };
const risk = (x, y) => Math.exp(-(((x - HILL.x) / HILL.rx) ** 2 + ((y - HILL.y) / HILL.ry) ** 2));
const CELL = 40;
const LEVELS = [{ min: .6, tint: .28, hatch: true }, { min: .35, tint: .18 }, { min: .15, tint: .08 }];   // highest first
const CONTOURS = [.45, .75, 1.05, 1.35];             // contour radii in units of the slope's radii
const NORTH = { x: MAP.x + MAP.w + 50, y: MAP.y + 60, h: 64, w: 14 };
const BAR = { x: MAP.x, y: MAP.y + MAP.h + 24, seg: 50, n: 4, h: 10 };
const KEY = { x: MAP.x + MAP.w + 40, y: MAP.y + 230, sw: 80, h: 30 };
const YOU = [MAP.x + 300, ROAD_Y[1]];
const SAFE = [[ROAD_X[1], ROAD_Y[2]], [ROAD_X[0], ROAD_Y[0]], [ROAD_X[0], ROAD_Y[2]]];   // the first is nearest
const SAFE_HALF = 11;
const STRIP = { below: ROAD.half + 34, above: -(ROAD.half + 18) };   // safe-point label baselines from the marker
const STOP = ROAD.half + SAFE_HALF + 8;              // the user's marker stops this short of the safe point
const ROUTE = [YOU, [SAFE[0][0], YOU[1]], [SAFE[0][0], SAFE[0][1] - STOP]];
const SEARCH_R = Math.hypot(SAFE[0][0] - YOU[0], SAFE[0][1] - YOU[1]);
const NOTE = { w: 440, h: 136, pad: 20, icon: 40 };
NOTE.x = YOU[0] - 140; NOTE.y = MAP.y - NOTE.h - 40;
const PIN = { dot: 10, halo: 34 };

const FRAMES = {
  sheet: frame(MAP.x, MAP.y, NORTH.x + NORTH.w + CH, BAR.y + BAR.h + 8),
  heat: frame(HILL.x - 1.4 * HILL.rx, MAP.y, KEY.x + 14.2 * CH, MAP.y + MAP.h),
  you: frame(YOU[0] - 220, YOU[1] - 130, YOU[0] + 200, YOU[1] + 130),
  note: frame(NOTE.x, NOTE.y, NOTE.x + NOTE.w, YOU[1] + PIN.halo + 10),
  search: frame(SAFE[1][0] - 5 * CH, SAFE[1][1] + STRIP.above - FS, SAFE[0][0] + 5 * CH, SAFE[0][1] + STRIP.below + 10),
};

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);

const defs = el(svg, 'defs', {});
const clip = el(defs, 'clipPath', { id: 'landslide-clip' });
el(clip, 'rect', { x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h });
const hatch = el(defs, 'pattern', { id: 'landslide-hatch', patternUnits: 'userSpaceOnUse', width: 10, height: 10, patternTransform: 'rotate(45)' });
line(hatch, 0, 0, 0, 10, C.rose, 1.5);

/* the sheet: map, risk surface, contours and roads all run past the edge of the closer shots */
const gMap = group('landslide-map');
gMap.dataset.bleed = '';
el(gMap, 'rect', { x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h, fill: '#fff', stroke: 'none' });

const gHeat = group('landslide-heat');
gHeat.dataset.bleed = '';
const cells = LEVELS.map(() => []);
const swatch = (p, x, y, w, h, lv) => {
  const cs = [el(p, 'rect', { x, y, width: w, height: h, fill: C.rose, 'fill-opacity': lv.tint })];
  if (lv.hatch) cs.push(el(p, 'rect', { x, y, width: w, height: h, fill: 'url(#landslide-hatch)' }));
  return cs;
};
for (let x = MAP.x; x < MAP.x + MAP.w; x += CELL) for (let y = MAP.y; y < MAP.y + MAP.h; y += CELL) {
  const i = LEVELS.findIndex(l => risk(x + CELL / 2, y + CELL / 2) >= l.min);
  if (i >= 0) cells[i].push(...swatch(gHeat, x, y, CELL, CELL, LEVELS[i]));
}

const gContours = group('landslide-contours');
gContours.dataset.bleed = '';
gContours.setAttribute('clip-path', 'url(#landslide-clip)');
const contours = CONTOURS.map((c, k) => {
  let d = '';
  for (let i = 0; i <= 96; i++) {
    const a = i / 96 * 2 * Math.PI, s = c * (1 + .07 * Math.sin(3 * a + .6 + k) + .05 * Math.cos(5 * a - k));
    d += `${i ? 'L' : 'M'}${(HILL.x + Math.cos(a) * s * HILL.rx).toFixed(1)},${(HILL.y + Math.sin(a) * s * HILL.ry).toFixed(1)}`;
  }
  return el(gContours, 'path', { d: d + 'Z', fill: 'none', stroke: C.bar, 'stroke-width': k === 1 ? 2 : 1.2, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 0 });
});

/* roads: double rails with a dotted centre line; every outline first, then every fill, so junctions stay open */
const gRoads = group('landslide-roads');
gRoads.dataset.bleed = '';
const roads = ROAD_Y.map(y => `M${MAP.x},${y} H${MAP.x + MAP.w}`).concat(ROAD_X.map(x => `M${x},${ROAD_Y[0]} V${ROAD_Y[2]}`)).join(' ');
el(gRoads, 'path', { d: roads, fill: 'none', stroke: C.ink, 'stroke-width': 2 * ROAD.half + 3 });
el(gRoads, 'path', { d: roads, fill: 'none', stroke: '#fff', 'stroke-width': 2 * ROAD.half });
el(gRoads, 'path', { d: roads, fill: 'none', stroke: C.rule, 'stroke-width': 2, 'stroke-dasharray': '2 8', 'stroke-linecap': 'round' });
el(gRoads, 'rect', { x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
el(gRoads, 'rect', { x: MAP.x - MAP.neat, y: MAP.y - MAP.neat, width: MAP.w + 2 * MAP.neat, height: MAP.h + 2 * MAP.neat, fill: 'none', stroke: C.ink, 'stroke-width': 1 });

/* the north arrow and the scale bar, in the sheet's margin */
const gSheet = group('landslide-sheet');
label(gSheet, NORTH.x, NORTH.y - 14, 'N', C.ink, 'middle');
el(gSheet, 'path', { d: `M${NORTH.x},${NORTH.y} L${NORTH.x + NORTH.w / 2},${NORTH.y + NORTH.h} L${NORTH.x},${NORTH.y + NORTH.h * .78} Z`, fill: C.ink, stroke: C.ink, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
el(gSheet, 'path', { d: `M${NORTH.x},${NORTH.y} L${NORTH.x - NORTH.w / 2},${NORTH.y + NORTH.h} L${NORTH.x},${NORTH.y + NORTH.h * .78} Z`, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
for (let k = 0; k < BAR.n; k++) el(gSheet, 'rect', { x: BAR.x + k * BAR.seg, y: BAR.y, width: BAR.seg, height: BAR.h, fill: k % 2 ? '#fff' : C.ink, stroke: C.ink, 'stroke-width': 1.5 });
for (let k = 0; k <= 2 * BAR.n; k++) line(gSheet, BAR.x + k * BAR.seg / 2, BAR.y - (k % 2 ? 4 : 8), BAR.x + k * BAR.seg / 2, BAR.y, C.ink, 1.2);

/* the key: three stepped levels on a ticked scale */
const gKey = group('landslide-key');
label(gKey, KEY.x, KEY.y - 22, 'landslide risk', C.ink);
LEVELS.slice().reverse().forEach((lv, k) => swatch(gKey, KEY.x + k * KEY.sw, KEY.y, KEY.sw, KEY.h, lv));
el(gKey, 'rect', { x: KEY.x, y: KEY.y, width: 3 * KEY.sw, height: KEY.h, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 });
for (let k = 0; k <= 6; k++) line(gKey, KEY.x + k * KEY.sw / 2, KEY.y + KEY.h, KEY.x + k * KEY.sw / 2, KEY.y + KEY.h + (k % 2 ? 7 : 14), C.ink, 1.2);
label(gKey, KEY.x, KEY.y + KEY.h + 50, 'low', C.grey);
label(gKey, KEY.x + 3 * KEY.sw, KEY.y + KEY.h + 50, 'high', C.grey, 'end');

/* the push notification: a double-outlined card with a warning icon */
const gNote = group('landslide-note');
el(gNote, 'rect', { x: NOTE.x, y: NOTE.y, width: NOTE.w, height: NOTE.h, rx: 14, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gNote, 'rect', { x: NOTE.x + 6, y: NOTE.y + 6, width: NOTE.w - 12, height: NOTE.h - 12, rx: 9, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
const ix = NOTE.x + NOTE.pad, iy = NOTE.y + NOTE.pad;
el(gNote, 'rect', { x: ix, y: iy, width: NOTE.icon, height: NOTE.icon, rx: 8, fill: '#fff', stroke: C.rose, 'stroke-width': 2 });
el(gNote, 'path', { d: `M${ix + NOTE.icon / 2},${iy + 8} L${ix + NOTE.icon - 8},${iy + NOTE.icon - 9} H${ix + 8} Z`, fill: 'none', stroke: C.rose, 'stroke-width': 2, 'stroke-linejoin': 'round' });
line(gNote, ix + NOTE.icon / 2, iy + 17, ix + NOTE.icon / 2, iy + 23, C.rose, 2.5, { 'stroke-linecap': 'round' });
label(gNote, ix + NOTE.icon + 16, iy + NOTE.icon - 9, 'push notification', C.grey);
label(gNote, ix, NOTE.y + NOTE.h - NOTE.pad - 6, 'landslide risk alert', C.rose);

/* safe points: teal squares at junctions, each named in the strip beside its road */
const gSafe = group('landslide-safe');
const safeTags = SAFE.map(([x, y], k) => {
  el(gSafe, 'rect', { x: x - SAFE_HALF, y: y - SAFE_HALF, width: 2 * SAFE_HALF, height: 2 * SAFE_HALF, rx: 3, fill: '#fff', stroke: C.teal, 'stroke-width': 2.5 });
  return label(gSafe, x, y + (k === 1 ? STRIP.above : STRIP.below), 'safe point', C.teal, 'middle');
});
const nearMark = el(svg, 'rect', { id: 'landslide-near', x: SAFE[0][0] - SAFE_HALF + 5, y: SAFE[0][1] - SAFE_HALF + 5, width: 2 * SAFE_HALF - 10, height: 2 * SAFE_HALF - 10, rx: 1, fill: C.teal });

/* the search: a ticked range ring growing from the user */
const gRing = group('landslide-ring');
el(gRing, 'circle', { cx: YOU[0], cy: YOU[1], r: SEARCH_R, fill: 'none', stroke: C.cobalt, 'stroke-width': 2, 'stroke-dasharray': '3 7' });
for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, r0 = SEARCH_R - (k % 6 ? 6 : 12); line(gRing, YOU[0] + Math.cos(a) * r0, YOU[1] + Math.sin(a) * r0, YOU[0] + Math.cos(a) * SEARCH_R, YOU[1] + Math.sin(a) * SEARCH_R, C.cobalt, 1.5); }

/* the directions: a dashed teal line, revealed by a mask that draws along it */
const routeD = 'M' + ROUTE.map(p => p.join(',')).join(' L');
const mask = el(defs, 'mask', { id: 'landslide-route-mask', maskUnits: 'userSpaceOnUse', x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h });
const reveal = el(mask, 'path', { d: routeD, fill: 'none', stroke: '#fff', 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
el(svg, 'path', { id: 'landslide-route', d: routeD, fill: 'none', stroke: C.teal, 'stroke-width': 4, 'stroke-dasharray': '12 9', 'stroke-linecap': 'round', mask: 'url(#landslide-route-mask)' });

/* the user: a location dot with its accuracy ring */
const gYou = group('landslide-you');
const halo = el(gYou, 'circle', { cx: 0, cy: 0, r: PIN.halo, fill: 'none', stroke: C.cobalt, 'stroke-width': 1.5, 'stroke-dasharray': '4 5' });
el(gYou, 'circle', { cx: 0, cy: 0, r: PIN.dot, fill: C.cobalt, stroke: '#fff', 'stroke-width': 3 });
const youTag = label(svg, YOU[0] - PIN.halo - 6, YOU[1] - ROAD.half - 18, 'you', C.cobalt, 'end');

/* ---------- the shot ---------- */
const at = p => `translate(${p[0]},${p[1]})`;
const SHOT_ONLY = ['#landslide-key', '#landslide-note', '#landslide-safe', '#landslide-ring', '#landslide-you', '#landslide-route', nearMark, youTag];

function setup({ tl }) {
  tl.set(SHOT_ONLY, { opacity: 0 }, 0)
    .set(['#landslide-map', '#landslide-roads', '#landslide-sheet', '#landslide-heat', '#landslide-contours'], { opacity: 1 }, 0)
    .set(cells.flat(), { opacity: 0 }, 0)
    .set(contours, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set('#landslide-note', { y: -40 }, 0)
    .set('#landslide-ring', { scale: 0, svgOrigin: `${YOU[0]} ${YOU[1]}` }, 0)
    .set(gYou, { attr: { transform: at(YOU) } }, 0)
    .set(halo, { attr: { r: PIN.halo } }, 0)
    .set(reveal, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(safeTags, { opacity: 1 }, 0)
    .call(() => { safeTags[0].textContent = 'safe point'; }, null, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  beat('A prototype app shows landslide risk on a map.', t => {
    contours.forEach((c, k) => draw(t + .4 + k * .35, c, 1.6));
    return .4 + 3 * .35 + 1.6;
  });

  beat('A heatmap over the map marks where the risk of a landslide is high.', t => {
    leave(t, '#landslide-sheet');
    cam(t, FRAMES.heat, 1.4);
    cells.forEach((cs, i) => tl.to(cs, { opacity: 1, duration: .5, ease: 'expo.out', stagger: .6 / cs.length }, t + 1.3 + i * .7));
    enter(t + 3.2, '#landslide-key', .6);
    return 3.8;
  });

  beat('The map shows the user’s current location.', t => {
    leave(t, '#landslide-key');
    cam(t, FRAMES.you, 1.4);
    enter(t + 1.2, '#landslide-you', .5);
    enter(t + 1.5, youTag, .4);
    tl.to(halo, { attr: { r: PIN.halo + 10 }, duration: .6, ease: 'sine.inOut', yoyo: true, repeat: 3 }, t + 1.7);
    return 4.1;
  });

  beat('Alerts reach the user as push notifications.', t => {
    cam(t, FRAMES.note, 1.4);
    enter(t + 1.2, '#landslide-note', .8, { y: 0 });
    return 2.0;
  });

  beat('The app finds the safe point nearest to the user.', t => {
    leave(t, ['#landslide-note', youTag]);
    cam(t, FRAMES.search, 1.4);
    enter(t + 1.2, '#landslide-safe', .5);
    tl.to('#landslide-ring', { opacity: 1, duration: .2 }, t + 1.8)
      .to('#landslide-ring', { scale: 1, duration: 1.6, ease: 'power2.out' }, t + 1.8);
    enter(t + 3.4, nearMark, .3);
    leave(t + 3.6, ['#landslide-ring', safeTags[1], safeTags[2]]);
    tl.call(() => { safeTags[0].textContent = 'nearest safe point'; }, null, t + 3.9);
    return 4.2;
  });

  hold();
  beat('It gives directions there along the roads.', t => {
    tl.set('#landslide-route', { opacity: 1 }, t);
    draw(t + .2, reveal, 1.4);
    let s = t + 1.8;
    ROUTE.slice(1).forEach((p, k) => {
      const d = Math.hypot(p[0] - ROUTE[k][0], p[1] - ROUTE[k][1]) / 140;
      tl.to(gYou, { attr: { transform: at(p) }, duration: d, ease: 'sine.inOut' }, s);
      s += d;
    });
    return s - t;
  });

  beat('', t => {
    leave(t, ['#landslide-heat', '#landslide-safe', '#landslide-you', '#landslide-route', '#landslide-contours', nearMark]);
    cam(t + .2, FRAMES.sheet, 1.6);
    enter(t + 1.4, '#landslide-sheet', .4);
    return 2.0;
  });
}

  return Film.run({ svg, sub, open: FRAMES.sheet, setup, shots });
}
