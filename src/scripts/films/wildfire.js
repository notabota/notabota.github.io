import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* The surveyed area holds eight devices on two staggered rows; the band between the rows is left free for fires.
   The rows join a trunk east of the area that feeds the backend, the alert sits under the backend, and the trial
   results sit under the area. The camera visits the area, the network, the alert and the results in turn. */
const CH = FS * 0.6;                                // advance of one IBM Plex Mono character at FS
const AREA = { x: 200, y: 200, w: 600, h: 360 };
const ROW = [AREA.y + 90, AREA.y + 290];            // device rows
const PITCH = 130, COL0 = AREA.x + 70;               // the lower row is offset by half a pitch
const DEV_AT = [0, 1, 2, 3].map(k => [COL0 + k * PITCH, ROW[0]])
  .concat([0, 1, 2, 3].map(k => [COL0 + PITCH / 2 + k * PITCH, ROW[1]]));
const DEVICE = { half: 13, inset: 5, mast: 22, arcs: [9, 16] };   // body half-size, inner outline inset, mast height, radio arc radii
const BAND = (ROW[0] + DEVICE.half + ROW[1] - DEVICE.half - DEVICE.mast - DEVICE.arcs[1]) / 2;   // centre of the free band
const TRUNK = AREA.x + AREA.w + 40;
const BOX = { w: 340, h: 130, line1: 52, line2: 100 };   // backend and alert; 'automated alert' is 288 wide at FS
const BE = { x: TRUNK + 200, y: BAND - BOX.h / 2 };   // far enough east that the alert shot leaves the area and trunk out
const AL = { x: BE.x, y: BE.y + BOX.h + 70 };
const SCALE = { y: AREA.y + AREA.h + 40, minor: 8, major: 16 };   // tick lengths shared by the result axes; y places the area label
const RES = { x: AREA.x + 60, w: 480, acc: AREA.y + AREA.h + 250, bar: 28 };   // results: accuracy axis, then time axis
RES.time = RES.acc + 190;
const SECONDS = 6, WINDOW = 5;                      // the time axis runs past the 5 s window
const RING = 40;                                    // largest fire ring, clear of both device rows
/* each fire sits off the band's centre towards its device, so that device is plainly the nearest */
const FIRES = [
  { dev: 7, at: [DEV_AT[7][0], BAND + 25] },          // inside the network shot
  { dev: 0, at: [DEV_AT[0][0] + 40, BAND - 15] },
];
const SPEED = 520;                                  // report travel, world units per second

const FRAMES = {
  area: frame(AREA.x, AREA.y, AREA.x + AREA.w + 2 * CH, SCALE.y + SCALE.major + 44),
  net: frame(DEV_AT[6][0] - 40, AREA.y, BE.x + BOX.w, AREA.y + AREA.h),
  alert: frame(BE.x, BE.y, BE.x + BOX.w, AL.y + BOX.h),
  results: frame(RES.x - 20, RES.acc - RES.bar - 30 - FS, RES.x + RES.w + 3 * CH, RES.time + SCALE.major + 44),
};

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const doubleBox = (p, x, y, w, h, stroke) => {
  const outer = el(p, 'rect', { x, y, width: w, height: h, fill: '#fff', stroke, 'stroke-width': 2 });
  el(p, 'rect', { x: x + 7, y: y + 7, width: w - 14, height: h - 14, fill: 'none', stroke, 'stroke-width': 1 });
  return outer;
};

/* the surveyed area: a dashed boundary that runs past the edge of the closer shots */
const gArea = group('wildfire-area');
gArea.dataset.bleed = '';
el(gArea, 'rect', { x: AREA.x, y: AREA.y, width: AREA.w, height: AREA.h, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5, 'stroke-dasharray': '14 6 2 6' });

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

/* the backend, with a live count of the reports it has received */
const gBE = group('wildfire-backend');
const beRect = doubleBox(gBE, BE.x, BE.y, BOX.w, BOX.h, C.cobalt);
label(gBE, BE.x + BOX.w / 2, BE.y + BOX.line1, 'backend', C.cobalt, 'middle');
const reportsOut = label(gBE, BE.x + BOX.w / 2, BE.y + BOX.line2, 'reports = 0', C.cobalt, 'middle');

/* the alert, with a live count of the alerts sent */
const gAlert = group('wildfire-alert');
line(gAlert, BE.x + BOX.w / 2, BE.y + BOX.h, BE.x + BOX.w / 2, AL.y - 6, C.ink, 2, { 'marker-end': 'url(#ah)' });
const alRect = doubleBox(gAlert, AL.x, AL.y, BOX.w, BOX.h, C.orange);
label(gAlert, AL.x + BOX.w / 2, AL.y + BOX.line1, 'automated alert', C.orange, 'middle');
const alertsOut = label(gAlert, AL.x + BOX.w / 2, AL.y + BOX.line2, 'alerts = 0', C.orange, 'middle');

/* the devices: a double-outlined body, a lattice mast and two radio arcs that show while it transmits */
const gDev = group('wildfire-devices');
const devs = DEV_AT.map(([x, y]) => {
  const g = el(gDev, 'g', {}), tip = y - DEVICE.half - DEVICE.mast;
  const arcs = DEVICE.arcs.map(r => el(g, 'path', {
    d: `M${x - r * Math.sin(1)},${tip - r * Math.cos(1)} A${r},${r} 0 0 1 ${x + r * Math.sin(1)},${tip - r * Math.cos(1)}`,
    fill: 'none', stroke: C.cobalt, 'stroke-width': 2, 'stroke-linecap': 'round' }));
  line(g, x, y - DEVICE.half, x, tip, C.ink, 1.5);
  for (const [dy, half] of [[8, 6], [15, 4]]) line(g, x - half, tip + dy, x + half, tip + dy, C.ink, 1.2);
  el(g, 'rect', { x: x - DEVICE.half, y: y - DEVICE.half, width: 2 * DEVICE.half, height: 2 * DEVICE.half, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  const core = el(g, 'rect', { x: x - DEVICE.half + DEVICE.inset, y: y - DEVICE.half + DEVICE.inset, width: 2 * (DEVICE.half - DEVICE.inset), height: 2 * (DEVICE.half - DEVICE.inset), fill: '#fff', stroke: C.ink, 'stroke-width': 1 });
  return { arcs, core };
});

/* fires: a core and three spreading rings */
const fires = FIRES.map(({ at: [x, y] }, k) => {
  const g = group(`wildfire-fire${k}`);
  const rings = [0, 1, 2].map(() => el(g, 'circle', { cx: x, cy: y, r: 10, fill: 'none', stroke: C.rose, 'stroke-width': 2 }));
  el(g, 'circle', { cx: x, cy: y, r: 9, fill: C.rose });
  if (k === 0) label(g, x - RING - 14, y + 11, 'fire', C.rose, 'end');
  else label(g, x + RING + 14, y + 11, 'fire', C.rose);
  return { g, rings };
});

/* a report travelling along the wiring */
const token = el(svg, 'circle', { id: 'wildfire-token', r: 8, fill: C.cobalt });

/* the trial results: accuracy on a ticked 0 to 100% axis, and the 5 s window on a ticked time axis */
const gRes = group('wildfire-results');
const accX = a => RES.x + a / 100 * RES.w;
line(gRes, RES.x, RES.acc, RES.x + RES.w, RES.acc, C.ink, 2);
for (let k = 0; k <= 20; k++) line(gRes, accX(5 * k), RES.acc, accX(5 * k), RES.acc + (k % 10 ? (k % 2 ? SCALE.minor / 2 : SCALE.minor) : SCALE.major), C.ink, 1.2);
label(gRes, RES.x, RES.acc + SCALE.major + 36, '0', C.grey, 'middle');
label(gRes, RES.x + RES.w, RES.acc + SCALE.major + 36, '100%', C.grey, 'middle');
const accBar = el(gRes, 'rect', { x: RES.x, y: RES.acc - 6 - RES.bar, width: 0, height: RES.bar, fill: C.orange, 'fill-opacity': .14, stroke: C.orange, 'stroke-width': 2 });
const accOut = label(gRes, RES.x, RES.acc - RES.bar - 30, 'accuracy = 0%', C.orange);
const secX = s => RES.x + s / SECONDS * RES.w;
line(gRes, RES.x, RES.time, RES.x + RES.w + 20, RES.time, C.ink, 2, { 'marker-end': 'url(#ah)' });
for (let k = 0; k <= 2 * SECONDS; k++) line(gRes, secX(k / 2), RES.time, secX(k / 2), RES.time + (k % 2 ? SCALE.minor : SCALE.major), C.ink, 1.2);
label(gRes, RES.x, RES.time + SCALE.major + 36, '0', C.grey, 'middle');
label(gRes, secX(WINDOW), RES.time + SCALE.major + 36, '5 s', C.grey, 'middle');
const win = el(gRes, 'rect', { x: RES.x, y: RES.time - 6 - RES.bar, width: secX(WINDOW) - RES.x, height: RES.bar, fill: C.teal, 'fill-opacity': .12, stroke: C.teal, 'stroke-width': 2 });
const winTag = label(gRes, RES.x, RES.time - RES.bar - 30, 'detected within 5 s', C.teal);

/* the live counts and the accuracy readout */
const S = { reports: 0, alerts: 0, acc: 0 };
function render() {
  reportsOut.textContent = `reports = ${Math.round(S.reports)}`;
  alertsOut.textContent = `alerts = ${Math.round(S.alerts)}`;
  accOut.textContent = `accuracy = ${Math.round(S.acc)}%`;
  accBar.setAttribute('width', accX(S.acc) - RES.x);
}

/* ---------- the shot ---------- */
const at = p => `translate(${p[0]},${p[1]})`;
const route = k => { const [x, y] = DEV_AT[k]; return [[x, y], [TRUNK, y], [TRUNK, BAND], [BE.x, BAND]]; };
const SHOT_ONLY = ['#wildfire-net', '#wildfire-backend', '#wildfire-alert', '#wildfire-results', '#wildfire-fire0', '#wildfire-fire1', token];

function setup({ tl }) {
  tl.set(SHOT_ONLY, { opacity: 0 }, 0)
    .set(['#wildfire-area', '#wildfire-scale', '#wildfire-devices'], { opacity: 1 }, 0)
    .set(devs.flatMap(d => d.arcs), { opacity: 0, attr: { stroke: C.cobalt } }, 0)
    .set(devs.map(d => d.core), { attr: { fill: '#fff', stroke: C.ink } }, 0)
    .set([beRect, alRect], { attr: { 'stroke-width': 2 } }, 0)
    .set(win, { scaleX: 0, svgOrigin: `${RES.x} ${RES.time}` }, 0)
    .set(winTag, { opacity: 0 }, 0)
    .set(token, { attr: { fill: C.cobalt, transform: at(DEV_AT[0]) } }, 0)
    .set(S, { reports: 0, alerts: 0, acc: 0, onUpdate: render }, 0);
  fires.forEach(f => tl.set(f.rings, { opacity: 1, attr: { r: 10 } }, 0));
}

function shots({ tl, beat, cam, enter, leave, hold }) {
  /* a device's radio arcs flash outward in a colour */
  const transmit = (t, k, color) => {
    tl.set(devs[k].arcs, { attr: { stroke: color } }, t);
    devs[k].arcs.forEach((a, i) => tl.fromTo(a, { opacity: 0 }, { opacity: 1, duration: .25, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, t + i * .12));
    return .62;
  };
  /* a report rides the wiring to the backend and raises its count; returns the arrival time */
  let received = 0;
  const travel = (t, k, color) => {
    const n = ++received;
    const pts = route(k);
    tl.set(token, { opacity: 1, attr: { fill: color, transform: at(pts[0]) } }, t);
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / SPEED;
      tl.to(token, { attr: { transform: at(pts[i]) }, duration: d, ease: i === pts.length - 1 ? 'power2.out' : 'none' }, t);
      t += d;
    }
    tl.set(token, { opacity: 0 }, t);
    tl.to(S, { reports: n, duration: .01, onUpdate: render }, t);
    tl.to(beRect, { attr: { 'stroke-width': 4 }, duration: .18, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t);
    return t;
  };
  const burn = (t, k, dur) => {
    enter(t, `#wildfire-fire${k}`, .5);
    fires[k].rings.forEach((r, i) => tl.fromTo(r, { attr: { r: 10 }, opacity: 1 }, { attr: { r: RING }, opacity: 0, duration: 1.5, ease: 'power1.out', repeat: Math.floor(dur / 1.5) - 1, immediateRender: false }, t + i * .5));
  };
  const detect = (t, k) => { tl.to(devs[k].core, { attr: { fill: C.teal, stroke: C.teal }, duration: .3 }, t); return transmit(t + .2, k, C.teal); };
  const clear = (t, k) => tl.to(devs[k].core, { attr: { fill: '#fff', stroke: C.ink }, duration: .3 }, t);

  beat('Eight fire-detection devices are spread over a 1 km area.', t => {
    DEV_AT.forEach((_, k) => transmit(t + .6 + k * .3, k, C.cobalt));
    return .6 + 7 * .3 + .62;
  });

  beat('Each device reports to a backend.', t => {
    leave(t, '#wildfire-scale');
    cam(t, FRAMES.net, 1.4);
    enter(t + 1.0, '#wildfire-net', .6);
    enter(t + 1.3, '#wildfire-backend', .6);
    let end = 0;
    [3, 6, 7].forEach((k, i) => { const t0 = t + 2.0 + i * .7; transmit(t0, k, C.cobalt); end = travel(t0 + .3, k, C.cobalt); });
    return end + .4 - t;
  });

  const f0 = FIRES[0];
  beat('When a fire starts, the device nearest to it detects it.', t => {
    burn(t, 0, 15);
    return 1.2 + detect(t + 1.2, f0.dev);
  });

  hold();
  beat('The device reports the fire to the backend.', t => travel(t + .2, f0.dev, C.orange) + .5 - t);

  beat('The backend sends an automated alert.', t => {
    cam(t, FRAMES.alert, 1.4);
    enter(t + 1.2, '#wildfire-alert', .6);
    tl.to(S, { alerts: 1, duration: .01, onUpdate: render }, t + 1.8);
    tl.to(alRect, { attr: { 'stroke-width': 4 }, duration: .2, yoyo: true, repeat: 3, ease: 'sine.inOut' }, t + 1.8);
    return 2.6;
  });

  const f1 = FIRES[1];
  beat('A fire elsewhere in the area is detected by the device nearest to it.', t => {
    leave(t, ['#wildfire-net', '#wildfire-backend', '#wildfire-alert', '#wildfire-fire0']);
    clear(t, f0.dev);
    cam(t, FRAMES.area, 1.4);
    enter(t + 1.2, '#wildfire-scale', .5);
    burn(t + 1.6, 1, 7.5);
    return 2.8 + detect(t + 2.8, f1.dev);
  });

  beat('In controlled trials the system detected fires with 98% accuracy within 5 seconds.', t => {
    leave(t, ['#wildfire-fire1', '#wildfire-scale']);
    clear(t, f1.dev);
    cam(t, FRAMES.results, 1.4);
    enter(t + 1.2, '#wildfire-results', .5);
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
