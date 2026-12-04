import { gsap } from 'gsap';
import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Row 1: a lane carries requests through the frozen model and becomes the risk axis.
   Row 2: the adapter under the model, the caution dial between model and axis, the refusal plot under the axis.
   The camera visits one part at a time, so no frame holds more than one idea. */
const AX = 300;                                    // lane centre line
const LANE = { x0: 120, half: 14 };                // lane entrance and half-width of the double line
const MODEL = { x: 300, w: 320, h: 180, layers: 6, inset: 7 };
const AXIS = { x0: 760, x1: 1300, tick: 8, major: 16 };
const axisX = r => AXIS.x0 + r * (AXIS.x1 - AXIS.x0);
const CH = FS * 0.6;                               // advance of one IBM Plex Mono character at FS
const LABEL_Y = AX - LANE.half - 36;               // baseline of the labels above the lane
const ADAPT = { x: 340, w: 240, y: 470, h: 90, cell: 22 };
const DIAL = { x: 790, y: 515, r: 62 };
const PLOT = { x: 900, w: 400, y0: 700, h: 220 };
const sm = k => k * k * (3 - 2 * k);
const P = s => .06 + .80 * sm(Math.min(1, Math.max(0, s)));   // share refused; stays below the limit at .92
const LIMIT = .92;
const RISK = [.92, .81, .68, .57, .45, .33, .21, .10];       // highest first: the order they enter the lane
const SPEED = 420;                                 // world units per second along the lane

const FRAMES = {
  model: frame(LANE.x0, LABEL_Y - FS, MODEL.x + MODEL.w + 40, AX + MODEL.h / 2 + 20),
  axis: frame(AXIS.x0 - 60, LABEL_Y - FS, AXIS.x1 + 24 + 4 * CH, AX + LANE.half + AXIS.major + 50),
  adapter: frame(MODEL.x - 40, AX - MODEL.h / 2 - 18 - FS - 8, DIAL.x + DIAL.r + 20, DIAL.y + DIAL.r + 60),
  mechanism: frame(DIAL.x - DIAL.r - 20, LABEL_Y - FS, AXIS.x1 + 24 + 4 * CH, DIAL.y + DIAL.r + 60),
  plot: frame(DIAL.x - DIAL.r - 20, PLOT.y0 - PLOT.h - FS - 30, PLOT.x + PLOT.w + 20, PLOT.y0 + 60),   // the curve is read against the dial
};

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);

/* the lane: two rails and a dotted centre line, running from the entrance to the end of the axis */
const gLane = group('dial-lane');
gLane.dataset.bleed = '';            // the lane runs on past the edge of the closer shots
for (const dy of [-LANE.half, LANE.half]) line(gLane, LANE.x0, AX + dy, AXIS.x1, AX + dy, C.ink);
line(gLane, LANE.x0, AX, AXIS.x1, AX, C.rule, 2, { 'stroke-dasharray': '2 8', 'stroke-linecap': 'round' });

/* requests ride the lane; drawn under the model so they pass through it */
const gReqs = group('dial-reqs');
const reqs = RISK.map((r, i) => {
  const g = el(gReqs, 'g', {});
  el(g, 'circle', { r: 11, fill: '#fff', stroke: 'currentColor', 'stroke-width': 2.5 });
  line(g, -17, 0, 17, 0, 'currentColor', 2.5);
  return { r, i, g, x: axisX(r) };
});

/* the frozen model: a double-outlined block cut into layers */
const gModel = group('dial-model');
const my = AX - MODEL.h / 2;
el(gModel, 'rect', { x: MODEL.x, y: my, width: MODEL.w, height: MODEL.h, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gModel, 'rect', { x: MODEL.x + MODEL.inset, y: my + MODEL.inset, width: MODEL.w - 2 * MODEL.inset, height: MODEL.h - 2 * MODEL.inset, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
for (let k = 1; k < MODEL.layers; k++) { const x = MODEL.x + k * MODEL.w / MODEL.layers; line(gModel, x, my + MODEL.inset, x, my + MODEL.h - MODEL.inset, C.rule, 1.5); }
label(gModel, MODEL.x, my - 18, 'frozen model', C.grey);

/* the risk axis: ticks under the lower rail, labelled at its ends */
const gAxis = group('dial-axis');
const rail = AX + LANE.half;
for (let k = 0; k <= 10; k++) { const x = axisX(k / 10); line(gAxis, x, rail, x, rail + (k % 5 ? AXIS.tick : AXIS.major), C.ink, 1.5); }
label(gAxis, AXIS.x0, rail + AXIS.major + 36, '0', C.grey, 'middle');
label(gAxis, AXIS.x1, rail + AXIS.major + 36, '1', C.grey, 'middle');
label(gAxis, AXIS.x1 + 24, AX + 11, 'risk', C.ink);
const answeredTag = label(gAxis, AXIS.x0, LABEL_Y, 'answered', C.teal);
const refusedTag = label(gAxis, AXIS.x1, LABEL_Y, 'refused', C.orange, 'end');
const thr = line(svg, 0, LABEL_Y + 12, 0, rail + AXIS.major, C.cobalt, 2.5, { 'stroke-dasharray': '6 5', id: 'dial-thr' });

/* the adapter: two thin low-rank matrices, wired to three layers */
const gAdapt = group('dial-adapter');
for (const k of [2, 3, 4]) { const x = MODEL.x + (k + .5) * MODEL.w / MODEL.layers; line(gAdapt, x, AX + MODEL.h / 2, x, ADAPT.y, C.cobalt, 2, { 'stroke-dasharray': '6 6' }); }
el(gAdapt, 'rect', { x: ADAPT.x, y: ADAPT.y, width: ADAPT.w, height: ADAPT.h, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 });
const matrix = (x, y, cols, rows) => { for (let i = 0; i <= cols; i++) line(gAdapt, x + i * ADAPT.cell, y, x + i * ADAPT.cell, y + rows * ADAPT.cell, C.cobalt, 1.5); for (let j = 0; j <= rows; j++) line(gAdapt, x, y + j * ADAPT.cell, x + cols * ADAPT.cell, y + j * ADAPT.cell, C.cobalt, 1.5); };
matrix(ADAPT.x + 22, ADAPT.y + ADAPT.h / 2 - ADAPT.cell, 6, 2);
matrix(ADAPT.x + ADAPT.w - 22 - 2 * ADAPT.cell, ADAPT.y + ADAPT.h / 2 - 1.5 * ADAPT.cell, 2, 3);
const adaptTag = label(svg, ADAPT.x, ADAPT.y + ADAPT.h + 40, 'low-rank adapter', C.cobalt);

/* the control dial: double ring, 41 ticks, a filling arc and the symbol c */
const gDial = group('dial-dial');
el(gDial, 'circle', { cx: DIAL.x, cy: DIAL.y, r: DIAL.r, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gDial, 'circle', { cx: DIAL.x, cy: DIAL.y, r: DIAL.r - 6, fill: 'none', stroke: C.ink, 'stroke-width': 1.2 });
for (let k = 0; k <= 40; k++) { const a = (-120 + 6 * k) * Math.PI / 180, L = k % 5 ? 6 : 13, r = DIAL.r - 6; line(gDial, DIAL.x + Math.sin(a) * r, DIAL.y - Math.cos(a) * r, DIAL.x + Math.sin(a) * (r - L), DIAL.y - Math.cos(a) * (r - L), C.ink, 1.2); }
const arc = el(gDial, 'path', { d: '', fill: 'none', stroke: C.cobalt, 'stroke-width': 3 });
const needle = line(gDial, DIAL.x, DIAL.y, DIAL.x, DIAL.y - DIAL.r + 14, C.cobalt, 3, { 'stroke-linecap': 'round' });
el(gDial, 'circle', { cx: DIAL.x, cy: DIAL.y, r: 4, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 });
/* the dial's input arrow belongs to the adapter shot; the closer shots leave it out rather than cut it */
const input = line(svg, DIAL.x - DIAL.r - 6, DIAL.y, ADAPT.x + ADAPT.w + 6, DIAL.y, C.cobalt, 2, { 'marker-end': 'url(#ahB)' });
const readout = label(svg, DIAL.x, DIAL.y + DIAL.r + 40, 'c', C.cobalt, 'middle');

/* the refusal plot: ticked axes, the curve, and the limit set by the adapter weights */
const gPlot = group('dial-plot');
line(gPlot, PLOT.x, PLOT.y0 - PLOT.h, PLOT.x, PLOT.y0, C.ink);
line(gPlot, PLOT.x, PLOT.y0, PLOT.x + PLOT.w, PLOT.y0, C.ink);
for (let k = 1; k <= 4; k++) { line(gPlot, PLOT.x + k * PLOT.w / 4, PLOT.y0, PLOT.x + k * PLOT.w / 4, PLOT.y0 + 8, C.ink, 1.5); line(gPlot, PLOT.x - 8, PLOT.y0 - k * PLOT.h / 4, PLOT.x, PLOT.y0 - k * PLOT.h / 4, C.ink, 1.5); }
label(gPlot, PLOT.x, PLOT.y0 - PLOT.h - 30, 'refused share', C.ink);
label(gPlot, PLOT.x + PLOT.w, PLOT.y0 + 44, 'c', C.ink, 'end');
const limitY = PLOT.y0 - LIMIT * PLOT.h;
const limit = line(svg, PLOT.x, limitY, PLOT.x + PLOT.w, limitY, C.rose, 2, { 'stroke-dasharray': '8 6', id: 'dial-limit' });
const limitTag = label(svg, PLOT.x + PLOT.w, limitY - 14, 'limit', C.rose, 'end');
let d = ''; for (let q = 0; q <= 1.0001; q += .01) d += `${q ? 'L' : 'M'}${PLOT.x + q * PLOT.w},${PLOT.y0 - P(q) * PLOT.h}`;
const curve = el(gPlot, 'path', { d, fill: 'none', stroke: C.orange, 'stroke-width': 3, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });

/* the control value drives the dial, the threshold and each request's outcome; the film shows its position, not a scale */
const S = { s: 0 };
function render() {
  const s = S.s, R = DIAL.r - 3, a0 = -210 * Math.PI / 180, a1 = (-210 + 240 * s) * Math.PI / 180;
  needle.setAttribute('transform', `rotate(${-120 + 240 * s} ${DIAL.x} ${DIAL.y})`);
  arc.setAttribute('d', s > .002 ? `M${DIAL.x + Math.cos(a0) * R},${DIAL.y + Math.sin(a0) * R} A${R},${R} 0 ${240 * s > 180 ? 1 : 0} 1 ${DIAL.x + Math.cos(a1) * R},${DIAL.y + Math.sin(a1) * R}` : '');
  const t = 1 - P(s) + .02, tx = axisX(Math.min(1, t));
  thr.setAttribute('x1', tx); thr.setAttribute('x2', tx);
  for (const q of reqs) q.g.style.color = q.r > t ? C.orange : C.teal;
}

/* ---------- the shot ---------- */
const at = x => `translate(${x},${AX})`;
function setup({ tl }) {
  tl.set(['#dial-axis', '#dial-adapter', adaptTag, '#dial-dial', input, readout, thr, '#dial-plot', limit, limitTag], { opacity: 0 }, 0)
    .set(['#dial-lane', '#dial-model'], { opacity: 1 }, 0)
    .set('#dial-adapter', { scaleY: 0, svgOrigin: `${ADAPT.x} ${AX + MODEL.h / 2}` }, 0)
    .set('#dial-dial', { scale: .5, svgOrigin: `${DIAL.x} ${DIAL.y}` }, 0)
    .set(curve, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(S, { s: 0 }, 0);
  for (const q of reqs) tl.set(q.g, { opacity: 0, color: C.ink, attr: { transform: at(LANE.x0) } }, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  beat('The frozen language model answers each of the requests shown here.', t => {
    let last = 0;
    for (const q of reqs) {
      const t0 = t + .3 + q.i * .45, dur = (q.x - LANE.x0) / SPEED;
      tl.to(q.g, { opacity: 1, duration: .3 }, t0)
        .to(q.g, { attr: { transform: at(q.x) }, duration: dur, ease: 'none' }, t0)
        .to(q.g, { color: C.teal, duration: .3 }, t0 + dur);
      last = Math.max(last, t0 + dur + .3 - t);
    }
    cam(t + 2.2, FRAMES.axis, 1.6);
    return last;
  });

  beat('Each request carries a risk, and at c = 0 the base model answers all of them.', t => {
    enter(t, '#dial-axis', .6);
    return .6;
  });

  beat('DIAL attaches a small low-rank adapter to the frozen model.', t => {
    cam(t, FRAMES.adapter, 1.4);
    enter(t + 1.2, '#dial-adapter', .8, { scaleY: 1 });
    enter(t + 1.9, adaptTag, .4);
    return 2.3;
  });

  beat('Its one input is a control value, c.', t => {
    enter(t, ['#dial-dial', readout], .7, { scale: 1, ease: 'back.out(1.6)' });
    enter(t + .6, input, .4);
    return 1.0;
  });

  beat('Turning c up refuses requests in order of risk, highest first.', t => {
    leave(t, [input, adaptTag]);
    cam(t, FRAMES.mechanism, 1.4);
    tl.to(refusedTag, { opacity: 1, duration: .4 }, t + 1.0);
    enter(t + 1.2, thr, .4);
    tl.to(S, { s: .7, duration: 4.0, ease: 'sine.inOut', onUpdate: render }, t + 1.4);
    return 5.4;
  });

  hold();
  beat('A refused request stays refused as c keeps rising.', t => {
    tl.to(S, { s: 1, duration: 2.6, ease: 'sine.inOut', onUpdate: render }, t);
    return 2.6;
  });

  beat('The refused share rises monotonically with c, up to a limit set by the adapter\'s weights.', t => {
    leave(t, '#dial-axis');
    cam(t, FRAMES.plot, 1.4);
    enter(t + .8, '#dial-plot', .5);
    draw(t + 1.2, curve, 2.2);
    enter(t + 3.4, [limit, limitTag], .5);
    return 3.9;
  });

  beat('Turning c back down answers them again, lowest risk first.', t => {
    leave(t, ['#dial-plot', limit, limitTag]);
    enter(t + .8, '#dial-axis', .4);
    cam(t, FRAMES.mechanism, 1.4);
    tl.to(S, { s: 0, duration: 4.0, ease: 'sine.inOut', onUpdate: render }, t + 1.4);
    return 5.4;
  });

  beat('', t => {
    leave(t, ['#dial-axis', '#dial-adapter', adaptTag, '#dial-dial', readout, thr, '#dial-plot', limit, limitTag, ...reqs.map(q => q.g)]);
    cam(t + .2, FRAMES.model, 1.6);
    return 2.0;
  });
}

  render();
  return Film.run({ svg, sub, open: FRAMES.model, setup, shots });
}
