import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Row 1: the camera image of the operator's hand, the wireless link, and the robot arm in plan inside its
   workspace. The plan of the lab bench lies to the left of the image and the dashboard lies under the link,
   each far enough away that its shot holds nothing else. The camera visits one part at a time. */
const CH = FS * 0.6;                                         // advance of one IBM Plex Mono character at FS
const CAP = FS * 0.72, DESCENT = FS * 0.25;                  // cap height and descender depth of a label
const OFF = 16;                                              // between a box and the label above or below it
const CY = 250;                                              // centre line of the image, the link, the arm's base and the bench
const VIEW = { x: 0, y: 60, w: 300, h: 380, inset: 6, tick: 20 };
VIEW.right = VIEW.x + VIEW.w; VIEW.bottom = VIEW.y + VIEW.h; VIEW.cx = VIEW.x + VIEW.w / 2;
const LANDMARKS = 21;

/* the hand: MediaPipe's 21 landmarks in hand units, wrist at the origin; open, closed, and thumb and index in a pinch */
const HAND = { s: 1.8, w: 22, rim: 2, wrist: [VIEW.cx + 12, VIEW.bottom - 48], box: 14, tick: 18 };
const OPEN = [[0, 0], [-20, -10], [-36, -26], [-46, -42], [-54, -56], [-16, -52], [-20, -76], [-22, -92], [-24, -106],
  [-2, -56], [-2, -82], [-2, -100], [-2, -114], [12, -52], [15, -76], [17, -92], [18, -104], [24, -44], [30, -62], [33, -74], [35, -84]];
const CLOSED = [[0, 0], [-20, -10], [-32, -24], [-22, -34], [-6, -34], [-16, -52], [-17, -62], [-16, -50], [-15, -40],
  [-2, -56], [-2, -66], [-2, -54], [-2, -42], [12, -52], [12, -62], [12, -50], [11, -40], [24, -44], [25, -54], [24, -45], [23, -36]];
const PINCH = { 2: [-36, -28], 3: [-42, -48], 4: [-38, -68], 6: [-23, -74], 7: [-32, -84], 8: [-39, -76] };
if (OPEN.length !== LANDMARKS || CLOSED.length !== LANDMARKS) throw new Error(`Telepath hand needs ${LANDMARKS} landmarks`);
/* which curl closes each landmark; the wrist and the thumb's base do not move */
const FINGER = OPEN.map((_, i) => (i < 2 ? null : i < 5 ? 'thumb' : i < 9 ? 'index' : i < 13 ? 'middle' : 'rest'));
const PALM = [0, 1, 2, 5, 9, 13, 17];
const FINGERS = [[2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16], [17, 18], [18, 19], [19, 20]];
const EDGES = [...FINGERS, ...PALM.map((a, k) => [a, PALM[(k + 1) % PALM.length]])];

/* the arm in plan: two links from a fixed shoulder, a gripper at the wrist. The hand's displacement, scaled by
   `gain`, moves the target; the wrist stops `grip` short of the boundary so the closed jaws stay inside it. */
const ARM = { x: 700, y: CY, l1: 110, l2: 95, reach: 170, band: 24, rest: [70, -80], gain: 2.2, lag: .12, bar: 18, joint: 9, jaw: 22, grip: 24, open: 10, shut: 3 };
const ZONE = { x0: ARM.x - ARM.reach - ARM.band, x1: ARM.x + ARM.reach + ARM.band, y0: ARM.y - ARM.reach - ARM.band, y1: ARM.y + ARM.reach + ARM.band };

/* the link: commands run out along the upper lane and telemetry back along the lower, which branches down to the dashboard */
const LINK = { x0: VIEW.right + 14, x1: ZONE.x0 - 12, half: 16, dot: 14, branch: VIEW.right + 18, speed: 42 };
const PANEL = { x: 120, y: 610, w: 600, h: 180, inset: 6, rows: [650, 700, 750], amp: 16, label: 24, x0: 300, x1: 696, samples: 90 };
const BENCH = { x: -480, y: 70, w: 400, h: 360, inset: 6, tick: 20, hub: [-94, CY], arm: { l1: 44, l2: 34, reach: 84 }, ring: 94 };
const NODES = { a: [-370, 200], b: [-200, 320], c: [-180, 130] };

const TOP = VIEW.y - OFF - FS, COUNT_Y = VIEW.bottom + OFF + CAP;
const FRAMES = {
  main: frame(VIEW.x, TOP, ZONE.x1, COUNT_Y + DESCENT, 40),
  arm: frame(ZONE.x0, TOP, ZONE.x1, ZONE.y1, 20),
  dash: frame(PANEL.x, PANEL.y - OFF - FS, PANEL.x + PANEL.w, PANEL.y + PANEL.h, 50),
  bench: frame(BENCH.x, BENCH.y - OFF - FS, VIEW.right, VIEW.bottom, 40),
};
const edges = f => { const [x, y, w, h] = f.split(' ').map(Number); return { x0: x, y0: y, x1: x + w, y1: y + h }; };
if (edges(FRAMES.arm).x0 <= VIEW.right) throw new Error('Telepath arm shot reaches the camera image');
if (edges(FRAMES.dash).y0 <= ZONE.y1) throw new Error('Telepath dashboard shot reaches the row above it');
if (edges(FRAMES.main).x0 <= BENCH.x + BENCH.w || edges(FRAMES.main).y1 >= PANEL.y - OFF - FS) throw new Error('Telepath main shot reaches the bench or the dashboard');
if (edges(FRAMES.bench).x1 >= ZONE.x0) throw new Error('Telepath bench shot reaches the workspace');

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const stroked = (p, d, stroke, w = 2, extra = {}) => el(p, 'path', Object.assign({ d, fill: 'none', stroke, 'stroke-width': w }, extra));
const box = (p, x, y, w, h, color, inset) => {
  el(p, 'rect', { x, y, width: w, height: h, fill: '#fff', stroke: color, 'stroke-width': 2 });
  el(p, 'rect', { x: x + inset, y: y + inset, width: w - 2 * inset, height: h - 2 * inset, fill: 'none', stroke: color, 'stroke-width': 1 });
};
/* a tick scale along a straight edge: a minor tick every `pitch`, a major one every fifth */
const scale = (p, x, y, len, pitch, dx, dy, color = C.ink) => {
  let d = '';
  for (let k = 0; k * pitch <= len; k++) { const L = k % 5 ? 5 : 10; d += `M${x + (dy ? k * pitch : 0)},${y + (dx ? k * pitch : 0)} l${dx * L},${dy * L} `; }
  return stroked(p, d, color, 1.2);
};
/* a row of dots that travels along a path */
const flow = (p, d, color) => stroked(p, d, color, 5, { 'stroke-linecap': 'round', 'stroke-dasharray': `0 ${LINK.dot}` });
const arc = (cx, cy, r, a0, a1) => `M${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} ${a1 > a0 ? 1 : 0} ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)}`;
/* three arcs of a radio, opening towards `dir` */
const radio = (p, x, y, dir, color) => stroked(p, [6, 11, 16].map(r => arc(x, y, r, dir - .7, dir + .7)).join(' '), color, 1.5, { 'stroke-linecap': 'round' });

const defs = el(svg, 'defs', {});
line(el(defs, 'pattern', { id: 'telepath-hatch', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }), 0, 0, 0, 9, C.rose, 1.4, { opacity: .6 });

/* the link's lanes: a ruled guide under each row of dots, a radio at each end */
const gLink = group('telepath-link');
gLink.dataset.bleed = '';            // the lanes run on past the edge of the closer shots
const UP = CY - LINK.half, DOWN = CY + LINK.half;
line(gLink, LINK.x0, UP, LINK.x1, UP, C.rule, 1);
stroked(gLink, `M${LINK.x1},${DOWN} H${LINK.x0}`, C.rule, 1);
stroked(gLink, `M${LINK.branch},${DOWN} V${PANEL.y}`, C.rule, 1);
const commands = flow(gLink, `M${LINK.x0},${UP} H${LINK.x1}`, C.cobalt);
const telemetry = flow(gLink, `M${LINK.x1},${DOWN} H${LINK.branch} V${PANEL.y}`, C.teal);
radio(gLink, LINK.x0 - 6, CY, 0, C.ink);
radio(gLink, LINK.x1 + 6, CY, Math.PI, C.ink);
const LINK_MID = (LINK.x0 + LINK.x1) / 2;
const commandTag = label(svg, LINK_MID, UP - 20, 'commands', C.cobalt, 'middle');
const telemetryTag = label(svg, LINK_MID + 14, DOWN + 20 + CAP, 'telemetry', C.teal, 'middle');

/* the workspace: a tinted disc with a degree scale inside its boundary, and a hatched band outside it */
const gZone = group('telepath-zone');
el(gZone, 'circle', { cx: ARM.x, cy: ARM.y, r: ARM.reach, fill: C.teal, 'fill-opacity': .06 });
const OUTER = ARM.reach + ARM.band;
el(gZone, 'path', { d: `M${ARM.x - OUTER},${ARM.y} a${OUTER},${OUTER} 0 1 0 ${2 * OUTER},0 a${OUTER},${OUTER} 0 1 0 ${-2 * OUTER},0 M${ARM.x - ARM.reach},${ARM.y} a${ARM.reach},${ARM.reach} 0 1 1 ${2 * ARM.reach},0 a${ARM.reach},${ARM.reach} 0 1 1 ${-2 * ARM.reach},0`, fill: 'url(#telepath-hatch)', 'fill-rule': 'evenodd' });
el(gZone, 'circle', { cx: ARM.x, cy: ARM.y, r: OUTER, fill: 'none', stroke: C.rose, 'stroke-width': 1 });
const boundary = el(gZone, 'circle', { cx: ARM.x, cy: ARM.y, r: ARM.reach, fill: 'none', stroke: C.rose, 'stroke-width': 2.5 });
stroked(gZone, Array.from({ length: 72 }, (_, k) => {
  const a = k * Math.PI / 36, r0 = ARM.reach - (k % 6 ? 7 : 14), r1 = ARM.reach - 2;
  return `M${ARM.x + r0 * Math.cos(a)},${ARM.y + r0 * Math.sin(a)} L${ARM.x + r1 * Math.cos(a)},${ARM.y + r1 * Math.sin(a)}`;
}).join(' '), C.grey, 1.2);
const zoneTag = label(svg, ARM.x, ARM.y + 104, 'workspace', C.teal, 'middle');
const armTag = label(svg, ZONE.x0, VIEW.y - OFF, 'robot arm', C.ink);

/* the taught path of the wrist, under the arm: as recorded, and as replayed */
const gPath = group('telepath-path');
const recorded = stroked(gPath, '', C.cobalt, 2.5, { 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const replayed = stroked(gPath, '', C.teal, 5, { 'stroke-linejoin': 'round', 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });

/* the arm: a mount with four bolts, the reference line each joint angle is measured from, the arc of each
   angle, the two links, the jaws and the joints */
const gArm = group('telepath-arm');
el(gArm, 'rect', { x: ARM.x - 24, y: ARM.y - 24, width: 48, height: 48, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
for (const sx of [-1, 1]) for (const sy of [-1, 1]) el(gArm, 'circle', { cx: ARM.x + 16 * sx, cy: ARM.y + 16 * sy, r: 2.5, fill: C.ink });
const refs = [0, 1].map(() => stroked(gArm, '', C.grey, 1.5, { 'stroke-dasharray': '4 4' }));
const angles = [0, 1].map(() => stroked(gArm, '', C.cobalt, 2.5, { 'stroke-linecap': 'round' }));
const links = [0, 1].map(() => [[C.ink, ARM.bar], ['#fff', ARM.bar - 4]].map(([color, w]) => line(gArm, 0, 0, 0, 0, color, w, { 'stroke-linecap': 'round' })));
const spines = [0, 1].map(() => line(gArm, 0, 0, 0, 0, C.rule, 1.5, { 'stroke-dasharray': '2 6', 'stroke-linecap': 'round' }));
const jaws = stroked(gArm, '', C.ink, 5, { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const joints = [0, 1, 2].map(() => [el(gArm, 'circle', { r: ARM.joint, fill: '#fff', stroke: C.ink, 'stroke-width': 2 }), el(gArm, 'circle', { r: 3.5, fill: C.cobalt })]);
/* the target the hand sets: it may leave the workspace, the wrist may not */
const target = el(svg, 'g', { id: 'telepath-target' });
el(target, 'circle', { r: 11, fill: 'none', stroke: C.cobalt, 'stroke-width': 2, 'stroke-dasharray': '4 3' });
stroked(target, 'M-17,0 H17 M0,-17 V17', C.cobalt, 1.2);

/* the camera image: a pixel scale along its top and left edges, and the hand coming in over its lower edge */
const gView = group('telepath-view');
el(gView, 'rect', { x: VIEW.x, y: VIEW.y, width: VIEW.w, height: VIEW.h, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gView, 'rect', { x: VIEW.x + VIEW.inset, y: VIEW.y + VIEW.inset, width: VIEW.w - 2 * VIEW.inset, height: VIEW.h - 2 * VIEW.inset, fill: C.pale, stroke: C.rule, 'stroke-width': 1.5 });
scale(gView, VIEW.x + VIEW.inset, VIEW.y + VIEW.inset, VIEW.w - 2 * VIEW.inset, VIEW.tick, 0, 1, C.grey);
scale(gView, VIEW.x + VIEW.inset, VIEW.y + VIEW.inset, VIEW.h - 2 * VIEW.inset, VIEW.tick, 1, 0, C.grey);
const camTag = label(svg, VIEW.x, VIEW.y - OFF, 'camera', C.ink);
const countTag = label(svg, VIEW.cx, COUNT_Y, `${LANDMARKS} landmarks`, C.cobalt, 'middle');
const mode = label(svg, VIEW.cx + 10, VIEW.y + 50, '', C.cobalt, 'middle');

/* the hand's outline: the forearm, the palm and every finger bone drawn wide in ink, then again narrower in
   white; over it the landmarks, the lines the tracker draws between them, and the hand's bounding box */
const gHand = group('telepath-hand');
const FOREARM = [HAND.wrist[0] + 8, VIEW.bottom - VIEW.inset];
const shape = [[C.ink, HAND.w, 0], ['#fff', HAND.w - 2 * HAND.rim, HAND.rim]].map(([color, w, over]) => ({
  over,
  arm: line(gHand, 0, 0, 0, 0, color, w),
  palm: el(gHand, 'polygon', { points: '', fill: color, stroke: color, 'stroke-width': w, 'stroke-linejoin': 'round' }),
  bones: FINGERS.map(() => line(gHand, 0, 0, 0, 0, color, w, { 'stroke-linecap': 'round' })),
}));
const gBones = el(gHand, 'g', {});
const bones = EDGES.map(() => line(gBones, 0, 0, 0, 0, C.cobalt, 1.5));
const dots = OPEN.map((_, k) => el(gHand, 'circle', { r: k % 4 === 0 && k ? 5.5 : 4, fill: C.cobalt }));
const bounds = stroked(gHand, '', C.cobalt, 2.5);

/* the dashboard: one ruled row per signal, a time scale under the rows, and a cursor at the newest sample */
const gPanel = group('telepath-dash');
box(gPanel, PANEL.x, PANEL.y, PANEL.w, PANEL.h, C.ink, PANEL.inset);
label(gPanel, PANEL.x, PANEL.y - OFF, 'dashboard', C.ink);
const SIGNALS = ['joint 1', 'joint 2', 'sensor'];
const traces = SIGNALS.map((name, k) => {
  const y = PANEL.rows[k];
  label(gPanel, PANEL.x + PANEL.label, y + CAP / 2, name, C.ink);
  line(gPanel, PANEL.x0, y, PANEL.x1, y, C.rule, 1);
  return stroked(gPanel, '', C.teal, 2.5, { 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
});
scale(gPanel, PANEL.x0, PANEL.y + PANEL.h - PANEL.inset, PANEL.x1 - PANEL.x0, 18, 0, -1, C.grey);
const cursor = stroked(gPanel, `M${PANEL.x0},${PANEL.rows[0] - 24} V${PANEL.rows[2] + 24}`, C.ink, 1.5, { 'stroke-dasharray': '3 3' });

/* the bench in plan: a scale along two edges, a radio hub, two robot arms inside their reach and one instrument.
   Every node carries a radio; the ring marks the node the operator drives. */
const gBench = group('telepath-bench');
box(gBench, BENCH.x, BENCH.y, BENCH.w, BENCH.h, C.ink, BENCH.inset);
scale(gBench, BENCH.x + BENCH.inset, BENCH.y + BENCH.inset, BENCH.w - 2 * BENCH.inset, BENCH.tick, 0, 1, C.grey);
scale(gBench, BENCH.x + BENCH.inset, BENCH.y + BENCH.inset, BENCH.h - 2 * BENCH.inset, BENCH.tick, 1, 0, C.grey);
label(gBench, BENCH.x, BENCH.y - OFF, 'lab bench', C.ink);
el(gBench, 'rect', { x: BENCH.hub[0] - 7, y: BENCH.hub[1] - 16, width: 14, height: 32, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
radio(gBench, BENCH.hub[0] - 10, BENCH.hub[1], Math.PI, C.ink);
radio(gBench, VIEW.x - 6, CY, Math.PI, C.ink);
const streams = { a: flow(gBench, `M${BENCH.hub[0] - 30},${BENCH.hub[1]} L${NODES.a[0] + 18},${NODES.a[1] + 4}`, C.cobalt), b: flow(gBench, `M${BENCH.hub[0] - 30},${BENCH.hub[1] + 8} L${NODES.b[0] + 16},${NODES.b[1] - 12}`, C.cobalt) };
const pulses = [];
const miniArm = ([x, y], phase) => {
  const g = el(gBench, 'g', {});
  el(g, 'circle', { cx: x, cy: y, r: BENCH.arm.reach, fill: 'none', stroke: C.rule, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' });
  pulses.push(...[0, .5].map(lag => ({ lag, x, y, ring: el(g, 'circle', { cx: x, cy: y, fill: 'none', stroke: C.teal, 'stroke-width': 1.5 }) })));
  const parts = [0, 1].map(() => line(g, 0, 0, 0, 0, C.ink, 7, { 'stroke-linecap': 'round' }));
  const elbow = el(g, 'circle', { r: 5.5, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
  el(g, 'circle', { cx: x, cy: y, r: 10, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(g, 'circle', { cx: x, cy: y, r: 3.5, fill: C.cobalt });
  return { x, y, phase, parts, elbow };
};
const minis = [miniArm(NODES.a, 0), miniArm(NODES.b, 2.1)];
/* the instrument: a case with a dial whose needle moves while it measures */
const METER = { w: 84, h: 56, dial: 18 };
el(gBench, 'rect', { x: NODES.c[0] - METER.w / 2, y: NODES.c[1] - METER.h / 2, width: METER.w, height: METER.h, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gBench, 'circle', { cx: NODES.c[0] - 16, cy: NODES.c[1], r: METER.dial, fill: C.pale, stroke: C.ink, 'stroke-width': 1.2 });
const needle = stroked(gBench, '', C.cobalt, 2, { 'stroke-linecap': 'round' });
stroked(gBench, `M${NODES.c[0] + 12},${NODES.c[1] - 12} h20 m-20,12 h20 m-20,12 h20`, C.ink, 1.5);
pulses.push(...[0, .5].map(lag => ({ lag, x: NODES.c[0], y: NODES.c[1], ring: el(gBench, 'circle', { cx: NODES.c[0], cy: NODES.c[1], fill: 'none', stroke: C.teal, 'stroke-width': 1.5 }) })));
label(gBench, BENCH.x + 20, BENCH.y + 48, 'A', C.ink);
label(gBench, NODES.b[0] - BENCH.ring - 16 - CH, NODES.b[1] + BENCH.ring - 4, 'B', C.ink);
label(gBench, NODES.c[0] + METER.w / 2 + 10, NODES.c[1] + CAP / 2, 'C', C.ink);
const chosen = el(gBench, 'circle', { cx: NODES.a[0], cy: NODES.a[1], r: BENCH.ring, fill: 'none', stroke: C.cobalt, 'stroke-width': 2.5 });
/* a stop mark on a node: a ring with a bar across it */
const stops = Object.values(NODES).map(([x, y]) => {
  const g = el(gBench, 'g', {});
  el(g, 'circle', { cx: x, cy: y, r: 17, fill: '#fff', stroke: C.rose, 'stroke-width': 3 });
  stroked(g, `M${x - 9},${y} H${x + 9}`, C.rose, 5, { 'stroke-linecap': 'round' });
  return { g, origin: `${x} ${y}` };
});

/* ---------- the system as a function of time ---------- */
/* Each track is a list of eased moves in time order, so a value is read at any time without replaying the film
   and a jump to any step draws the state that belongs there. x and y displace the hand; thumb, index, middle
   and rest close those fingers; pinch brings thumb and index together. */
const K = { t: 0 };
const START = { middle: 1, rest: 1 };                         // the driving pose: thumb and index out, the other fingers closed
const track = { x: [], y: [], thumb: [], index: [], middle: [], rest: [], pinch: [] };
const move = (name, at, to, d) => { track[name].push({ at, to, d }); return at + d; };
const to = (at, [x, y], d) => { move('x', at, x, d); return move('y', at, y, d); };
const eased = p => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, p)))) / 2;
const valueAt = (name, t) => track[name].reduce((v, k) => (t <= k.at ? v : v + (k.to - v) * eased((t - k.at) / k.d)), START[name] || 0);
const modes = [];                                             // the mode the gesture selects, from each moment on
const RUN = { stop: Infinity, resume: Infinity, rec: [0, 0], rep: [0, 0], flow: LINK.speed };
/* the time the nodes have been running: it stands still from the stop gesture until the operator drives again */
const running = t => (t < RUN.stop ? t : t < RUN.resume ? RUN.stop : t - (RUN.resume - RUN.stop));
/* the moment of the hand's motion the arm is at: a little behind the hand, or inside the recording while it replays */
const armTime = t => (t >= RUN.rep[0] && t <= RUN.rep[1] ? RUN.rec[0] + (t - RUN.rep[0]) * (RUN.rec[1] - RUN.rec[0]) / (RUN.rep[1] - RUN.rep[0]) : t - ARM.lag);
/* the arm at time t: the target, the wrist held inside the boundary, and the two joint angles that reach it */
function solve(t) {
  const at = armTime(t);
  const tx = ARM.rest[0] + ARM.gain * valueAt('x', at), ty = ARM.rest[1] + ARM.gain * valueAt('y', at);
  const far = Math.hypot(tx, ty), limit = ARM.reach - ARM.grip, k = far > limit ? limit / far : 1;
  const wx = tx * k, wy = ty * k, d = Math.hypot(wx, wy);
  const bend = Math.acos(Math.min(1, Math.max(-1, (d * d - ARM.l1 * ARM.l1 - ARM.l2 * ARM.l2) / (2 * ARM.l1 * ARM.l2))));
  const shoulder = Math.atan2(wy, wx) - Math.atan2(ARM.l2 * Math.sin(bend), ARM.l1 + ARM.l2 * Math.cos(bend));
  return { target: [ARM.x + tx, ARM.y + ty], wrist: [ARM.x + wx, ARM.y + wy], shoulder, bend, grip: valueAt('pinch', at) };
}
const ends = (l, a, b) => { l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]); };
const centre = (c, p) => { c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); };
function render() {
  const t = K.t;
  /* the hand */
  const curl = { thumb: valueAt('thumb', t), index: valueAt('index', t), middle: valueAt('middle', t), rest: valueAt('rest', t) }, pinch = valueAt('pinch', t);
  const dx = valueAt('x', t), dy = valueAt('y', t);
  const pts = OPEN.map(([x, y], i) => {
    const w = FINGER[i] ? curl[FINGER[i]] : 0, p = PINCH[i];
    const px = x + (CLOSED[i][0] - x) * w + (p ? (p[0] - x) * pinch : 0), py = y + (CLOSED[i][1] - y) * w + (p ? (p[1] - y) * pinch : 0);
    return [HAND.wrist[0] + dx + HAND.s * px, HAND.wrist[1] + dy + HAND.s * py];
  });
  for (const s of shape) {
    ends(s.arm, pts[0], [FOREARM[0], FOREARM[1] + s.over]);
    s.palm.setAttribute('points', PALM.map(i => `${pts[i][0].toFixed(2)},${pts[i][1].toFixed(2)}`).join(' '));
    s.bones.forEach((l, k) => ends(l, pts[FINGERS[k][0]], pts[FINGERS[k][1]]));
  }
  bones.forEach((l, k) => ends(l, pts[EDGES[k][0]], pts[EDGES[k][1]]));
  dots.forEach((c, k) => centre(c, pts[k]));
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), L = HAND.tick;
  const x0 = Math.min(...xs) - HAND.box, x1 = Math.max(...xs) + HAND.box, y0 = Math.min(...ys) - HAND.box, y1 = Math.max(...ys) + HAND.box;
  bounds.setAttribute('d', `M${x0},${y0 + L} V${y0} H${x0 + L} M${x1 - L},${y0} H${x1} V${y0 + L} M${x1},${y1 - L} V${y1} H${x1 - L} M${x0 + L},${y1} H${x0} V${y1 - L}`);
  const now = modes.reduce((m, n) => (t >= n.at ? n.mode : m), 'drive');
  mode.textContent = now;
  mode.setAttribute('fill', now === 'stop' ? C.rose : C.cobalt);

  /* the arm */
  const a = solve(t), S = [ARM.x, ARM.y], u1 = [Math.cos(a.shoulder), Math.sin(a.shoulder)], heading = a.shoulder + a.bend, u2 = [Math.cos(heading), Math.sin(heading)];
  const E = [S[0] + ARM.l1 * u1[0], S[1] + ARM.l1 * u1[1]], W = a.wrist, n = [-u2[1], u2[0]];
  links[0].forEach(l => ends(l, S, E)); links[1].forEach(l => ends(l, E, W));
  ends(spines[0], S, E); ends(spines[1], E, W);
  refs[0].setAttribute('d', `M${S[0]},${S[1]} h58`);
  refs[1].setAttribute('d', `M${E[0]},${E[1]} l${46 * u1[0]},${46 * u1[1]}`);
  angles[0].setAttribute('d', arc(S[0], S[1], 40, 0, a.shoulder));
  angles[1].setAttribute('d', arc(E[0], E[1], 30, a.shoulder, heading));
  const gap = ARM.open + (ARM.shut - ARM.open) * a.grip;
  jaws.setAttribute('d', [-1, 1].map(s => `M${W[0] + s * 8 * n[0]},${W[1] + s * 8 * n[1]} L${W[0] + ARM.jaw * u2[0] + s * gap * n[0]},${W[1] + ARM.jaw * u2[1] + s * gap * n[1]}`).join(' ') + ` M${W[0] - 8 * n[0]},${W[1] - 8 * n[1]} L${W[0] + 8 * n[0]},${W[1] + 8 * n[1]}`);
  [S, E, W].forEach((p, k) => joints[k].forEach(c => centre(c, p)));
  target.setAttribute('transform', `translate(${a.target[0]},${a.target[1]})`);

  /* the streams, and the nodes on the bench */
  const r = running(t), on = t < RUN.stop || t >= RUN.resume;
  commands.setAttribute('stroke-dashoffset', -RUN.flow * r);
  telemetry.setAttribute('stroke-dashoffset', -RUN.flow * r);
  for (const s of Object.values(streams)) s.setAttribute('stroke-dashoffset', -RUN.flow * r);
  for (const m of minis) {
    const a1 = -2 + .4 * Math.sin(1.7 * r + m.phase), a2 = a1 + 1.5 + .45 * Math.sin(2.3 * r + 2 * m.phase);
    const e = [m.x + BENCH.arm.l1 * Math.cos(a1), m.y + BENCH.arm.l1 * Math.sin(a1)], w = [e[0] + BENCH.arm.l2 * Math.cos(a2), e[1] + BENCH.arm.l2 * Math.sin(a2)];
    ends(m.parts[0], [m.x, m.y], e); ends(m.parts[1], e, w); centre(m.elbow, e);
  }
  const swing = -Math.PI / 2 + .9 * Math.sin(1.3 * r);
  needle.setAttribute('d', `M${NODES.c[0] - 16},${NODES.c[1]} l${(METER.dial - 4) * Math.cos(swing)},${(METER.dial - 4) * Math.sin(swing)}`);
  for (const p of pulses) {
    const f = (.7 * r + p.lag) % 1;
    p.ring.setAttribute('r', 13 + 28 * f);
    p.ring.setAttribute('opacity', on ? 1 - f : 0);
  }
}

/* ---------- the shot ---------- */
function setup({ tl, redraw }) {
  redraw(render);
  tl.set([countTag, mode, gBones, ...dots, bounds, target, gPanel, gBench, recorded, replayed, ...stops.map(s => s.g), streams.b], { opacity: 0 }, 0)
    .set([gLink, gZone, gArm, gView, gHand, camTag, armTag, zoneTag, commandTag, telemetryTag, streams.a], { opacity: 1 }, 0)
    .set(boundary, { attr: { 'stroke-width': 2.5 } }, 0)
    .set([...traces, recorded, replayed], { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(cursor, { x: 0 }, 0)
    .set(chosen, { attr: { cx: NODES.a[0], cy: NODES.a[1] } }, 0);
  for (const s of stops) tl.set(s.g, { scale: .4, svgOrigin: s.origin, smoothOrigin: false }, 0);
}

function shots({ tl, beat, cam, enter, leave, hold }) {
  const MOVE = 1.4, POSE = .35;
  const set = (at, name) => modes.push({ at, mode: name });

  beat('Telepath drives laboratory robots by hand over a wireless link.', () => 0);

  beat(`A camera tracks the ${LANDMARKS} landmarks of the hand in every frame.`, t => {
    /* the landmarks appear from the wrist outwards, then the lines between them, the bounding box and the count */
    const EACH = .05;
    enter(t + .2, dots, .3, { stagger: EACH });
    enter(t + .2 + LANDMARKS * EACH, gBones, .5);
    enter(t + .5 + LANDMARKS * EACH, bounds, .4);
    enter(t + .7 + LANDMARKS * EACH, countTag, .4);
    return LANDMARKS * EACH + 1.1;
  });

  hold();
  beat('The pose of the hand sets a target for every joint, and a pinch closes the gripper.', t => {
    leave(t, countTag);
    enter(t + .2, [mode, target], .4);
    set(t, 'drive');
    /* the hand moves and the target moves with it; the joints turn to keep the wrist on the target */
    let at = to(t + .5, [-24, 12], .9);
    at = to(at + .1, [8, -12], 1.0);
    at = to(at + .1, [22, 14], .9);
    const pinched = move('pinch', at + .1, 1, POSE);
    set(pinched - .1, 'grip');
    return pinched + ARM.lag + .4 - t;
  });

  beat('A workspace boundary stops the arm, however far the hand reaches.', t => {
    leave(t, [camTag, commandTag, telemetryTag]);
    cam(t, FRAMES.arm, MOVE);
    /* the hand carries the target out through the boundary; the wrist stops inside it */
    const out = to(t + MOVE + .1, [34, -30], 1.1);
    tl.to(boundary, { attr: { 'stroke-width': 6 }, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, out - .5);
    return to(out + .6, [6, -4], .9) + ARM.lag - t;
  });

  beat('Joint angles and sensor readings stream back to the dashboard.', t => {
    cam(t, FRAMES.dash, MOVE);
    enter(t + .7, gPanel, .5);
    /* the hand keeps driving; each trace is the signal over this stretch of time, drawn as it arrives */
    RUN.window = [t + MOVE, t + MOVE + 2.7];
    let at = to(RUN.window[0], [-20, -10], .9);
    at = to(at, [16, 8], .9);
    to(at, [0, 0], .8);
    const d = RUN.window[1] - RUN.window[0];
    for (const trace of traces) tl.fromTo(trace, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: d, ease: 'none', immediateRender: false }, RUN.window[0]);
    tl.fromTo(cursor, { x: 0 }, { x: PANEL.x1 - PANEL.x0, duration: d, ease: 'none', immediateRender: false }, RUN.window[0]);
    return MOVE + d + .2;
  });

  beat('Every device on the bench is a wireless node, chosen with a gesture.', t => {
    leave(t, [gPanel, gLink]);
    cam(t + .1, FRAMES.bench, MOVE);
    enter(t + .9, gBench, .5);
    /* the hand lets go and points with two fingers; the ring moves from one arm to the other */
    const said = t + MOVE + .3;
    move('pinch', said, 0, POSE); move('thumb', said, 1, POSE); move('middle', said, 0, POSE);
    set(said + .2, 'select');
    to(said + .4, [-22, 0], .5);
    tl.to(chosen, { attr: { cx: NODES.b[0], cy: NODES.b[1] }, duration: .7, ease: 'power2.inOut' }, said + .7);
    leave(said + .7, streams.a);
    enter(said + 1.1, streams.b, .4);
    return to(said + 1.5, [0, 0], .5) - t;
  });

  beat('A raised palm stops every node at once.', t => {
    move('thumb', t + .2, 0, POSE); move('rest', t + .2, 0, POSE); move('y', t + .2, -12, POSE);
    RUN.stop = t + .2 + POSE;
    set(RUN.stop - .1, 'stop');
    tl.to(stops.map(s => s.g), { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2)' }, RUN.stop);
    return .2 + POSE + 1.6;
  });

  beat('A motion taught by hand is recorded and replayed as a procedure.', t => {
    leave(t, [gBench, ...stops.map(s => s.g)]);
    cam(t + .1, FRAMES.main, MOVE);
    move('middle', t + .3, 1, POSE); move('rest', t + .3, 1, POSE); move('y', t + .3, 0, POSE);
    RUN.resume = t + .3 + POSE;
    enter(t + .9, gLink, .5);
    enter(t + MOVE, [camTag, commandTag, telemetryTag], .4);
    /* the wrist's path is drawn as the hand teaches it, then the arm runs it again with the hand at rest */
    const SPEED_UP = 1.5;
    RUN.rec[0] = t + MOVE + .2;
    set(RUN.rec[0] - .2, 'teach');
    let at = to(RUN.rec[0], [-22, -6], .65);
    at = to(at, [4, -18], .65);
    at = to(at, [22, 6], .65);
    RUN.rec[1] = to(at, [0, 0], .6);
    const taught = RUN.rec[1] - RUN.rec[0];
    tl.set(recorded, { opacity: 1 }, RUN.rec[0])
      .fromTo(recorded, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: taught, ease: 'none', immediateRender: false }, RUN.rec[0] + ARM.lag);
    RUN.rep = [RUN.rec[1] + ARM.lag + .35, RUN.rec[1] + ARM.lag + .35 + taught / SPEED_UP];
    set(RUN.rep[0] - .15, 'replay');
    leave(RUN.rep[0] - .15, target);
    tl.set(replayed, { opacity: 1 }, RUN.rep[0])
      .fromTo(replayed, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: RUN.rep[1] - RUN.rep[0], ease: 'none', immediateRender: false }, RUN.rep[0]);
    return RUN.rep[1] + .3 - t;
  });

  beat('', t => {
    /* the taught path, the landmarks and the readout clear, so the loop opens on the frame it began with */
    leave(t, [recorded, replayed, mode, gBones, ...dots, bounds]);
    return .9;
  });

  /* the paths that depend on the finished motion: the wrist's taught path, and each signal over the dashboard's window */
  const along = (from, until, count, f) => Array.from({ length: count + 1 }, (_, k) => f(from + (until - from) * k / count));
  const taught = along(RUN.rec[0] + ARM.lag, RUN.rec[1] + ARM.lag, 60, at => solve(at).wrist).map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
  recorded.setAttribute('d', taught); replayed.setAttribute('d', taught);
  const [w0, w1] = RUN.window;
  const signals = [at => solve(at).shoulder, at => solve(at).bend, at => Math.sin(2.1 * (at - w0)) + .4 * Math.sin(5.3 * (at - w0))];
  signals.forEach((signal, k) => {
    const v = along(w0, w1, PANEL.samples, signal), lo = Math.min(...v), hi = Math.max(...v);
    traces[k].setAttribute('d', v.map((s, i) => `${i ? 'L' : 'M'}${(PANEL.x0 + (PANEL.x1 - PANEL.x0) * i / PANEL.samples).toFixed(1)},${(PANEL.rows[k] + PANEL.amp - 2 * PANEL.amp * (s - lo) / (hi - lo)).toFixed(1)}`).join(''));
  });

  /* one clock spans the loop and everything above is drawn from it; the dots advance a whole number of
     spacings in one loop, so the loop has no cut */
  const d = tl.duration();
  RUN.flow = LINK.dot * Math.round(LINK.speed * running(d) / LINK.dot) / running(d);
  tl.fromTo(K, { t: 0 }, { t: d, duration: d, ease: 'none', immediateRender: false }, 0);
}

  const film = Film.run({ svg, sub, open: FRAMES.main, setup, shots });
  render();
  return film;
}
