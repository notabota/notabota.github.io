import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* The surveyed area holds eight devices on two staggered rows, each with its sensing range drawn round it; the band
   between the rows is left free for fires. The rows join a trunk east of the area that feeds the backend, the alert
   sits under the backend, and the trial results sit under the area. The camera visits the area, the network, the
   alert and the results in turn. */
const CH = FS * 0.6;                                // advance of one IBM Plex Mono character at FS
const AREA = { x: 200, y: 200, w: 600, h: 360 };
const ROW = [AREA.y + 90, AREA.y + 290];            // device rows
const PITCH = 130, COL0 = AREA.x + 70;               // the lower row is offset by half a pitch
const DEV_AT = [0, 1, 2, 3].map(k => [COL0 + k * PITCH, ROW[0]])
  .concat([0, 1, 2, 3].map(k => [COL0 + PITCH / 2 + k * PITCH, ROW[1]]));
const DEVICE = { half: 13, inset: 5, mast: 22, arcs: [9, 16] };   // body half-size, inner outline inset, mast height, radio arc radii
const RANGE = 56;                                   // sensing range radius; neighbouring ranges in a row stay apart
const BAND = (ROW[0] + DEVICE.half + ROW[1] - DEVICE.half - DEVICE.mast - DEVICE.arcs[1]) / 2;   // height at which the trunk feeds the backend
const MID = (ROW[0] + ROW[1]) / 2;                  // centre of the band between the two rows of ranges
const TRUNK = AREA.x + AREA.w + 40;
const BOX = { w: 340, h: 130, line1: 48, shadow: 7 };   // backend and alert; 'automated alert' is 288 wide at FS
const BE = { x: TRUNK + 200, y: BAND - BOX.h / 2 };   // far enough east that the alert shot leaves the area and trunk out
const AL = { x: BE.x, y: BE.y + BOX.h + 70 };
const MAP = { pitch: 26, rows: [78, 100], cell: 12, pad: 8 };   // the backend's device register, laid out like the network
const SIGN = { top: 68, h: 34, half: 19 };          // the warning triangle in the alert box
const WAVES = { gap: 12, radii: [16, 30, 44], span: .7 };   // the arcs the alert sends out from each side of its box
const SCALE = { y: AREA.y + AREA.h + 40, minor: 8, major: 16 };   // tick lengths shared by the result axes; y places the area label
const RES = { x: AREA.x + 60, w: 480, acc: AREA.y + AREA.h + 250, bar: 28 };   // results: accuracy axis, then time axis
RES.time = RES.acc + 190;
const SECONDS = 6, WINDOW = 5;                      // the time axis runs past the 5 s window
const FRONT = { start: 10, speed: 20, after: 6 };   // fire front: first radius, spread per second, further spread after detection
const SPEED = 520;                                  // report travel, world units per second
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/* each fire starts off the band's centre towards its device, and its front spreads until it enters that device's
   range: `reach` is the front's radius at that moment, `final` its radius when the shot leaves it */
const FIRES = [
  { dev: 7, at: [DEV_AT[7][0] - 45, MID + 10], side: -1 },   // inside the network shot, clear of the mast; side places the label
  { dev: 0, at: [DEV_AT[0][0] + 15, MID - 10], side: 1 },
].map(f => {
  const reach = dist(f.at, DEV_AT[f.dev]) - RANGE, final = reach + FRONT.after;
  if (DEV_AT.some((d, j) => j !== f.dev && dist(f.at, d) - RANGE <= final)) throw new Error(`fire at (${f.at}) enters a range other than device ${f.dev}'s`);
  return Object.assign(f, { reach, final });
});

const FRAMES = {
  area: frame(AREA.x, AREA.y, AREA.x + AREA.w + 2 * CH, SCALE.y + SCALE.major + 44),
  net: frame(DEV_AT[6][0] - 40, AREA.y, BE.x + BOX.w, AREA.y + AREA.h),
  alert: frame(BE.x, BE.y, BE.x + BOX.w, AL.y + BOX.h),
  results: frame(RES.x - 20, RES.acc - RES.bar - 30 - FS, RES.x + RES.w + 3 * CH, RES.time + SCALE.major + 44),
};
const IN_NET = DEV_AT.map((_, k) => k).filter(k =>DEV_AT[k][0] - RANGE > +FRAMES.net.split(' ')[0]);   // ranges the network shot holds whole

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const doubleBox = (p, x, y, w, h, stroke) => {
  el(p, 'rect', { x: x + BOX.shadow, y: y + BOX.shadow, width: w, height: h, fill: C.pale });
  const outer = el(p, 'rect', { x, y, width: w, height: h, fill: '#fff', stroke, 'stroke-width': 2 });
  el(p, 'rect', { x: x + 7, y: y + 7, width: w - 14, height: h - 14, fill: 'none', stroke, 'stroke-width': 1 });
  return outer;
};
/* a flame of height 27 s standing on (x, y + 13 s), with a smaller inner flame */
const flame = (p, x, y, s = 1) => {
  const drop = (k, dy, fill) => el(p, 'path', { fill, d: `M${x},${y + (dy - 14 * k) * s} C${x + 6 * k * s},${y + (dy - 6 * k) * s} ${x + 9 * k * s},${y + (dy - k) * s} ${x + 9 * k * s},${y + (dy + 4 * k) * s} A${9 * k * s},${9 * k * s} 0 0 1 ${x - 9 * k * s},${y + (dy + 4 * k) * s} C${x - 9 * k * s},${y + (dy - k) * s} ${x - 6 * k * s},${y + (dy - 6 * k) * s} ${x},${y + (dy - 14 * k) * s} Z` });
  drop(1, 0, C.rose);
  drop(.48, 6.2, C.orange);
};

/* the surveyed area: a dashed boundary that runs past the edge of the closer shots, over sloping ground drawn as
   contour lines and scattered trees */
const gArea = group('wildfire-area');
gArea.dataset.bleed = '';
el(gArea, 'rect', { x: AREA.x, y: AREA.y, width: AREA.w, height: AREA.h, fill: '#fff' });
const clip = el(gArea, 'clipPath', { id: 'wildfire-area-clip' });
el(clip, 'rect', { x: AREA.x, y: AREA.y, width: AREA.w, height: AREA.h });
const gContours = el(gArea, 'g', { 'clip-path': 'url(#wildfire-area-clip)', fill: 'none', stroke: C.rule, opacity: .7 });
const SLOPE = { at: [AREA.x - 140, AREA.y + AREA.h + 220], step: 46, index: 4 };   // contours are level curves round a summit south-west of the area
for (let k = 0, r = dist(SLOPE.at, [AREA.x, AREA.y + AREA.h]); r < dist(SLOPE.at, [AREA.x + AREA.w, AREA.y]) / .94; k++, r += SLOPE.step) {
  let d = '';
  for (let a = -1.52; a <= -.1; a += .02) {
    const q = r * (1 + .035 * Math.sin(5 * a + .6 + k * .05) + .02 * Math.sin(11 * a + 2.1));
    d += `${d ? 'L' : 'M'}${(SLOPE.at[0] + q * Math.cos(a)).toFixed(1)},${(SLOPE.at[1] + q * Math.sin(a)).toFixed(1)}`;
  }
  el(gContours, 'path', { d, 'stroke-width': k % SLOPE.index ? 1 : 1.8 });
}

const fireLabel = f => ({ x: f.at[0] + f.side * (f.final + 14), y: f.at[1] + 11 });
const TREES = { dx: 45, dy: 44, jitter: 12, share: .5, clear: 42 };
const noise = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const trees = [];
for (let i = 0; AREA.x + 30 + i * TREES.dx < AREA.x + AREA.w - 20; i++) for (let j = 0; AREA.y + 28 + j * TREES.dy < AREA.y + AREA.h - 20; j++) {
  if (noise(i, j, 0) > TREES.share) continue;
  const x = AREA.x + 30 + i * TREES.dx + (noise(i, j, 1) - .5) * 2 * TREES.jitter, y = AREA.y + 28 + j * TREES.dy + (noise(i, j, 2) - .5) * 2 * TREES.jitter;
  if (DEV_AT.some(d => dist([x, y], [d[0], d[1] - DEVICE.mast / 2]) < TREES.clear)) continue;   // clear of each device and its mast
  if (ROW.some(r => Math.abs(y - r) < 14)) continue;                                              // clear of the wiring
  if (FIRES.some(f => dist([x, y], f.at) < 22)) continue;                                         // clear of each flame
  if (FIRES.some(f => { const l = fireLabel(f), x0 = f.side < 0 ? l.x - 4 * CH : l.x; return x > x0 - 12 && x < x0 + 4 * CH + 12 && y > l.y - FS - 8 && y < l.y + 18; })) continue;
  trees.push({ at: [x, y], node: el(gArea, 'path', { d: `M${x},${y - 8} L${x + 5.5},${y + 2} L${x - 5.5},${y + 2} Z M${x},${y + 2} L${x},${y + 6}`, fill: '#fff', stroke: C.rule, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }) });
}
el(gArea, 'rect', { x: AREA.x, y: AREA.y, width: AREA.w, height: AREA.h, fill: 'none', stroke: C.ink, 'stroke-width': 1.5, 'stroke-dasharray': '14 6 2 6' });

/* the area's label under its boundary, in the project's own words: the source gives "a 1 km area" and no
   dimension, so no scale bar asserts one */
const gScale = group('wildfire-scale');
label(gScale, AREA.x, SCALE.y + SCALE.major + 36, '1 km area', C.grey);

/* the wiring: each row runs east to the trunk, which feeds the backend */
const gNet = group('wildfire-net');
gNet.dataset.bleed = '';
ROW.forEach((y, r) => line(gNet, DEV_AT[r * 4][0], y, TRUNK, y, C.rule, 2));
line(gNet, TRUNK, ROW[0], TRUNK, ROW[1], C.rule, 2);
line(gNet, TRUNK, BAND, BE.x - 6, BAND, C.ink, 2, { 'marker-end': 'url(#ah)' });
for (const y of [ROW[0], BAND, ROW[1]]) el(gNet, 'circle', { cx: TRUNK, cy: y, r: 4, fill: y === BAND ? C.ink : C.rule });

/* each device's sensing range */
const gRange = group('wildfire-range');
const ranges = DEV_AT.map(([x, y]) => el(gRange, 'circle', { cx: x, cy: y, r: RANGE, fill: C.teal, 'fill-opacity': 0, stroke: C.grey, 'stroke-width': 1.5, 'stroke-dasharray': '3 7', 'stroke-linecap': 'round' }));

/* fires: a flame, the front spreading from it, and two rings that keep rising inside the front */
const fires = FIRES.map((f, k) => {
  const [x, y] = f.at, g = group(`wildfire-fire${k}`);
  const front = el(g, 'circle', { cx: x, cy: y, r: FRONT.start, fill: C.rose, 'fill-opacity': .1, stroke: C.rose, 'stroke-width': 2 });
  const rings = [0, 1].map(() => el(g, 'circle', { cx: x, cy: y, r: FRONT.start, fill: 'none', stroke: C.rose, 'stroke-width': 1.2 }));
  const gFlame = el(g, 'g', {});
  flame(gFlame, x, y - 3);
  const l = fireLabel(f);
  /* the white outline keeps the label clear of the contour lines under it */
  el(g, 'text', { x: l.x, y: l.y, 'font-size': FS, fill: C.rose, 'text-anchor': f.side < 0 ? 'end' : 'start', stroke: '#fff', 'stroke-width': 7, 'stroke-linejoin': 'round', 'paint-order': 'stroke' }, 'fire');
  return { g, front, rings, gFlame, trees: trees.filter(t => dist(t.at, f.at) < f.final) };
});

/* the devices: a shaded double-outlined body, a lattice mast and two radio arcs that show while it transmits */
const gDev = group('wildfire-devices');
const devs = DEV_AT.map(([x, y]) => {
  const g = el(gDev, 'g', {}), tip = y - DEVICE.half - DEVICE.mast;
  const arcs = DEVICE.arcs.map(r => el(g, 'path', {
    d: `M${x - r * Math.sin(1)},${tip - r * Math.cos(1)} A${r},${r} 0 0 1 ${x + r * Math.sin(1)},${tip - r * Math.cos(1)}`,
    fill: 'none', stroke: C.cobalt, 'stroke-width': 2, 'stroke-linecap': 'round' }));
  el(g, 'ellipse', { cx: x, cy: y + DEVICE.half + 3, rx: DEVICE.half + 3, ry: 3.5, fill: C.rule, opacity: .6 });
  line(g, x, y - DEVICE.half, x, tip, C.ink, 1.5);
  for (const [dy, half] of [[8, 6], [15, 4]]) line(g, x - half, tip + dy, x + half, tip + dy, C.ink, 1.2);
  el(g, 'circle', { cx: x, cy: tip, r: 2.5, fill: C.ink });
  el(g, 'rect', { x: x - DEVICE.half, y: y - DEVICE.half, width: 2 * DEVICE.half, height: 2 * DEVICE.half, fill: C.pale, stroke: C.ink, 'stroke-width': 2 });
  const core = el(g, 'rect', { x: x - DEVICE.half + DEVICE.inset, y: y - DEVICE.half + DEVICE.inset, width: 2 * (DEVICE.half - DEVICE.inset), height: 2 * (DEVICE.half - DEVICE.inset), fill: '#fff', stroke: C.ink, 'stroke-width': 1 });
  return { arcs, core };
});

/* the backend: under its name, a register with one cell per device, laid out like the network */
const gBE = group('wildfire-backend');
const beRect = doubleBox(gBE, BE.x, BE.y, BOX.w, BOX.h, C.cobalt);
label(gBE, BE.x + BOX.w / 2, BE.y + BOX.line1, 'backend', C.cobalt, 'middle');
const mapX = k => BE.x + BOX.w / 2 + ((k % 4) - 1.5 + (k < 4 ? -.25 : .25)) * MAP.pitch;
const mapW = 3.5 * MAP.pitch + MAP.cell + 2 * MAP.pad;
el(gBE, 'rect', { x: BE.x + BOX.w / 2 - mapW / 2, y: BE.y + MAP.rows[0] - MAP.cell / 2 - MAP.pad, width: mapW, height: MAP.rows[1] - MAP.rows[0] + MAP.cell + 2 * MAP.pad, fill: 'none', stroke: C.grey, 'stroke-width': 1, 'stroke-dasharray': '7 3 1 3' });
const cells = DEV_AT.map((_, k) => el(gBE, 'rect', { x: mapX(k) - MAP.cell / 2, y: BE.y + MAP.rows[k < 4 ? 0 : 1] - MAP.cell / 2, width: MAP.cell, height: MAP.cell, fill: '#fff', stroke: C.cobalt, 'stroke-width': 1.5 }));

/* the alert: a warning sign under its name, and arcs that leave both sides of the box when it is sent */
const gAlert = group('wildfire-alert');
const ALX = AL.x + BOX.w / 2;
line(gAlert, ALX, BE.y + BOX.h, ALX, AL.y - 6, C.ink, 2, { 'marker-end': 'url(#ah)' });
const alRect = doubleBox(gAlert, AL.x, AL.y, BOX.w, BOX.h, C.orange);
label(gAlert, ALX, AL.y + BOX.line1, 'automated alert', C.orange, 'middle');
const sign = el(gAlert, 'path', { d: `M${ALX},${AL.y + SIGN.top} L${ALX + SIGN.half},${AL.y + SIGN.top + SIGN.h} L${ALX - SIGN.half},${AL.y + SIGN.top + SIGN.h} Z`, fill: C.orange, 'fill-opacity': 0, stroke: C.orange, 'stroke-width': 2, 'stroke-linejoin': 'round' });
el(gAlert, 'path', { d: `M${ALX},${AL.y + SIGN.top + 12} L${ALX},${AL.y + SIGN.top + 22}`, stroke: C.orange, 'stroke-width': 2.5, 'stroke-linecap': 'round' });
el(gAlert, 'circle', { cx: ALX, cy: AL.y + SIGN.top + 28, r: 1.7, fill: C.orange });
const waves = WAVES.radii.map(r => [-1, 1].map(side => {
  const cx = ALX + side * (BOX.w / 2 + WAVES.gap), cy = AL.y + BOX.h / 2, dx = side * r * Math.cos(WAVES.span), dy = r * Math.sin(WAVES.span);
  return el(gAlert, 'path', { d: `M${cx + dx},${cy - dy} A${r},${r} 0 0 ${side > 0 ? 1 : 0} ${cx + dx},${cy + dy}`, fill: 'none', stroke: C.orange, 'stroke-width': 2, 'stroke-linecap': 'round' });
}));

/* a report travelling along the wiring */
const token = el(svg, 'g', { id: 'wildfire-token' });
el(token, 'circle', { r: 12, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, opacity: .45 });
el(token, 'circle', { r: 6.5, fill: 'currentColor' });

/* the trial results: accuracy on a ticked 0 to 100% axis, and the 5 s window on a ticked time axis that starts
   at the fire */
const gRes = group('wildfire-results');
const accX = a => RES.x + a / 100 * RES.w;
el(gRes, 'rect', { x: RES.x, y: RES.acc - 6 - RES.bar, width: RES.w, height: RES.bar, fill: C.pale });
line(gRes, RES.x, RES.acc, RES.x + RES.w, RES.acc, C.ink, 2);
for (let k = 0; k <= 20; k++) line(gRes, accX(5 * k), RES.acc, accX(5 * k), RES.acc + (k % 10 ? (k % 2 ? SCALE.minor / 2 : SCALE.minor) : SCALE.major), C.ink, 1.2);
label(gRes, RES.x, RES.acc + SCALE.major + 36, '0', C.grey, 'middle');
label(gRes, RES.x + RES.w, RES.acc + SCALE.major + 36, '100%', C.grey, 'middle');
const accBar = el(gRes, 'rect', { x: RES.x, y: RES.acc - 6 - RES.bar, width: 0, height: RES.bar, fill: C.orange, 'fill-opacity': .14, stroke: C.orange, 'stroke-width': 2 });
const accOut = label(gRes, RES.x, RES.acc - RES.bar - 30, 'accuracy = 0%', C.orange);
const secX = s => RES.x + s / SECONDS * RES.w;
el(gRes, 'rect', { x: RES.x, y: RES.time - 6 - RES.bar, width: RES.w, height: RES.bar, fill: C.pale });
line(gRes, RES.x, RES.time, RES.x + RES.w + 20, RES.time, C.ink, 2, { 'marker-end': 'url(#ah)' });
for (let k = 0; k <= 2 * SECONDS; k++) line(gRes, secX(k / 2), RES.time, secX(k / 2), RES.time + (k % 2 ? SCALE.minor : SCALE.major), C.ink, 1.2);
flame(gRes, RES.x, RES.time + SCALE.major + 24, .8);
label(gRes, secX(WINDOW), RES.time + SCALE.major + 36, '5 s', C.grey, 'middle');
const win = el(gRes, 'rect', { x: RES.x, y: RES.time - 6 - RES.bar, width: secX(WINDOW) - RES.x, height: RES.bar, fill: C.teal, 'fill-opacity': .12, stroke: C.teal, 'stroke-width': 2 });
const winTag = label(gRes, RES.x, RES.time - RES.bar - 30, 'detection', C.teal);

/* the accuracy readout */
const S = { acc: 0 };
function render() {
  accOut.textContent = `accuracy = ${Math.round(S.acc)}%`;
  accBar.setAttribute('width', accX(S.acc) - RES.x);
}

/* ---------- the shot ---------- */
const at = p => `translate(${p[0]},${p[1]})`;
const route = k => { const [x, y] = DEV_AT[k]; return [[x, y], [TRUNK, y], [TRUNK, BAND], [BE.x, BAND]]; };
const SHOT_ONLY = ['#wildfire-net', '#wildfire-backend', '#wildfire-alert', '#wildfire-results', '#wildfire-fire0', '#wildfire-fire1', token, ...ranges, ...waves.flat()];

function setup({ tl }) {
  tl.set(SHOT_ONLY, { opacity: 0 }, 0)
    .set(['#wildfire-area', '#wildfire-scale', '#wildfire-devices', '#wildfire-range'], { opacity: 1 }, 0)
    .set(devs.flatMap(d => d.arcs), { opacity: 0, attr: { stroke: C.cobalt } }, 0)
    .set(devs.map(d => d.core), { attr: { fill: '#fff', stroke: C.ink } }, 0)
    .set(ranges, { attr: { r: RANGE, stroke: C.grey, 'stroke-width': 1.5, 'fill-opacity': 0 } }, 0)
    .set(trees.map(t => t.node), { attr: { stroke: C.rule } }, 0)
    .set(cells, { attr: { fill: '#fff', stroke: C.cobalt } }, 0)
    .set([beRect, alRect], { attr: { 'stroke-width': 2 } }, 0)
    .set(sign, { attr: { 'fill-opacity': 0 } }, 0)
    .set(win, { scaleX: 0, svgOrigin: `${RES.x} ${RES.time}` }, 0)
    .set(winTag, { opacity: 0 }, 0)
    .set(token, { color: C.cobalt, attr: { transform: at(DEV_AT[0]) } }, 0)
    .set(S, { acc: 0, onUpdate: render }, 0);
  fires.forEach(f => tl.set(f.front, { attr: { r: FRONT.start } }, 0).set(f.rings, { opacity: 0, attr: { r: FRONT.start } }, 0));
}

function shots({ tl, beat, cam, enter, leave, hold }) {
  /* a device's radio arcs flash outward in a colour */
  const transmit = (t, k, color) => {
    tl.set(devs[k].arcs, { attr: { stroke: color } }, t);
    devs[k].arcs.forEach((a, i) => tl.fromTo(a, { opacity: 0 }, { opacity: 1, duration: .25, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, t + i * .12));
    return .62;
  };
  /* a report rides the wiring to the backend, where the sending device's cell takes its colour; `kept` leaves the
     cell lit. Returns the arrival time. */
  const travel = (t, k, color, kept) => {
    const pts = route(k);
    tl.set(token, { opacity: 1, color, attr: { transform: at(pts[0]) } }, t);
    for (let i = 1; i < pts.length; i++) {
      const d = dist(pts[i], pts[i - 1]) / SPEED;
      tl.to(token, { attr: { transform: at(pts[i]) }, duration: d, ease: i === pts.length - 1 ? 'power2.out' : 'none' }, t);
      t += d;
    }
    tl.set(token, { opacity: 0 }, t);
    tl.to(cells[k], { attr: { fill: color, stroke: color }, duration: .15 }, t);
    if (!kept) tl.to(cells[k], { attr: { fill: '#fff', stroke: C.cobalt }, duration: .6, ease: 'power1.in' }, t + .35);
    tl.to(beRect, { attr: { 'stroke-width': 4 }, duration: .18, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t);
    return t;
  };
  /* a fire starts and its front spreads at a steady speed until it enters its device's range, charring the trees
     it passes. Returns the moment of entry and `until`, which keeps the fire alive up to the time the shot leaves it. */
  const burn = (t, k) => {
    const f = FIRES[k], fire = fires[k], [x, y] = f.at, t0 = t + .3, grow = (f.reach - FRONT.start) / FRONT.speed, entry = t0 + grow;
    enter(t, fire.g, .4);
    tl.fromTo(fire.front, { attr: { r: FRONT.start } }, { attr: { r: f.reach }, duration: grow, ease: 'none', immediateRender: false }, t0);
    const until = end => {
      tl.to(fire.front, { attr: { r: f.final }, duration: end - entry, ease: 'sine.out' }, entry);
      fire.rings.forEach((r, i) => {
        const from = entry + i * .75, repeat = Math.floor((end - from) / 1.5) - 1;
        if (repeat >= 0) tl.fromTo(r, { attr: { r: FRONT.start }, opacity: .9 }, { attr: { r: f.reach }, opacity: 0, duration: 1.5, ease: 'power1.out', repeat, immediateRender: false }, from);
      });
      tl.fromTo(fire.gFlame, { scale: 1, svgOrigin: `${x} ${y + 10}` }, { scale: 1.16, duration: .35, ease: 'sine.inOut', yoyo: true, repeat: Math.floor((end - t) / .35) - 1, immediateRender: false }, t);
      for (const tree of fire.trees) {
        const d = dist(tree.at, f.at);
        const when = d <= f.reach ? t0 + grow * Math.max(0, d - FRONT.start) / (f.reach - FRONT.start)
          : entry + (end - entry) * Math.asin((d - f.reach) / (f.final - f.reach)) * 2 / Math.PI;   // inverse of the sine.out spread
        tl.to(tree.node, { attr: { stroke: C.rose }, duration: .25 }, when);
        tl.to(tree.node, { attr: { stroke: C.rule }, duration: .3 }, end);
      }
    };
    return { entry, until };
  };
  const detect = (t, k) => {
    tl.to(ranges[k], { attr: { stroke: C.teal, 'stroke-width': 3, 'fill-opacity': .14 }, duration: .3 }, t);
    tl.to(devs[k].core, { attr: { fill: C.teal, stroke: C.teal }, duration: .3 }, t + .1);
    return .3 + transmit(t + .3, k, C.teal);
  };
  const clear = (t, k) => {
    tl.to(devs[k].core, { attr: { fill: '#fff', stroke: C.ink }, duration: .3 }, t);
    tl.to(ranges[k], { attr: { stroke: C.grey, 'stroke-width': 1.5, 'fill-opacity': 0 }, duration: .3 }, t);
  };

  beat('Eight fire-detection devices are spread over a 1 km area.', t => {
    DEV_AT.forEach((_, k) => {
      const t0 = t + .6 + k * .3;
      transmit(t0, k, C.cobalt);
      tl.fromTo(ranges[k], { attr: { r: DEVICE.half }, opacity: 0 }, { attr: { r: RANGE }, opacity: 1, duration: .8, ease: 'expo.out', immediateRender: false }, t0);
    });
    return .6 + 7 * .3 + .8;
  });

  beat('Each device reports to a backend.', t => {
    leave(t, ['#wildfire-scale', ...ranges]);
    cam(t, FRAMES.net, 1.4);
    enter(t + 1.0, '#wildfire-net', .6);
    enter(t + 1.3, '#wildfire-backend', .6);
    let end = 0;
    [3, 6, 7].forEach((k, i) => { const t0 = t + 2.0 + i * .7; transmit(t0, k, C.cobalt); end = travel(t0 + .3, k, C.cobalt, false); });
    return end + .95 - t;
  });

  const f0 = FIRES[0];
  let fire0;
  beat('When a fire starts, the device nearest to it detects it.', t => {
    enter(t, IN_NET.map(k => ranges[k]), .5);
    fire0 = burn(t + .3, 0);
    return fire0.entry + detect(fire0.entry, f0.dev) - t;
  });

  hold();
  beat('The device reports the fire to the backend.', t => travel(t + .2, f0.dev, C.orange, true) + .5 - t);

  beat('The backend sends an automated alert.', t => {
    const top = [ALX, BE.y + BOX.h], sent = t + 2.0;
    cam(t, FRAMES.alert, 1.4);
    enter(t + 1.2, '#wildfire-alert', .6);
    tl.set(token, { opacity: 1, color: C.orange, attr: { transform: at(top) } }, t + 1.7)
      .to(token, { attr: { transform: at([ALX, AL.y]) }, duration: .3, ease: 'power2.in' }, t + 1.7)
      .set(token, { opacity: 0 }, sent);
    tl.to(sign, { attr: { 'fill-opacity': .22 }, duration: .3 }, sent);
    tl.to(alRect, { attr: { 'stroke-width': 4 }, duration: .2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, sent);
    waves.forEach((pair, i) => {
      tl.to(pair, { opacity: 1, duration: .25, ease: 'sine.out' }, sent + .1 + i * .15);
      tl.to(pair, { opacity: .25, duration: .25, yoyo: true, repeat: 1, ease: 'sine.inOut' }, sent + .7 + i * .15);
    });
    return 3.5;
  });

  const f1 = FIRES[1];
  let fire1;
  beat('A fire elsewhere is detected by the device nearest to it.', t => {
    leave(t, ['#wildfire-net', '#wildfire-backend', '#wildfire-alert', '#wildfire-fire0']);
    fire0.until(t + .3);
    clear(t, f0.dev);
    cam(t, FRAMES.area, 1.4);
    enter(t + .3, ranges, .5);
    enter(t + 1.2, '#wildfire-scale', .5);
    fire1 = burn(t + 1.5, 1);
    return fire1.entry + detect(fire1.entry, f1.dev) - t;
  });

  beat('In controlled trials it detected fires with 98% accuracy within 5 seconds.', t => {
    leave(t, ['#wildfire-fire1', '#wildfire-scale', ...ranges]);
    fire1.until(t + .3);
    clear(t, f1.dev);
    cam(t, FRAMES.results, 1.4);
    enter(t + .6, '#wildfire-results', .5);
    tl.to(S, { acc: 98, duration: 1.8, ease: 'power2.out', onUpdate: render }, t + 1.6);
    tl.to(win, { scaleX: 1, duration: 1.0, ease: 'expo.out' }, t + 3.2);
    enter(t + 3.6, winTag, .4);
    return 4.0;
  });

  beat('', t => {
    leave(t, '#wildfire-results');
    cam(t + .2, FRAMES.area, 1.6);
    enter(t + 1.4, '#wildfire-scale', .4);
    return 2.0;
  });
}

  render();
  return Film.run({ svg, sub, open: FRAMES.area, setup, shots });
}
