import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Four parts, each far enough from the others that its shot holds nothing else: the camera image beside the
   signal of every tic type; under them the enlarged eye and its eye aspect ratio; to the right the session log
   with the likelihood scale; under that the dashboard. The camera visits one part at a time. */
const CAP = FS * 0.72, DESCENT = FS * 0.25;                  // cap height and descender depth of a label
const OFF = 16;                                              // between a box and the label above or below it
const TYPES = ['blink', 'grimace', 'head', 'shoulder'];
const rowsOf = b => TYPES.map((_, k) => b.y + b.h * (k + .5) / TYPES.length);

const VIEW = { x: 0, y: 60, w: 320, h: 380, inset: 6, tick: 20 };
VIEW.right = VIEW.x + VIEW.w; VIEW.bottom = VIEW.y + VIEW.h; VIEW.cx = VIEW.x + VIEW.w / 2; VIEW.floor = VIEW.bottom - VIEW.inset;
const CY = VIEW.y + VIEW.h / 2;

/* the face: the 68 landmarks of the standard layout in head units, nose bridge at the origin: jaw, two brows,
   nose bridge, nose base, two eyes of six points each, outer and inner lips */
const LANDMARKS = 68;
const EYE_Y = -24, LIP = 31;
const ring = (n, cy, rx, ry) => Array.from({ length: n }, (_, k) => { const a = Math.PI + 2 * Math.PI * k / n; return [rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const eyeAt = cx => [[cx - 15, EYE_Y], [cx - 6, EYE_Y - 6], [cx + 6, EYE_Y - 6], [cx + 15, EYE_Y], [cx + 6, EYE_Y + 6], [cx - 6, EYE_Y + 6]];
const browFrom = x => Array.from({ length: 5 }, (_, k) => [x + 9.5 * k, -46 - 8 * Math.sin(Math.PI * k / 4)]);
const FACE = [
  ...Array.from({ length: 17 }, (_, k) => { const a = Math.PI * k / 16; return [-66 * Math.cos(a), -18 + 96 * Math.sin(a) ** .8]; }),
  ...browFrom(-56), ...browFrom(18),
  [0, -24], [0, -12], [0, 0], [0, 12],
  [-14, 22], [-7, 25], [0, 27], [7, 25], [14, 22],
  ...eyeAt(-34), ...eyeAt(34),
  ...ring(12, 54, LIP, 11), ...ring(8, 54, 19, 4),
];
if (FACE.length !== LANDMARKS) throw new Error(`GTS Check face needs ${LANDMARKS} landmarks, has ${FACE.length}`);
const PART = { brows: [17, 27], eyes: [36, 48], lips: [48, 68] };
/* the lines the tracker draws: open along the jaw, the brows and the nose, closed around the eyes and the lips */
const CONTOURS = [[0, 17], [17, 22], [22, 27], [27, 31], [31, 36], [36, 42, true], [42, 48, true], [48, 60, true], [60, 68, true]];
/* the head turns about the base of the neck in a jerk; a grimace narrows the eyes without closing them */
const HEAD = { x: VIEW.cx, y: 212, cy: -6, rx: 76, ry: 98, pivot: 96, turn: 9, shift: 8, box: 12, tick: 16, squeeze: .35 };
const BODY = { left: [60, 356], right: [260, 356], neck: [138, 182, 300, 332], rise: 20 };

/* the signal of each tic type: a ruled row, the movement's size over time, and the threshold a detection crosses */
const SIG = { x: 400, y: 60, w: 540, h: 380, inset: 6, label: 24, x0: 610, x1: 916, samples: 120, rest: 16, swing: 38, level: .6, noise: .025, dot: 6 };
SIG.rows = rowsOf(SIG);

/* the detail of one eye: its six landmarks, the two lid distances and the corner distance of the eye aspect ratio */
const DETAIL = { x: 40, y: 800, w: 400, h: 260, inset: 6, tick: 20, half: 150, open: 54, shut: .88, lid: .4 };
DETAIL.cx = DETAIL.x + DETAIL.w / 2; DETAIL.cy = DETAIL.y + DETAIL.h / 2;
const PLOT = { x: 500, y: 800, w: 400, h: 260, inset: 6, tick: 20, x0: 540, x1: 880, zero: 1040, unit: 500, level: .2, samples: 120 };

const LOG = { x: 1200, y: 60, w: 940, h: 380, inset: 6, label: 24, x0: 1410, x1: 1830, tick: 28, split: 1860, bar: 1884, thick: 30, unit: 14.5, ramp: .03 };
LOG.rows = rowsOf(LOG);
/* when each detection of the session falls, as a share of the session's length */
const SESSION = {
  blink: [.05, .09, .13, .22, .26, .37, .41, .45, .56, .6, .71, .75, .79, .9, .94],
  grimace: [.11, .3, .34, .52, .68, .86],
  head: [.08, .18, .42, .47, .63, .82, .88],
  shoulder: [.2, .5, .77, .95],
};
const TOTAL = TYPES.reduce((n, type) => n + SESSION[type].length, 0);
/* the likelihood scale: its upper part is hatched, and `full` detections in one session reach its end */
const GAUGE = { x: 1420, y: 484, w: 720, h: 30, high: .6, full: 44 };

/* the dashboard: one row per tic type, one column per session; the last column is the session just logged */
const DASH = { x: 1240, y: 800, w: 860, h: 300, inset: 6, label: 24, col: 1500, pitch: 100, bar: 44, rise: 3.2, foot: 24 };
DASH.rows = rowsOf(DASH); DASH.bottom = DASH.y + DASH.h;
const EARLIER = { blink: [9, 11, 14, 12, 13], grimace: [3, 4, 4, 7, 5], head: [10, 9, 8, 6, 8], shoulder: [2, 2, 3, 3, 5] };
const HISTORY = TYPES.map(type => [...EARLIER[type], SESSION[type].length]);
const SESSIONS = HISTORY[0].length;

const TOP = VIEW.y - OFF - FS, COUNT_Y = VIEW.bottom + OFF + CAP;
const FRAMES = {
  main: frame(VIEW.x, TOP, SIG.x + SIG.w, COUNT_Y + DESCENT, 22),
  eye: frame(DETAIL.x, DETAIL.y - OFF - FS, PLOT.x + PLOT.w, PLOT.y + PLOT.h, 40),
  log: frame(LOG.x, TOP, LOG.x + LOG.w, GAUGE.y + GAUGE.h + DESCENT, 22),
  dash: frame(DASH.x, DASH.y - OFF - FS, DASH.x + DASH.w, DASH.bottom + OFF + CAP + DESCENT, 40),
};
const edges = f => { const [x, y, w, h] = f.split(' ').map(Number); return { x0: x, y0: y, x1: x + w, y1: y + h }; };
if (edges(FRAMES.main).y1 >= DETAIL.y - OFF - FS || edges(FRAMES.main).x1 >= LOG.x) throw new Error('GTS Check main shot reaches the eye detail or the session log');
if (edges(FRAMES.eye).y0 <= COUNT_Y + DESCENT || edges(FRAMES.eye).x1 >= DASH.x) throw new Error('GTS Check eye shot reaches the row above it or the dashboard');
if (edges(FRAMES.log).x0 <= SIG.x + SIG.w || edges(FRAMES.log).y1 >= DASH.y - OFF - FS) throw new Error('GTS Check log shot reaches the signals or the dashboard');
if (edges(FRAMES.dash).y0 <= GAUGE.y + GAUGE.h + DESCENT || edges(FRAMES.dash).x0 <= PLOT.x + PLOT.w) throw new Error('GTS Check dashboard shot reaches the likelihood scale or the eye detail');

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const stroked = (p, d, stroke, w = 2, extra = {}) => el(p, 'path', Object.assign({ d, fill: 'none', stroke, 'stroke-width': w }, extra));
const box = (p, b, fill = '#fff') => {
  el(p, 'rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(p, 'rect', { x: b.x + b.inset, y: b.y + b.inset, width: b.w - 2 * b.inset, height: b.h - 2 * b.inset, fill, stroke: C.rule, 'stroke-width': 1.5 });
};
/* a tick scale along a straight edge: a minor tick every `pitch`, a major one every fifth */
const scale = (p, x, y, len, pitch, dx, dy, color = C.grey) => {
  let d = '';
  for (let k = 0; k * pitch <= len; k++) { const L = k % 5 ? 5 : 10; d += `M${x + (dy ? k * pitch : 0)},${y + (dx ? k * pitch : 0)} l${dx * L},${dy * L} `; }
  return stroked(p, d, color, 1.2);
};
const rules = (p, b, rows) => rows.slice(1).forEach(y => line(p, b.x + b.inset, y - b.h / TYPES.length / 2, b.x + b.w - b.inset, y - b.h / TYPES.length / 2, C.rule, 1));
const names = (p, b, rows) => TYPES.forEach((type, k) => label(p, b.x + b.label, rows[k] + CAP / 2, type, C.ink));
const dot = (p, r, color) => el(p, 'circle', { r, fill: '#fff', stroke: color, 'stroke-width': 2.5 });

const defs = el(svg, 'defs', {});
line(el(defs, 'pattern', { id: 'gts-hatch', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }), 0, 0, 0, 9, C.rose, 1.4, { opacity: .6 });

/* the camera image: a pixel scale along its top and left edges; the child's head and shoulders in outline */
const gView = group('gts-view');
box(gView, VIEW, C.pale);
scale(gView, VIEW.x + VIEW.inset, VIEW.y + VIEW.inset, VIEW.w - 2 * VIEW.inset, VIEW.tick, 0, 1);
scale(gView, VIEW.x + VIEW.inset, VIEW.y + VIEW.inset, VIEW.h - 2 * VIEW.inset, VIEW.tick, 1, 0);
const body = el(gView, 'path', { d: '', fill: '#fff', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' });
const head = el(gView, 'ellipse', { cx: 0, cy: HEAD.cy, rx: HEAD.rx, ry: HEAD.ry, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
const camTag = label(svg, VIEW.x, VIEW.y - OFF, 'camera', C.ink);
const countTag = label(svg, VIEW.cx, COUNT_Y, `${LANDMARKS} landmarks`, C.cobalt, 'middle');
stroked(gView, `M${VIEW.right + 8},${CY} H${SIG.x - 8}`, C.cobalt, 2, { 'marker-end': 'url(#ahB)' });

/* the tracker's drawing over the image: the line through the shoulders and the neck, the contours of the face,
   the landmarks, and the box around the face */
const gTrack = group('gts-track');
const girdle = stroked(gTrack, '', C.cobalt, 1.5);
const contours = stroked(gTrack, '', C.cobalt, 1.5, { 'stroke-linejoin': 'round' });
const bounds = stroked(gTrack, '', C.cobalt, 2.5);
const joints = [0, 1, 2].map(() => el(gTrack, 'circle', { r: 4, fill: C.cobalt }));
const dots = FACE.map(() => el(gTrack, 'circle', { r: 2.6, fill: C.cobalt }));

/* the signals: one row per tic type with its threshold dashed, and a time scale below */
const gSig = group('gts-signals');
box(gSig, SIG);
rules(gSig, SIG, SIG.rows);
names(gSig, SIG, SIG.rows);
scale(gSig, SIG.x0, SIG.y + SIG.h - SIG.inset, SIG.x1 - SIG.x0, 18, 0, -1);
/* a blink lowers the eye aspect ratio, so its row falls to a threshold below; the other rows rise to one above */
const levelY = (k, v) => (k === 0 ? SIG.rows[k] - SIG.rest + SIG.swing * v : SIG.rows[k] + SIG.rest - SIG.swing * v);
const gLive = el(gSig, 'g', {});
const rows = TYPES.map((type, k) => {
  stroked(gSig, `M${SIG.x0},${levelY(k, SIG.level)} H${SIG.x1}`, C.grey, 1.2, { 'stroke-dasharray': '5 4' });
  return { type, points: [], marks: [], trace: stroked(gLive, '', C.cobalt, 2.5, { 'stroke-linejoin': 'round' }) };
});
const cursor = stroked(gLive, '', C.ink, 1.5, { 'stroke-dasharray': '3 3' });

/* the eye detail: both lids, the corner distance dashed, the two lid distances in cobalt, the six landmarks */
const gEye = group('gts-eye');
box(gEye, DETAIL);
scale(gEye, DETAIL.x + DETAIL.inset, DETAIL.y + DETAIL.inset, DETAIL.w - 2 * DETAIL.inset, DETAIL.tick, 0, 1);
scale(gEye, DETAIL.x + DETAIL.inset, DETAIL.y + DETAIL.inset, DETAIL.h - 2 * DETAIL.inset, DETAIL.tick, 1, 0);
label(gEye, DETAIL.x, DETAIL.y - OFF, 'eye', C.ink);
const lids = el(gEye, 'path', { d: '', fill: '#fff', stroke: C.ink, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
stroked(gEye, `M${DETAIL.cx - DETAIL.half},${DETAIL.cy} H${DETAIL.cx + DETAIL.half}`, C.grey, 1.5, { 'stroke-dasharray': '6 5' });
const spans = stroked(gEye, '', C.cobalt, 3, { 'stroke-linecap': 'round' });
const corners = Array.from({ length: 6 }, () => el(gEye, 'circle', { r: 5, fill: C.cobalt }));
stroked(gEye, `M${DETAIL.x + DETAIL.w + 10},${DETAIL.cy} H${PLOT.x - 10}`, C.cobalt, 2, { 'marker-end': 'url(#ahB)' });

/* the eye aspect ratio over time: a scale on two edges, the threshold dashed, the value read off at the right */
const gPlot = group('gts-ratio');
box(gPlot, PLOT);
scale(gPlot, PLOT.x + PLOT.inset, PLOT.y + PLOT.inset, PLOT.h - 2 * PLOT.inset, PLOT.tick, 1, 0);
scale(gPlot, PLOT.x + PLOT.inset, PLOT.y + PLOT.h - PLOT.inset, PLOT.w - 2 * PLOT.inset, PLOT.tick, 0, -1);
label(gPlot, PLOT.x, PLOT.y - OFF, 'eye aspect ratio', C.ink);
const readout = label(gPlot, PLOT.x + PLOT.w, PLOT.y - OFF, '', C.cobalt, 'end');
const ratioY = v => PLOT.zero - PLOT.unit * v;
stroked(gPlot, `M${PLOT.x0},${ratioY(PLOT.level)} H${PLOT.x1}`, C.grey, 1.2, { 'stroke-dasharray': '5 4' });
label(gPlot, PLOT.x0 + 8, ratioY(PLOT.level) + OFF + CAP, 'threshold', C.grey);
const ratio = { points: [], marks: [], trace: stroked(gPlot, '', C.cobalt, 2.5, { 'stroke-linejoin': 'round' }) };

/* the session log: each detection a tick at its time in the row of its type, and the count of each row as a bar
   on a scale of one tick per detection */
const gLog = group('gts-log');
box(gLog, LOG);
rules(gLog, LOG, LOG.rows);
names(gLog, LOG, LOG.rows);
label(gLog, LOG.x, LOG.y - OFF, 'session log', C.ink);
scale(gLog, LOG.x0, LOG.y + LOG.h - LOG.inset, LOG.x1 - LOG.x0, 20, 0, -1);
scale(gLog, LOG.bar, LOG.y + LOG.h - LOG.inset, LOG.x + LOG.w - LOG.label - LOG.bar, LOG.unit, 0, -1);
stroked(gLog, `M${LOG.split},${LOG.y + LOG.inset} V${LOG.y + LOG.h - LOG.inset}`, C.rule, 1.5);
const logged = TYPES.map((type, k) => {
  const y = LOG.rows[k];
  stroked(gLog, `M${LOG.x0},${y} H${LOG.x1}`, C.rule, 1);
  return {
    times: SESSION[type],
    ticks: stroked(gLog, '', C.orange, 3, { 'stroke-linecap': 'round' }),
    bar: el(gLog, 'rect', { x: LOG.bar, y: y - LOG.thick / 2, width: 0, height: LOG.thick, fill: C.cobalt, 'fill-opacity': .12, stroke: C.cobalt, 'stroke-width': 2 }),
  };
});
const sweep = stroked(gLog, '', C.ink, 1.5, { 'stroke-dasharray': '3 3' });

/* the likelihood scale: ruled along its lower edge, hatched where the likelihood is high, with a pointer above */
const gGauge = group('gts-likelihood');
label(gGauge, LOG.x, GAUGE.y + GAUGE.h / 2 + CAP / 2, 'likelihood', C.ink);
el(gGauge, 'rect', { x: GAUGE.x, y: GAUGE.y, width: GAUGE.w, height: GAUGE.h, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gGauge, 'rect', { x: GAUGE.x + GAUGE.high * GAUGE.w, y: GAUGE.y, width: (1 - GAUGE.high) * GAUGE.w, height: GAUGE.h, fill: 'url(#gts-hatch)', stroke: C.rose, 'stroke-width': 2 });
scale(gGauge, GAUGE.x, GAUGE.y + GAUGE.h, GAUGE.w, 18, 0, -1, C.ink);
const pointer = el(gGauge, 'g', {});
el(pointer, 'path', { d: `M0,${GAUGE.y - 4} l-11,-19 h22 z`, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2, 'stroke-linejoin': 'round' });
stroked(pointer, `M0,${GAUGE.y} V${GAUGE.y + GAUGE.h}`, C.cobalt, 3);

/* the dashboard: a bar for each tic type in each session on one count scale, sessions in order along the axis */
const gDash = group('gts-dash');
box(gDash, DASH);
rules(gDash, DASH, DASH.rows);
names(gDash, DASH, DASH.rows);
label(gDash, DASH.x, DASH.y - OFF, 'dashboard', C.ink);
const columns = Array.from({ length: SESSIONS }, (_, s) => DASH.col + DASH.pitch * s);
const TICK = 8;
stroked(gDash, columns.map(x => `M${x},${DASH.bottom} v${TICK}`).join(' '), C.ink, 1.5);
const AXIS_Y = DASH.bottom + TICK + OFF + CAP, AXIS_X = (columns[0] + columns[SESSIONS - 1]) / 2;
label(gDash, AXIS_X, AXIS_Y, 'sessions', C.ink, 'middle');
stroked(gDash, `M${AXIS_X + 100},${AXIS_Y - CAP / 2} H${columns[SESSIONS - 1] + DASH.bar / 2}`, C.ink, 1.5, { 'marker-end': 'url(#ah)' });
const bars = HISTORY.map((counts, k) => {
  line(gDash, columns[0] - DASH.bar, DASH.rows[k] + DASH.foot, columns[SESSIONS - 1] + DASH.bar, DASH.rows[k] + DASH.foot, C.rule, 1);
  return counts.map((n, s) => ({ n, foot: DASH.rows[k] + DASH.foot, rect: el(gDash, 'rect', { x: columns[s] - DASH.bar / 2, y: 0, width: DASH.bar, height: 0, fill: C.cobalt, 'fill-opacity': .12, stroke: C.cobalt, 'stroke-width': 2 }) }));
});
const latest = el(gDash, 'rect', { x: columns[SESSIONS - 1] - DASH.bar / 2 - 12, y: DASH.y + 2 * DASH.inset, width: DASH.bar + 24, height: DASH.h - 4 * DASH.inset, fill: 'none', stroke: C.cobalt, 'stroke-width': 2.5 });

/* ---------- the system as a function of time ---------- */
/* Each track is a list of eased moves in time order, so a value is read at any time without replaying the film
   and a jump to any step draws the state that belongs there. blink, grimace, head and shoulder are the size of
   each movement; sweep is the share of the session logged, score the pointer's travel, dash the sessions shown. */
const K = { t: 0 };
const track = { blink: [], grimace: [], head: [], shoulder: [], sweep: [], score: [], dash: [] };
const move = (name, at, to, d) => { track[name].push({ at, to, d }); return at + d; };
const clamp = p => Math.min(1, Math.max(0, p));
const eased = p => (1 - Math.cos(Math.PI * clamp(p))) / 2;
const valueAt = (name, t) => track[name].reduce((v, k) => (t <= k.at ? v : v + (k.to - v) * eased((t - k.at) / k.d)), 0);
const events = [];                                            // every movement the child makes: its type and the moment of its peak
const twitch = (type, at, d) => { move(type, at, 1, d / 2); events.push({ type, at: at + d / 2 }); return move(type, at + d / 2, 0, d / 2); };
const RUN = { eye: [Infinity, Infinity], main: [Infinity, Infinity] };
const share = ([from, until], t) => clamp((t - from) / (until - from));
const closure = t => Math.max(valueAt('blink', t), HEAD.squeeze * valueAt('grimace', t));
const sizeOf = (type, t) => (type === 'blink' ? closure(t) : valueAt(type, t));
/* the eye in the detail at time t: its half-opening, and the eye aspect ratio its six landmarks give */
function eye(t) {
  const h = DETAIL.open * (1 - DETAIL.shut * closure(t)), x = DETAIL.lid * DETAIL.half, y = h * (1 - DETAIL.lid * DETAIL.lid);
  return { h, x, y, ratio: (2 * y + 2 * y) / (2 * 2 * DETAIL.half) };
}
const jitter = (t, k) => Math.sin(9.1 * t + 2 * k) + .6 * Math.sin(17.3 * t + k);
const shown = (points, f) => { const n = 1 + Math.round(f * (points.length - 1)); return n < 2 ? '' : `M${points.slice(0, n).join('L')}`; };
const grow = (marks, t) => { for (const m of marks) m.ring.setAttribute('r', SIG.dot * eased((t - m.at) / .25)); };

function render() {
  const t = K.t;
  /* the child: shoulders, head and the landmarks on them */
  const g = valueAt('grimace', t), shut = closure(t), turn = valueAt('head', t), rise = BODY.rise * valueAt('shoulder', t);
  const [lx, ly] = BODY.left, [rx, ry] = [BODY.right[0], BODY.right[1] - rise], [n0, n1, nTop, nBase] = BODY.neck;
  body.setAttribute('d', `M${lx - 26},${VIEW.floor} Q${lx - 24},${ly + 6} ${lx},${ly} L${n0},${nBase} V${nTop} H${n1} V${nBase} L${rx},${ry} Q${rx + 24},${ry + 6} ${rx + 26},${VIEW.floor}`);
  const angle = HEAD.turn * turn * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle), shift = HEAD.shift * turn;
  head.setAttribute('transform', `translate(${HEAD.x + shift},${HEAD.y}) rotate(${HEAD.turn * turn} 0 ${HEAD.pivot})`);
  const pts = FACE.map(([x, y], i) => {
    if (i >= PART.eyes[0] && i < PART.eyes[1]) y = EYE_Y + (y - EYE_Y) * (1 - .9 * shut);
    else if (i >= PART.brows[0] && i < PART.brows[1]) y += 4 * g;
    else if (i >= PART.lips[0]) { y -= x > 0 ? 7 * g * x / LIP : 0; x = x * (1 + .22 * g) + 5 * g; }
    const dy = y - HEAD.pivot;
    return [HEAD.x + shift + x * cos - dy * sin, HEAD.y + HEAD.pivot + x * sin + dy * cos];
  });
  dots.forEach((c, k) => { c.setAttribute('cx', pts[k][0]); c.setAttribute('cy', pts[k][1]); });
  contours.setAttribute('d', CONTOURS.map(([a, b, closed]) => `M${pts.slice(a, b).map(p => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join('L')}${closed ? 'Z' : ''}`).join(' '));
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), L = HEAD.tick;
  const x0 = Math.min(...xs) - HEAD.box, x1 = Math.max(...xs) + HEAD.box, y0 = Math.min(...ys) - HEAD.box, y1 = Math.max(...ys) + HEAD.box;
  bounds.setAttribute('d', `M${x0},${y0 + L} V${y0} H${x0 + L} M${x1 - L},${y0} H${x1} V${y0 + L} M${x1},${y1 - L} V${y1} H${x1 - L} M${x0 + L},${y1} H${x0} V${y1 - L}`);
  const keys = [[lx + 14, ly + 12], [(n0 + n1) / 2, nBase + 6], [rx - 14, ry + 12]];
  joints.forEach((c, k) => { c.setAttribute('cx', keys[k][0]); c.setAttribute('cy', keys[k][1]); });
  girdle.setAttribute('d', `M${keys.map(p => p.join(',')).join('L')}`);

  /* the signals, drawn as far as the present moment */
  const live = share(RUN.main, t);
  for (const row of rows) { row.trace.setAttribute('d', shown(row.points, live)); grow(row.marks, t); }
  const at = SIG.x0 + (SIG.x1 - SIG.x0) * live;
  cursor.setAttribute('d', `M${at},${SIG.y + 2 * SIG.inset} V${SIG.y + SIG.h - 2 * SIG.inset}`);
  cursor.setAttribute('opacity', live > 0 && live < 1 ? 1 : 0);

  /* the eye detail and its ratio */
  const e = eye(t), cx = DETAIL.cx, cy = DETAIL.cy, W = DETAIL.half;
  lids.setAttribute('d', `M${cx - W},${cy} Q${cx},${cy - 2 * e.h} ${cx + W},${cy} Q${cx},${cy + 2 * e.h} ${cx - W},${cy} Z`);
  spans.setAttribute('d', `M${cx - e.x},${cy - e.y} V${cy + e.y} M${cx + e.x},${cy - e.y} V${cy + e.y}`);
  [[-W, 0], [-e.x, -e.y], [e.x, -e.y], [W, 0], [e.x, e.y], [-e.x, e.y]].forEach(([x, y], k) => { corners[k].setAttribute('cx', cx + x); corners[k].setAttribute('cy', cy + y); });
  readout.textContent = e.ratio.toFixed(2);
  ratio.trace.setAttribute('d', shown(ratio.points, share(RUN.eye, t)));
  grow(ratio.marks, t);

  /* the session log: the detections up to the sweep, each row's count, and the pointer on the likelihood scale */
  const s = valueAt('sweep', t);
  logged.forEach((row, k) => {
    const y = LOG.rows[k];
    row.ticks.setAttribute('d', row.times.filter(p => p <= s).map(p => `M${LOG.x0 + (LOG.x1 - LOG.x0) * p},${y - LOG.tick / 2} v${LOG.tick}`).join(' '));
    row.bar.setAttribute('width', LOG.unit * row.times.reduce((n, p) => n + clamp((s - p) / LOG.ramp), 0));
  });
  const sx = LOG.x0 + (LOG.x1 - LOG.x0) * s;
  sweep.setAttribute('d', `M${sx},${LOG.y + 2 * LOG.inset} V${LOG.y + LOG.h - 2 * LOG.inset}`);
  sweep.setAttribute('opacity', s > 0 && s < 1 ? 1 : 0);
  pointer.setAttribute('transform', `translate(${GAUGE.x + GAUGE.w * valueAt('score', t) * TOTAL / GAUGE.full},0)`);

  /* the dashboard: the sessions arrive in order, the newest last */
  const arrived = SESSIONS * valueAt('dash', t);
  for (const row of bars) row.forEach((b, col) => {
    const h = DASH.rise * b.n * eased(arrived - col);
    b.rect.setAttribute('y', b.foot - h); b.rect.setAttribute('height', h);
  });
  latest.setAttribute('opacity', eased((arrived - SESSIONS + 1) * 2 - 1));
}

/* ---------- the shot ---------- */
function setup({ tl, redraw }) {
  redraw(render);
  tl.set([countTag, girdle, contours, bounds, ...joints, ...dots, gGauge], { opacity: 0 }, 0)
    .set([gView, gSig, gLive, gEye, gPlot, gLog, gDash, camTag], { opacity: 1 }, 0);
}

function shots({ tl, beat, cam, enter, leave, hold }) {
  const MOVE = 1.4;

  beat('GTS Check screens children for tics from an ordinary camera.', () => 0);

  beat(`It tracks ${LANDMARKS} facial landmarks and the shoulders in every frame.`, t => {
    /* the landmarks appear in the order of the layout, then the contours, the box, the shoulders and the count */
    const EACH = .02, placed = t + .2 + LANDMARKS * EACH;
    enter(t + .2, dots, .3, { stagger: EACH });
    enter(placed, [contours, bounds], .5);
    enter(placed + .3, [...joints, girdle], .4);
    enter(placed + .6, countTag, .4);
    return placed + 1.1 - t;
  });

  beat('Six landmarks around each eye give the eye aspect ratio.', t => {
    leave(t, countTag);
    cam(t, FRAMES.eye, MOVE);
    RUN.eye[0] = t + MOVE;
    return MOVE + 1.2;
  });

  beat('A blink drops the ratio below its threshold and is detected.', t => {
    let at = twitch('blink', t + .4, .36);
    at = twitch('blink', at + .25, .36);
    at = twitch('blink', at + .25, .36);
    RUN.eye[1] = at + .7;
    return RUN.eye[1] - t;
  });

  hold();
  beat('Blinks, grimaces, head jerks and shoulder jerks each have a signal.', t => {
    cam(t, FRAMES.main, MOVE);
    RUN.main[0] = t + MOVE;
    let at = twitch('grimace', RUN.main[0] + .3, .6);
    at = twitch('head', at + .15, .4);
    at = twitch('shoulder', at + .2, .45);
    at = twitch('blink', at + .2, .36);
    at = twitch('blink', at + .15, .36);
    at = twitch('head', at + .2, .4);
    RUN.main[1] = at + .5;
    return RUN.main[1] + .2 - t;
  });

  beat('Every detection is logged, and the repeats of each tic type are counted.', t => {
    cam(t, FRAMES.log, MOVE);
    return move('sweep', t + MOVE, 1, 3.2) + .2 - t;
  });

  beat('The counts give the likelihood of a tic disorder.', t => {
    enter(t + .1, gGauge, .5);
    return move('score', t + .6, 1, 1.5) + .3 - t;
  });

  beat('The clinician\'s dashboard shows each tic type\'s frequency across sessions.', t => {
    cam(t, FRAMES.dash, MOVE);
    return move('dash', t + MOVE, 1, 3) + .3 - t;
  });

  beat('', t => {
    /* the tracker's drawing and the signals clear on the way back, so the loop opens on the frame it began with */
    cam(t, FRAMES.main, MOVE);
    leave(t + .5, [gLive, girdle, contours, bounds, ...joints, ...dots]);
    return MOVE + .3;
  });

  /* what depends on the finished motion: each signal over its window, and a mark at the peak of every detection */
  const along = ([from, until], count, f) => Array.from({ length: count + 1 }, (_, k) => f(from + (until - from) * k / count, k / count));
  const within = (type, [from, until]) => events.filter(e => e.type === type && e.at >= from && e.at <= until);
  rows.forEach((row, k) => {
    const x = f => SIG.x0 + (SIG.x1 - SIG.x0) * f;
    row.points = along(RUN.main, SIG.samples, (at, f) => `${x(f).toFixed(1)},${levelY(k, sizeOf(row.type, at) + SIG.noise * jitter(at, k)).toFixed(1)}`);
    row.marks = within(row.type, RUN.main).map(e => {
      const ring = dot(gLive, 0, C.orange);
      ring.setAttribute('cx', x(share(RUN.main, e.at))); ring.setAttribute('cy', levelY(k, 1));
      return { at: e.at, ring };
    });
  });
  const x = f => PLOT.x0 + (PLOT.x1 - PLOT.x0) * f;
  ratio.points = along(RUN.eye, PLOT.samples, (at, f) => `${x(f).toFixed(1)},${ratioY(eye(at).ratio * (1 + SIG.noise * jitter(at, 0))).toFixed(1)}`);
  ratio.marks = within('blink', RUN.eye).map(e => {
    const ring = dot(gPlot, 0, C.orange);
    ring.setAttribute('cx', x(share(RUN.eye, e.at))); ring.setAttribute('cy', ratioY(eye(e.at).ratio));
    return { at: e.at, ring };
  });

  /* one clock spans the loop and everything above is drawn from it */
  const d = tl.duration();
  tl.fromTo(K, { t: 0 }, { t: d, duration: d, ease: 'none', immediateRender: false }, 0);
}

  const film = Film.run({ svg, sub, open: FRAMES.main, setup, shots });
  render();
  return film;
}
