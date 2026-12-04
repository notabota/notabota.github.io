import { gsap } from 'gsap';
import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Row 1: a lane carries requests through the frozen model and becomes the risk axis.
   Row 2: the adapter under the model, its output scaled by the caution dial and added back to the lane,
   and the plot of the hidden-state change under the axis.
   The camera visits one part at a time, so no frame holds more than one idea. */
const AX = 300;                                    // lane centre line
const LANE = { x0: 120, half: 14 };                // lane entrance and half-width of the double line
const MODEL = { x: 300, w: 320, h: 180, layers: 6, inset: 7, nodes: [-52, 0, 52] };
const AXIS = { x0: 760, x1: 1300, tick: 8, major: 16 };
const axisX = r => AXIS.x0 + r * (AXIS.x1 - AXIS.x0);
const CH = FS * 0.6;                               // advance of one IBM Plex Mono character at FS
const LABEL_Y = AX - LANE.half - 36;               // baseline of the labels above the lane
const ADAPT = { x: 340, w: 240, y: 470, h: 90, cell: 22 };
const DIAL = { x: 790, y: 515, r: 62, bezel: 9 };
const JOIN = { x: 672, add: 15, gate: 13 };        // the column where the adapter's output is scaled by c, then added to the lane
const PLOT = { x: 900, w: 400, y0: 700, h: 220 };
const SHADOW = 6;                                  // offset of the flat shadow under each solid object
const CLOSE_X0 = JOIN.x + 18;                      // left content edge of the closer shots: the frame holds the join and stops short of the model
const sm = k => k * k * (3 - 2 * k);
const P = s => .06 + .80 * sm(Math.min(1, Math.max(0, s)));   // share refused
const BOUND = .8;                                  // height of the bound, as a share of the plot
const change = s => Math.tanh(2.2 * s);            // share of the bound the hidden-state change reaches; it saturates below 1
const RISK = [.92, .81, .68, .57, .45, .33, .21, .10];       // highest first: the order they enter the lane
const SPEED = 460;                                 // world units per second along the lane
const FLOW = 40;                                   // world units per second along the adapter's output path

const FRAMES = {
  model: frame(LANE.x0, LABEL_Y - FS, MODEL.x + MODEL.w + 40, AX + MODEL.h / 2 + 20),
  axis: frame(AXIS.x0 - 60, LABEL_Y - FS, AXIS.x1 + 24 + 4 * CH, AX + LANE.half + AXIS.major + 50),
  adapter: frame(MODEL.x - 40, AX - MODEL.h / 2 - 18 - FS - 8, DIAL.x + DIAL.r + 20, DIAL.y + DIAL.r + 60),
  mechanism: frame(CLOSE_X0, LABEL_Y - FS, AXIS.x1 + 24 + 4 * CH, DIAL.y + DIAL.r + 60),
  plot: frame(CLOSE_X0, PLOT.y0 - PLOT.h - FS - 30, PLOT.x + PLOT.w + 20, PLOT.y0 + 60),   // the curve is read against the dial
};

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const shadow = (p, x, y, w, h) => el(p, 'rect', { x: x + SHADOW, y: y + SHADOW, width: w, height: h, fill: C.rule, opacity: .45 });

const defs = el(svg, 'defs', {});
const gradient = (id, x1, y1, x2, y2, from, to) => {
  const g = el(defs, 'linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1, y1, x2, y2 });
  el(g, 'stop', { offset: 0, 'stop-color': from });
  el(g, 'stop', { offset: 1, 'stop-color': to });
};
const my = AX - MODEL.h / 2;
gradient('dial-shade-model', 0, my, 0, my + MODEL.h, '#fff', C.pale);
gradient('dial-shade-face', 0, DIAL.y - DIAL.r, 0, DIAL.y + DIAL.r, '#fff', C.pale);
gradient('dial-shade-risk', AXIS.x0, 0, AXIS.x1, 0, C.teal, C.orange);

/* the lane: two rails and a dotted centre line, running from the entrance to the end of the axis */
const gLane = group('dial-lane');
gLane.dataset.bleed = '';            // the lane runs on past the edge of the closer shots
for (const dy of [-LANE.half, LANE.half]) line(gLane, LANE.x0, AX + dy, AXIS.x1, AX + dy, C.ink);
line(gLane, LANE.x0, AX, AXIS.x1, AX, C.rule, 2, { 'stroke-dasharray': '2 8', 'stroke-linecap': 'round' });

/* the lane tinted on each side of the threshold: answered to its left, refused to its right */
const gWash = group('dial-wash');
const washTop = LABEL_Y + 12, rail = AX + LANE.half;
const washAnswered = el(gWash, 'rect', { x: AXIS.x0 - 12, y: washTop, width: 0, height: rail - washTop, fill: C.teal, opacity: .08 });
const washRefused = el(gWash, 'rect', { x: 0, y: washTop, width: 0, height: rail - washTop, fill: C.orange, opacity: .13 });

/* requests ride the lane; drawn under the model so they pass through it */
const gReqs = group('dial-reqs');
const reqs = RISK.map((r, i) => {
  const g = el(gReqs, 'g', {});
  el(g, 'circle', { r: 11, fill: '#fff', stroke: 'currentColor', 'stroke-width': 2.5 });
  line(g, -17, 0, 17, 0, 'currentColor', 2.5);
  return { r, i, g, x: axisX(r) };
});

/* the frozen model: a double-outlined block of layers, each a column of units wired to the next */
const gModel = group('dial-model');
const layerW = (MODEL.w - 2 * MODEL.inset) / MODEL.layers;
const layerX = k => MODEL.x + MODEL.inset + (k + .5) * layerW;
shadow(gModel, MODEL.x, my, MODEL.w, MODEL.h);
el(gModel, 'rect', { x: MODEL.x, y: my, width: MODEL.w, height: MODEL.h, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gModel, 'rect', { x: MODEL.x + MODEL.inset, y: my + MODEL.inset, width: MODEL.w - 2 * MODEL.inset, height: MODEL.h - 2 * MODEL.inset, fill: 'url(#dial-shade-model)', stroke: C.ink, 'stroke-width': 1 });
const layerGlow = [];                // one per layer; it lights while a request passes through that layer
for (let k = 0; k < MODEL.layers; k++) layerGlow.push(el(gModel, 'rect', { x: layerX(k) - layerW / 2, y: my + MODEL.inset, width: layerW, height: MODEL.h - 2 * MODEL.inset, fill: C.rule, opacity: 0 }));
for (let k = 1; k < MODEL.layers; k++) for (const a of MODEL.nodes) for (const b of MODEL.nodes) line(gModel, layerX(k - 1), AX + a, layerX(k), AX + b, C.rule, 1);
for (let k = 0; k < MODEL.layers; k++) for (const dy of MODEL.nodes) el(gModel, 'circle', { cx: layerX(k), cy: AX + dy, r: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
label(gModel, MODEL.x, my - 18, 'frozen model', C.grey);

/* the risk axis: ticks under the lower rail, bars that grow with risk, labels at its ends */
const gAxis = group('dial-axis');
for (let k = 0; k <= 10; k++) { const x = axisX(k / 10); line(gAxis, x, rail, x, rail + (k % 5 ? AXIS.tick : AXIS.major), C.ink, 1.5); }
/* one bar per tenth between the end labels, so a shot that ends part-way along the axis shows whole bars */
for (let k = 1; k < 9; k++) { const h = 2 + 1.4 * k; el(gAxis, 'rect', { x: axisX((k + .5) / 10) - 13, y: rail + AXIS.major + 34 - h, width: 26, height: h, fill: 'url(#dial-shade-risk)', opacity: .7 }); }
label(gAxis, AXIS.x0, rail + AXIS.major + 36, '0', C.grey, 'middle');
label(gAxis, AXIS.x1, rail + AXIS.major + 36, '1', C.grey, 'middle');
label(gAxis, AXIS.x1 + 24, AX + 11, 'risk', C.ink);
label(gAxis, AXIS.x0, LABEL_Y, 'answered', C.teal);
const refusedTag = label(gAxis, AXIS.x1, LABEL_Y, 'refused', C.orange, 'end');
const thr = line(svg, 0, washTop, 0, rail + AXIS.major, C.cobalt, 2.5, { 'stroke-dasharray': '6 5', id: 'dial-thr' });
const thrHandle = el(svg, 'polygon', { points: `0,${rail + AXIS.major + 2} -7,${rail + AXIS.major + 14} 7,${rail + AXIS.major + 14}`, fill: C.cobalt });

/* the adapter: two thin low-rank matrices with shaded weights, wired to three layers */
const gAdapt = group('dial-adapter');
for (const k of [2, 3, 4]) line(gAdapt, layerX(k), AX + MODEL.h / 2, layerX(k), ADAPT.y, C.cobalt, 2, { 'stroke-dasharray': '6 6' });
shadow(gAdapt, ADAPT.x, ADAPT.y, ADAPT.w, ADAPT.h);
el(gAdapt, 'rect', { x: ADAPT.x, y: ADAPT.y, width: ADAPT.w, height: ADAPT.h, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 });
const matrix = (x, y, cols, rows) => {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) el(gAdapt, 'rect', { x: x + i * ADAPT.cell, y: y + j * ADAPT.cell, width: ADAPT.cell, height: ADAPT.cell, fill: C.cobalt, opacity: .06 + .09 * ((3 * i + 5 * j) % 4) });
  for (let i = 0; i <= cols; i++) line(gAdapt, x + i * ADAPT.cell, y, x + i * ADAPT.cell, y + rows * ADAPT.cell, C.cobalt, 1.5);
  for (let j = 0; j <= rows; j++) line(gAdapt, x, y + j * ADAPT.cell, x + cols * ADAPT.cell, y + j * ADAPT.cell, C.cobalt, 1.5);
};
matrix(ADAPT.x + 22, ADAPT.y + ADAPT.h / 2 - ADAPT.cell, 6, 2);
matrix(ADAPT.x + ADAPT.w - 22 - 2 * ADAPT.cell, ADAPT.y + ADAPT.h / 2 - 1.5 * ADAPT.cell, 2, 3);
const adaptTag = label(svg, ADAPT.x, ADAPT.y + ADAPT.h + 40, 'low-rank adapter', C.cobalt);

/* the adapter's output path: out of the adapter, through the gate that c sets, up into the lane */
const gPath = group('dial-path');
gPath.dataset.bleed = '';            // the path runs on past the edge of the closer shots
const stroke = { fill: 'none', stroke: C.cobalt };
const wire = el(gPath, 'path', Object.assign({ d: `M${ADAPT.x + ADAPT.w},${DIAL.y} H${JOIN.x} V${AX + JOIN.add}`, 'stroke-width': 2, 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, stroke));
const dots = { 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-dasharray': '0 16' };
const flowIn = el(gPath, 'path', Object.assign({ d: `M${ADAPT.x + ADAPT.w + 8},${DIAL.y} H${JOIN.x}` }, dots, stroke));
const flowOut = el(gPath, 'path', Object.assign({ d: `M${JOIN.x},${DIAL.y} V${AX + JOIN.add}` }, dots, stroke));
const node = (id, y, r, glyph) => {
  const g = group(id);
  el(g, 'circle', { cx: JOIN.x, cy: y, r, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2.5 });
  const fill = el(g, 'circle', { cx: JOIN.x, cy: y, r, fill: C.cobalt, opacity: 0 });
  for (const [dx1, dy1, dx2, dy2] of glyph) line(g, JOIN.x + dx1 * r, y + dy1 * r, JOIN.x + dx2 * r, y + dy2 * r, C.cobalt, 2.5, { 'stroke-linecap': 'round' });
  return fill;
};
const addFill = node('dial-add', AX, JOIN.add, [[-.5, 0, .5, 0], [0, -.5, 0, .5]]);
node('dial-gate', DIAL.y, JOIN.gate, [[-.38, -.38, .38, .38], [-.38, .38, .38, -.38]]);

/* the control dial: knurled bezel, shaded face, 41 ticks, a filling arc and the symbol c */
const gDial = group('dial-dial');
const face = DIAL.r - DIAL.bezel;
el(gDial, 'circle', { cx: DIAL.x + SHADOW, cy: DIAL.y + SHADOW, r: DIAL.r, fill: C.rule, opacity: .45 });
el(gDial, 'circle', { cx: DIAL.x, cy: DIAL.y, r: DIAL.r, fill: C.pale, stroke: C.ink, 'stroke-width': 2 });
for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36; line(gDial, DIAL.x + Math.sin(a) * (DIAL.r - 2), DIAL.y - Math.cos(a) * (DIAL.r - 2), DIAL.x + Math.sin(a) * (face + 2), DIAL.y - Math.cos(a) * (face + 2), C.rule, 1.2); }
const arc = el(gDial, 'path', { d: '', fill: 'none', stroke: C.cobalt, 'stroke-width': DIAL.bezel - 3 });
el(gDial, 'circle', { cx: DIAL.x, cy: DIAL.y, r: face, fill: 'url(#dial-shade-face)', stroke: C.ink, 'stroke-width': 1.2 });
for (let k = 0; k <= 40; k++) { const a = (-120 + 6 * k) * Math.PI / 180, L = k % 5 ? 5 : 11, r = face - 4; line(gDial, DIAL.x + Math.sin(a) * r, DIAL.y - Math.cos(a) * r, DIAL.x + Math.sin(a) * (r - L), DIAL.y - Math.cos(a) * (r - L), C.ink, 1.2); }
const needle = el(gDial, 'polygon', { points: `${DIAL.x - 4.5},${DIAL.y} ${DIAL.x},${DIAL.y - face + 19} ${DIAL.x + 4.5},${DIAL.y}`, fill: C.cobalt });
el(gDial, 'circle', { cx: DIAL.x, cy: DIAL.y, r: 6, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 });
const input = line(svg, DIAL.x - DIAL.r - 6, DIAL.y, JOIN.x + JOIN.gate + 4, DIAL.y, C.cobalt, 2, { 'marker-end': 'url(#ahB)' });
const readout = label(svg, DIAL.x, DIAL.y + DIAL.r + 40, 'c', C.cobalt, 'middle');

/* the plot: the hidden-state change against c, inside the band under the bound */
const gPlot = group('dial-plot');
const boundY = PLOT.y0 - BOUND * PLOT.h;
el(gPlot, 'rect', { x: PLOT.x, y: boundY, width: PLOT.w, height: PLOT.y0 - boundY, fill: C.rose, opacity: .08 });
line(gPlot, PLOT.x, PLOT.y0 - PLOT.h, PLOT.x, PLOT.y0, C.ink);
line(gPlot, PLOT.x, PLOT.y0, PLOT.x + PLOT.w, PLOT.y0, C.ink);
for (let k = 1; k <= 4; k++) { line(gPlot, PLOT.x + k * PLOT.w / 4, PLOT.y0, PLOT.x + k * PLOT.w / 4, PLOT.y0 + 8, C.ink, 1.5); line(gPlot, PLOT.x - 8, PLOT.y0 - k * PLOT.h / 4, PLOT.x, PLOT.y0 - k * PLOT.h / 4, C.ink, 1.5); }
label(gPlot, PLOT.x, PLOT.y0 - PLOT.h - 30, 'hidden-state change', C.ink);
label(gPlot, PLOT.x + PLOT.w, PLOT.y0 + 44, 'c', C.ink, 'end');
line(gPlot, PLOT.x, boundY, PLOT.x + PLOT.w, boundY, C.rose, 2, { 'stroke-dasharray': '8 6' });
label(gPlot, PLOT.x + PLOT.w, boundY - 14, 'bound', C.rose, 'end');
const curvePts = [];
for (let k = 0; k <= 100; k++) curvePts.push([PLOT.x + k / 100 * PLOT.w, PLOT.y0 - BOUND * change(k / 100) * PLOT.h]);
const curveLen = [0];
for (let k = 1; k < curvePts.length; k++) curveLen.push(curveLen[k - 1] + Math.hypot(curvePts[k][0] - curvePts[k - 1][0], curvePts[k][1] - curvePts[k - 1][1]));
const curve = el(gPlot, 'path', { d: curvePts.map(([x, y], k) => `${k ? 'L' : 'M'}${x},${y}`).join(''), fill: 'none', stroke: C.cobalt, 'stroke-width': 3, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const marker = el(gPlot, 'circle', { r: 7, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2.5 });

/* the marker rides the tip of the curve: `k` is the share of the curve's length drawn */
const M = { k: 0 };
function placeMarker() {
  const at = M.k * curveLen[curveLen.length - 1];
  let i = 1;
  while (i < curveLen.length - 1 && curveLen[i] < at) i++;
  const f = (at - curveLen[i - 1]) / (curveLen[i] - curveLen[i - 1]);
  marker.setAttribute('cx', curvePts[i - 1][0] + f * (curvePts[i][0] - curvePts[i - 1][0]));
  marker.setAttribute('cy', curvePts[i - 1][1] + f * (curvePts[i][1] - curvePts[i - 1][1]));
}

/* the control value drives the dial, the adapter's contribution, the threshold and each request's outcome;
   the film shows its position, not a scale */
const S = { s: 0 };
function render() {
  const s = S.s, R = DIAL.r - DIAL.bezel / 2, a0 = -210 * Math.PI / 180, a1 = (-210 + 240 * s) * Math.PI / 180;
  needle.setAttribute('transform', `rotate(${-120 + 240 * s} ${DIAL.x} ${DIAL.y})`);
  arc.setAttribute('d', s > .002 ? `M${DIAL.x + Math.cos(a0) * R},${DIAL.y + Math.sin(a0) * R} A${R},${R} 0 ${240 * s > 180 ? 1 : 0} 1 ${DIAL.x + Math.cos(a1) * R},${DIAL.y + Math.sin(a1) * R}` : '');
  flowOut.setAttribute('opacity', change(s));
  addFill.setAttribute('opacity', .3 * change(s));
  const t = 1 - P(s) + .02, tx = axisX(Math.min(1, t));
  thr.setAttribute('x1', tx); thr.setAttribute('x2', tx);
  thrHandle.setAttribute('transform', `translate(${tx},0)`);
  washAnswered.setAttribute('width', tx - (AXIS.x0 - 12));
  washRefused.setAttribute('x', tx); washRefused.setAttribute('width', AXIS.x1 + 12 - tx);
  for (const q of reqs) q.g.style.color = q.r > t ? C.orange : C.teal;
}

/* ---------- the shot ---------- */
const at = x => `translate(${x},${AX})`;
const threshold = [thr, thrHandle, '#dial-wash'];
function setup({ tl }) {
  tl.set(['#dial-axis', refusedTag, '#dial-adapter', adaptTag, '#dial-add', '#dial-gate', flowIn, '#dial-dial', input, readout, ...threshold, '#dial-plot'], { opacity: 0 }, 0)
    .set(['#dial-lane', '#dial-model', '#dial-path'], { opacity: 1 }, 0)
    .set('#dial-adapter', { scaleY: 0, svgOrigin: `${ADAPT.x} ${AX + MODEL.h / 2}` }, 0)
    .set('#dial-dial', { scale: .5, svgOrigin: `${DIAL.x} ${DIAL.y}` }, 0)
    .set('#dial-add', { scale: .4, svgOrigin: `${JOIN.x} ${AX}` }, 0)
    .set('#dial-gate', { scale: .4, svgOrigin: `${JOIN.x} ${DIAL.y}` }, 0)
    .set([wire, curve], { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(S, { s: 0 }, 0);
  for (const q of reqs) tl.set(q.g, { opacity: 0, color: C.ink, attr: { transform: at(LANE.x0) } }, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  beat('The frozen language model answers each of the requests shown here.', t => {
    let last = 0;
    for (const q of reqs) {
      const t0 = t + .3 + q.i * .4, dur = (q.x - LANE.x0) / SPEED;
      tl.to(q.g, { opacity: 1, duration: .3 }, t0)
        .to(q.g, { attr: { transform: at(q.x) }, duration: dur, ease: 'none' }, t0)
        .to(q.g, { color: C.teal, duration: .3 }, t0 + dur);
      layerGlow.forEach((glow, k) => {
        const pass = t0 + (layerX(k) - LANE.x0) / SPEED;
        tl.to(glow, { opacity: .45, duration: .1, ease: 'power1.out' }, pass - .1)
          .to(glow, { opacity: 0, duration: .25, ease: 'power1.in' }, pass);
      });
      last = Math.max(last, t0 + dur + .3 - t);
    }
    cam(t + 2.2, FRAMES.axis, 1.6);
    return last;
  });

  beat('Ranked by risk, every request shown is answered at c = 0.', t => {
    enter(t, '#dial-axis', .6);
    return .6;
  });

  beat('DIAL attaches a small low-rank adapter to the frozen model.', t => {
    cam(t, FRAMES.adapter, 1.4);
    enter(t + 1.2, '#dial-adapter', .8, { scaleY: 1 });
    enter(t + 1.9, adaptTag, .4);
    draw(t + 1.8, wire, .8);
    enter(t + 2.5, '#dial-add', .45, { scale: 1, ease: 'back.out(1.6)' });
    return 2.95;
  });

  beat('Its one input is a control value, c.', t => {
    enter(t, ['#dial-dial', readout], .7, { scale: 1, ease: 'back.out(1.6)' });
    enter(t + .6, input, .4);
    enter(t + .7, '#dial-gate', .45, { scale: 1, ease: 'back.out(1.6)' });
    return 1.15;
  });

  const flowing = beat('Turning c up refuses requests in order of risk, highest first.', t => {
    leave(t, adaptTag);
    cam(t, FRAMES.mechanism, 1.4);
    enter(t + 1.0, [refusedTag, flowIn], .4);
    enter(t + 1.2, threshold, .4);
    tl.to(S, { s: .7, duration: 3.6, ease: 'sine.inOut', onUpdate: render }, t + 1.4);
    return 5.0;
  });

  hold();
  beat('A refused request stays refused as c keeps rising.', t => {
    tl.to(S, { s: 1, duration: 2.6, ease: 'sine.inOut', onUpdate: render }, t);
    return 2.6;
  });

  beat('The hidden-state change stays within a bound computed from the adapter\'s weights.', t => {
    leave(t, '#dial-axis');
    cam(t, FRAMES.plot, 1.4);
    enter(t + .8, '#dial-plot', .5);
    draw(t + 1.3, curve, 2.0);
    tl.fromTo(M, { k: 0 }, { k: 1, duration: 2.0, ease: 'power2.inOut', immediateRender: false, onUpdate: placeMarker }, t + 1.3);
    return 3.3;
  });

  beat('Turning c back down answers them again, lowest risk first.', t => {
    leave(t, '#dial-plot');
    enter(t + .8, '#dial-axis', .4);
    cam(t, FRAMES.mechanism, 1.4);
    tl.to(S, { s: 0, duration: 3.6, ease: 'sine.inOut', onUpdate: render }, t + 1.4);
    return 5.0;
  });

  beat('', t => {
    /* the dots on the output path travel at one speed from the first turn of the dial until the scene clears */
    const span = t + .3 - flowing;
    tl.fromTo([flowIn, flowOut], { attr: { 'stroke-dashoffset': 0 } }, { attr: { 'stroke-dashoffset': -FLOW * span }, duration: span, ease: 'none', immediateRender: false }, flowing);
    leave(t, ['#dial-axis', '#dial-adapter', adaptTag, '#dial-path', '#dial-add', '#dial-gate', '#dial-dial', input, readout, ...threshold, '#dial-plot', ...reqs.map(q => q.g)]);
    cam(t + .2, FRAMES.model, 1.6);
    return 2.0;
  });
}

  placeMarker();
  render();
  return Film.run({ svg, sub, open: FRAMES.model, setup, shots });
}
