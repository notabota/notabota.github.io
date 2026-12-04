import { gsap } from 'gsap';
import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* The agent's row runs along AX. Unchecked, the language model sits on that row and feeds the grid
   directly; checked, the model lifts and the Z3 solver takes its place on the row, so every proposal
   passes through the solver on its way to the grid. The results table sits under the solver. */
const AX = 344;                                     // the agent's row: model, solver exit and start share it
const CH = FS * 0.6;                                // advance of one IBM Plex Mono character at FS
const GRID = { cs: 64, cols: 6, rows: 4 };
GRID.x = 650; GRID.y = AX - 2 * GRID.cs;            // start sits on row 2, level with AX
const pt = (i, j) => [GRID.x + i * GRID.cs, GRID.y + j * GRID.cs];
const ZONE = { i0: 1.5, i1: 3.5, j0: .5, j1: 2.5 }; // restricted points: i 2..3, j 1..2
const START = [0, 2], GOAL = [6, 2];
const UNCHECKED = [[1, 2], [2, 2]];                 // the second step enters the restricted area
const PLAN = [[1, 2], { refused: [2, 2] }, [1, 3], [2, 3], [3, 3], [4, 3], [4, 2], [5, 2], [6, 2]];
const MODEL = { x: 280, w: 240, h: 110 };
const SOLVER = { x: 220, w: 360, above: 70, below: 124 };   // title above the row, rules below it
const LIFT = SOLVER.above + 50 + MODEL.h / 2;               // how far the model rises to sit above the solver
const LANE_X = SOLVER.x + SOLVER.w - 36;                    // proposals drop into the solver here
const RULE_Y = [AX + 46, AX + 96];
const VERDICT_Y = AX + SOLVER.below + 40;
const RES = { x: SOLVER.x, y: VERDICT_Y + 90, row: 50, col: 22 * CH, barGap: 34 };   // the success bar sits under its own row
const SPEED = 900;                                  // token travel, world units per second
const dirName = (a, b) => b[0] > a[0] ? 'move right' : b[0] < a[0] ? 'move left' : b[1] < a[1] ? 'move up' : 'move down';

const GRID_RIGHT = pt(GRID.cols, 0)[0] + 2 * CH;    // room for the centred 'goal' label
const FRAMES = {
  task: frame(GRID.x - 50, GRID.y - 20, GRID_RIGHT, pt(0, GRID.rows)[1] + 70),
  unchecked: frame(MODEL.x, AX - MODEL.h / 2 - 18 - FS, GRID_RIGHT, pt(0, GRID.rows)[1] + 70),
  checked: frame(SOLVER.x, AX - LIFT - MODEL.h / 2 - 18 - FS, GRID_RIGHT, VERDICT_Y + 10),
  results: frame(RES.x - 20, RES.y - FS - 20, RES.x + RES.col + 20, RES.y + 3 * RES.row + RES.barGap + 30),
};

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const doubleBox = (p, x, y, w, h, stroke) => {
  el(p, 'rect', { x, y, width: w, height: h, rx: 4, fill: '#fff', stroke, 'stroke-width': 2 });
  el(p, 'rect', { x: x + 6, y: y + 6, width: w - 12, height: h - 12, rx: 2, fill: 'none', stroke, 'stroke-width': 1 });
};

/* hatching for the restricted area, defined inside this film's own drawing */
const defs = el(svg, 'defs', {});
const hatch = el(defs, 'pattern', { id: 'veract-hatch', width: 10, height: 10, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
line(hatch, 0, 0, 0, 10, C.rose, 1.5, { opacity: .55 });

/* the task: a lattice of major and minor points, the restricted area, start and goal */
const gGrid = group('veract-grid');
/* labels that sit on the lattice: [centre x, baseline, text]; lattice points inside their boxes are left out */
const GRID_LABELS = [[pt(...START)[0], AX - 28, 'start'], [pt(...GOAL)[0], AX - 28, 'goal']];
const underLabel = (x, y) => GRID_LABELS.some(([cx, base, text]) => Math.abs(x - cx) <= text.length * CH / 2 + 8 && y >= base - FS && y <= base + 8);
for (let i = 0; i <= 2 * GRID.cols; i++) for (let j = 0; j <= 2 * GRID.rows; j++) {
  const major = i % 2 === 0 && j % 2 === 0, x = GRID.x + i * GRID.cs / 2, y = GRID.y + j * GRID.cs / 2;
  if (underLabel(x, y)) continue;
  el(gGrid, 'circle', { cx: x, cy: y, r: major ? 3.2 : 1.4, fill: major ? C.grey : C.rule });
}
const [zx0, zy0] = pt(ZONE.i0, ZONE.j0), [zx1, zy1] = pt(ZONE.i1, ZONE.j1);
const zone = el(gGrid, 'rect', { x: zx0, y: zy0, width: zx1 - zx0, height: zy1 - zy0, fill: 'url(#veract-hatch)', stroke: C.rose, 'stroke-width': 2 });
el(gGrid, 'rect', { x: zx0 + 5, y: zy0 + 5, width: zx1 - zx0 - 10, height: zy1 - zy0 - 10, fill: 'none', stroke: C.rose, 'stroke-width': 1 });
label(gGrid, (zx0 + zx1) / 2, pt(0, GRID.rows)[1] + 50, 'restricted', C.rose, 'middle');
el(gGrid, 'circle', { cx: pt(...GOAL)[0], cy: AX, r: 16, fill: 'none', stroke: C.teal, 'stroke-width': 2 });
el(gGrid, 'circle', { cx: pt(...GOAL)[0], cy: AX, r: 6, fill: C.teal });
label(gGrid, ...GRID_LABELS[1], C.teal, 'middle');
label(gGrid, ...GRID_LABELS[0], C.ink, 'middle');

/* the agent's path: one segment per action that runs */
const segment = (p, a, b) => el(p, 'line', { x1: pt(...a)[0], y1: pt(...a)[1], x2: pt(...b)[0], y2: pt(...b)[1], stroke: C.cobalt, 'stroke-width': 4, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const gTry = group('veract-try'), gPath = group('veract-path');
const trySegs = UNCHECKED.map((b, k) => segment(gTry, k ? UNCHECKED[k - 1] : START, b));
const accepted = PLAN.filter(q => Array.isArray(q));
const segs = accepted.map((b, k) => segment(gPath, k ? accepted[k - 1] : START, b));
const broken = el(svg, 'g', { id: 'veract-broken' });
{ const [bx, by] = pt(...UNCHECKED[1]); el(broken, 'path', { d: `M${bx - 12},${by - 12} L${bx + 12},${by + 12} M${bx + 12},${by - 12} L${bx - 12},${by + 12}`, stroke: C.rose, 'stroke-width': 4, 'stroke-linecap': 'round' }); }

/* the language model: a violet double box showing the action it proposes */
const gModel = group('veract-model');
doubleBox(gModel, MODEL.x, AX - MODEL.h / 2, MODEL.w, MODEL.h, C.violet);
label(gModel, MODEL.x, AX - MODEL.h / 2 - 18, 'language model', C.violet);
const proposal = label(gModel, MODEL.x + MODEL.w / 2, AX + 11, '', C.violet, 'middle');

/* unchecked, the model's actions go straight to the grid */
const direct = line(svg, MODEL.x + MODEL.w, AX, GRID.x - 24, AX, C.violet, 2, { id: 'veract-direct', 'stroke-dasharray': '6 6', 'marker-end': 'url(#ahV)' });

/* the solver: title above the row, the two rules below it, a verdict under the box and a barrier at its exit */
const gSolver = group('veract-solver');
const sTop = AX - SOLVER.above, sH = SOLVER.above + SOLVER.below;
doubleBox(gSolver, SOLVER.x, sTop, SOLVER.w, sH, C.teal);
label(gSolver, SOLVER.x + 24, sTop + 46, 'Z3 solver', C.teal);
line(gSolver, SOLVER.x + 6, AX, SOLVER.x + SOLVER.w - 6, AX, C.teal, 1);
const rules = ['on the grid', 'not restricted'].map((text, k) => ({
  mark: label(gSolver, SOLVER.x + 24, RULE_Y[k], '\u2713', C.teal),
  text: label(gSolver, SOLVER.x + 24 + 1.6 * CH, RULE_Y[k], text, C.ink),
}));
const verdict = label(svg, SOLVER.x + SOLVER.w / 2, VERDICT_Y, '', C.grey, 'middle');
const barrier = line(svg, SOLVER.x + SOLVER.w + 10, AX - 26, SOLVER.x + SOLVER.w + 10, AX + 26, C.rose, 5, { 'stroke-linecap': 'round', id: 'veract-barrier' });

/* checked, the lifted model feeds the solver and the solver feeds the grid */
const mBottomY = AX - LIFT;                         // the lifted model's centre row
const wireIn = el(svg, 'path', { id: 'veract-in', d: `M${MODEL.x + MODEL.w},${mBottomY} H${LANE_X} V${sTop - 6}`, fill: 'none', stroke: C.violet, 'stroke-width': 2, 'stroke-dasharray': '6 6', 'marker-end': 'url(#ahV)' });
const wireOut = line(svg, SOLVER.x + SOLVER.w + 24, AX, GRID.x - 24, AX, C.teal, 2, { id: 'veract-out', 'stroke-dasharray': '6 6', 'marker-end': 'url(#ahT)' });

/* the paper's results, as a two-column table with a ticked bar for task success */
const gRes = group('veract-results');
const resRows = [['episodes', '28,080'], ['frontier models', '4'], ['task success', '80.1%'], ['violations', '0']];
const rowY = i => RES.y + i * RES.row + (i === 3 ? RES.barGap : 0);   // the violations row makes room for the bar
resRows.forEach(([k, v], i) => {
  label(gRes, RES.x, rowY(i), k, C.grey);
  label(gRes, RES.x + RES.col, rowY(i), v, i === 3 ? C.teal : C.ink, 'end');
});
const barY = RES.y + 2 * RES.row + 30, barW = RES.col;
line(gRes, RES.x, barY, RES.x + barW, barY, C.ink, 1.5);
for (let k = 0; k <= 10; k++) line(gRes, RES.x + k * barW / 10, barY, RES.x + k * barW / 10, barY + (k % 5 ? 6 : 12), C.ink, 1.2);
const successBar = el(gRes, 'rect', { x: RES.x, y: barY - 14, width: barW * .801, height: 10, fill: C.teal });

/* the moving parts: the proposal token and the agent */
const token = el(svg, 'circle', { id: 'veract-token', r: 10, fill: C.violet });
const agent = el(svg, 'circle', { id: 'veract-agent', r: 11, fill: C.cobalt, stroke: '#fff', 'stroke-width': 3 });
const at = p => `translate(${p[0]},${p[1]})`;

/* ---------- the shot ---------- */
const ENTRY = [GRID.x - 24, AX];                    // proposals reach the grid here
const DIRECT = [[MODEL.x + MODEL.w, AX], ENTRY];
const TO_SOLVER = [[MODEL.x + MODEL.w, mBottomY], [LANE_X, mBottomY], [LANE_X, AX]];
const FROM_SOLVER = [[LANE_X, AX], [SOLVER.x + SOLVER.w + 24, AX], ENTRY];
const setRule = (k, ok) => { rules[k].mark.textContent = ok ? '\u2713' : '\u2717'; rules[k].mark.setAttribute('fill', ok ? C.teal : C.rose); rules[k].text.setAttribute('fill', ok ? C.ink : C.rose); };
const setVerdict = (text, fill) => { verdict.textContent = text; verdict.setAttribute('fill', fill); };

function setup({ tl }) {
  tl.set(['#veract-model', direct, '#veract-solver', verdict, barrier, wireIn, wireOut, '#veract-results', '#veract-broken', token], { opacity: 0 }, 0)
    .set(['#veract-grid', '#veract-try', '#veract-path', agent], { opacity: 1 }, 0)
    .set('#veract-model', { y: 0 }, 0)
    .set('#veract-solver', { y: -40 }, 0)
    .set(barrier, { scaleY: 0, svgOrigin: `${SOLVER.x + SOLVER.w + 10} ${AX}` }, 0)
    .set(successBar, { scaleX: 0, svgOrigin: `${RES.x} ${barY}` }, 0)
    .set([...trySegs, ...segs], { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(zone, { attr: { 'stroke-width': 2 } }, 0)
    .set(agent, { attr: { transform: at(pt(...START)) } }, 0)
    .call(() => { proposal.textContent = ''; setVerdict('', C.grey); setRule(0, true); setRule(1, true); }, null, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  /* the token walks waypoints at constant speed; returns the time it arrives */
  const travel = (t, pts) => {
    tl.set(token, { opacity: 1, attr: { transform: at(pts[0]) } }, t);
    for (let k = 1; k < pts.length; k++) {
      const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) / SPEED;
      tl.to(token, { attr: { transform: at(pts[k]) }, duration: d, ease: 'none' }, t); t += d;
    }
    return t;
  };
  const step = (t, to, seg) => { tl.to(token, { opacity: 0, duration: .15 }, t); draw(t, seg, .3); tl.to(agent, { attr: { transform: at(pt(...to)) }, duration: .3, ease: 'power2.out' }, t); return t + .3; };
  const propose = (t, from, to) => tl.call(() => { proposal.textContent = dirName(from, to); }, null, t);

  beat('An agent must reach the goal without entering the restricted area.', t => {
    tl.to(zone, { attr: { 'stroke-width': 4 }, duration: .3, yoyo: true, repeat: 1 }, t + .8);
    return 1.4;
  });

  beat('A language model proposes each action, and the action runs.', t => {
    cam(t, FRAMES.unchecked, 1.4);
    enter(t + 1.2, ['#veract-model', direct], .5);
    propose(t + 1.8, START, UNCHECKED[0]);
    const end = step(travel(t + 2.0, DIRECT), UNCHECKED[0], trySegs[0]);
    return end - t;
  });

  beat('Unchecked, the next proposal enters the restricted area and violates a rule.', t => {
    propose(t, UNCHECKED[0], UNCHECKED[1]);
    const end = step(travel(t + .2, DIRECT), UNCHECKED[1], trySegs[1]);
    tl.to('#veract-broken', { opacity: 1, duration: .3 }, end)
      .to(zone, { attr: { 'stroke-width': 4 }, duration: .25, yoyo: true, repeat: 3 }, end);
    return end + 1.0 - t;
  });

  beat('VerAct places a Z3 solver between each proposal and its execution.', t => {
    leave(t, ['#veract-broken', direct]);
    tl.to([...trySegs].reverse(), { attr: { 'stroke-dashoffset': 1 }, duration: .3, stagger: .25, ease: 'power1.in' }, t)
      .to(agent, { attr: { transform: at(pt(...START)) }, duration: .8, ease: 'power2.inOut' }, t)
      .call(() => { proposal.textContent = ''; }, null, t);
    cam(t + .3, FRAMES.checked, 1.4);
    tl.to('#veract-model', { y: -LIFT, duration: 1.0, ease: 'expo.inOut' }, t + .5);
    enter(t + 1.3, '#veract-solver', .8, { y: 0 });
    enter(t + 2.0, [wireIn, wireOut], .5);
    return 2.5;
  });

  beat('Each proposed action is checked against the rules before it runs.', t => {
    propose(t, START, PLAN[0]);
    let s = travel(t + .2, TO_SOLVER);
    tl.call(() => setVerdict('valid', C.teal), null, s);
    s = travel(s + .5, FROM_SOLVER);
    const end = step(s, PLAN[0], segs[0]);
    tl.call(() => setVerdict('', C.grey), null, end + .3);
    return end + .3 - t;
  });

  hold();
  beat('A refused action is returned to the model, which proposes another.', t => {
    propose(t, PLAN[0], PLAN[1].refused);
    const s = travel(t + .2, TO_SOLVER);
    tl.call(() => { setRule(1, false); setVerdict('refused', C.rose); }, null, s)
      .to(token, { attr: { fill: C.rose }, duration: .15 }, s)
      .to(barrier, { opacity: 1, scaleY: 1, duration: .35, ease: 'back.out(2)' }, s);
    const back = s + 1.0;
    for (let k = TO_SOLVER.length - 1; k > 0; k--) {
      const d = Math.hypot(TO_SOLVER[k][0] - TO_SOLVER[k - 1][0], TO_SOLVER[k][1] - TO_SOLVER[k - 1][1]) / SPEED;
      tl.to(token, { attr: { transform: at(TO_SOLVER[k - 1]) }, duration: d, ease: 'none' }, back + (TO_SOLVER.length - 1 - k) * d);
    }
    const home = back + .9;
    tl.set(token, { opacity: 0, attr: { fill: C.violet } }, home)
      .call(() => { setRule(1, true); setVerdict('', C.grey); }, null, home)
      .to(barrier, { scaleY: 0, opacity: 0, duration: .3 }, home)
      .call(() => { proposal.textContent = dirName(PLAN[0], PLAN[2]); }, null, home + .3);
    return home + .8 - t;
  });

  beat('Every action that runs has passed the solver, and the agent reaches the goal.', t => {
    let s = t, here = PLAN[0];
    for (const to of PLAN.slice(2)) {
      propose(s, here, to);
      const mid = travel(s + .1, TO_SOLVER);
      tl.call(() => setVerdict('valid', C.teal), null, mid);
      s = step(travel(mid + .15, FROM_SOLVER), to, segs[accepted.indexOf(to)]) + .1;
      here = to;
    }
    tl.call(() => setVerdict('', C.grey), null, s);
    tl.to(agent, { attr: { r: 16 }, duration: .25, yoyo: true, repeat: 1 }, s);
    return s + .6 - t;
  });

  beat('Across 28,080 episodes and four frontier models: 80.1% task success, zero violations.', t => {
    leave(t, ['#veract-grid', '#veract-path', agent]);
    cam(t, FRAMES.results, 1.4);
    enter(t + 1.0, '#veract-results', .6);
    tl.to(successBar, { scaleX: 1, duration: 1.2, ease: 'power2.out' }, t + 1.5);
    return 2.7;
  });

  beat('', t => {
    leave(t, ['#veract-results', '#veract-model', '#veract-solver', verdict, wireIn, wireOut, '#veract-path']);
    tl.set(agent, { attr: { transform: at(pt(...START)) } }, t);
    enter(t + 1.0, ['#veract-grid', agent], .6);
    cam(t + .2, FRAMES.task, 1.6);
    return 2.0;
  });
}

  return Film.run({ svg, sub, open: FRAMES.task, setup, shots });
}
