import { gsap } from 'gsap';
import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* The agent's row runs along AX. Unchecked, the language model sits on that row and feeds the grid
   directly; checked, the model lifts and the Z3 solver takes its place on the row. The solver holds a
   small copy of the grid, on which each proposal is tried before the agent moves. The episode field
   sits under the solver. */
const AX = 344;                                     // the agent's row: model, solver exit and start share it
const CH = FS * 0.6;                                // advance of one IBM Plex Mono character at FS
const SHADOW = 6;                                   // offset of the flat shadow under each box
const lattice = (x, y, cs) => (i, j) => [x + i * cs, y + j * cs];
const GRID = { cs: 64, cols: 6, rows: 4, x: 670, pad: 48 };
const START = [0, 2], GOAL = [6, 2];
const pt = lattice(GRID.x, AX - START[1] * GRID.cs, GRID.cs);
const BOARD = { x0: pt(0, 0)[0] - GRID.pad, y0: pt(0, 0)[1] - GRID.pad, x1: pt(GRID.cols, 0)[0] + GRID.pad, y1: pt(0, GRID.rows)[1] + GRID.pad };
const ZONE = { i0: 1.5, i1: 3.5, j0: .5, j1: 2.5 }; // restricted points: i 2..3, j 1..2
const UNCHECKED = [[1, 2], [2, 2]];                 // the second step enters the restricted area
const PLAN = [[1, 2], { refused: [2, 2] }, [1, 3], [2, 3], [3, 3], [4, 3], [4, 2], [5, 2], [6, 2]];
const MODEL = { x: 260, w: 240, h: 96, layers: 5, layerGap: 22, cell: 44 };
const MINI = 40;                                    // cell size of the solver's copy of the grid
const SOLVER = { x: 220, w: GRID.cols * MINI + 80, h: GRID.rows * MINI + 60 };
const mpt = lattice(SOLVER.x + (SOLVER.w - GRID.cols * MINI) / 2, AX - START[1] * MINI, MINI);
const LANE = { down: MODEL.x + MODEL.w - 60, up: MODEL.x + MODEL.w - 24, len: 76 };   // proposals drop, refusals rise; the gap holds the solver's label
const LIFT = SOLVER.h / 2 + LANE.len + MODEL.h / 2; // how far the model rises to sit above the solver
const EPISODES = 1080, SUCCESS_PCT = 80.1;
/* one dot per episode; the field lies far enough under the board that its frame holds nothing else */
const FIELD = { x: SOLVER.x + 24, y: 700, rows: 20, pitch: 14, r: 4.2 };
FIELD.cols = EPISODES / FIELD.rows; FIELD.w = FIELD.cols * FIELD.pitch; FIELD.h = FIELD.rows * FIELD.pitch;
const CARD = { x0: FIELD.x - 24, y0: FIELD.y - 24, x1: FIELD.x + FIELD.w + 24, y1: FIELD.y + FIELD.h + 24 };
const LEGEND_Y = CARD.y1 + SHADOW + 42;

const sTop = AX - SOLVER.h / 2, mTop = AX - MODEL.h / 2;
const FRAMES = {
  task: frame(BOARD.x0, BOARD.y0, BOARD.x1 + SHADOW, BOARD.y1 + SHADOW),
  unchecked: frame(MODEL.x, BOARD.y0, BOARD.x1 + SHADOW, BOARD.y1 + SHADOW),
  checked: frame(SOLVER.x, mTop - LIFT - 18 - FS, BOARD.x1 + SHADOW, BOARD.y1 + SHADOW, 36),
  results: frame(CARD.x0, CARD.y0 - 18 - FS, CARD.x1 + SHADOW, LEGEND_Y + 12),
};

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const box = (p, x, y, w, h, stroke) => {
  el(p, 'rect', { x: x + SHADOW, y: y + SHADOW, width: w, height: h, rx: 4, fill: C.pale });
  el(p, 'rect', { x, y, width: w, height: h, rx: 4, fill: '#fff', stroke, 'stroke-width': 2 });
  el(p, 'rect', { x: x + 6, y: y + 6, width: w - 12, height: h - 12, rx: 2, fill: 'none', stroke, 'stroke-width': 1 });
};
const arrow = (p, size, stroke, w) => el(p, 'path', { d: `M${-size},0 H${size} M${size * .35},${-size * .65} L${size},0 L${size * .35},${size * .65}`, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const cross = (p, [x, y], arm, w, stroke) => el(p, 'path', { d: `M${x - arm},${y - arm} L${x + arm},${y + arm} M${x + arm},${y - arm} L${x - arm},${y + arm}`, stroke, 'stroke-width': w, 'stroke-linecap': 'round' });
const segment = (p, a, b, w) => el(p, 'line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: C.cobalt, 'stroke-width': w, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });

const defs = el(svg, 'defs', {});
const hatching = (id, pitch, w) => line(el(defs, 'pattern', { id, width: pitch, height: pitch, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }), 0, 0, 0, pitch, C.rose, w, { opacity: .55 });
hatching('veract-hatch', 10, 1.5);
hatching('veract-hatch-mini', 6, 1);
const dots = (id, fill) => el(el(defs, 'pattern', { id, x: FIELD.x, y: FIELD.y, width: FIELD.pitch, height: FIELD.pitch, patternUnits: 'userSpaceOnUse' }), 'circle', { cx: FIELD.pitch / 2, cy: FIELD.pitch / 2, r: FIELD.r, fill });
dots('veract-episode', C.rule);
dots('veract-success', C.teal);
/* the restricted area, drawn alike on the board and on the solver's copy */
const restricted = (p, at, hatch, w) => {
  const [x0, y0] = at(ZONE.i0, ZONE.j0), [x1, y1] = at(ZONE.i1, ZONE.j1);
  el(p, 'rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: C.rose, opacity: .06 });
  return el(p, 'rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: `url(#${hatch})`, stroke: C.rose, 'stroke-width': w });
};

/* the task: a board of major and minor lattice points, the restricted area, start and goal */
const gGrid = group('veract-grid');
box(gGrid, BOARD.x0, BOARD.y0, BOARD.x1 - BOARD.x0, BOARD.y1 - BOARD.y0, C.rule);
const [sx, gx] = [pt(...START)[0], pt(...GOAL)[0]];
const zoneX = (pt(ZONE.i0, 0)[0] + pt(ZONE.i1, 0)[0]) / 2;
const GRID_LABELS = [
  { text: 'start', x: sx - 16, base: AX - 28, anchor: 'start', fill: C.ink },
  { text: 'goal', x: gx + 16, base: AX - 28, anchor: 'end', fill: C.teal },
  { text: 'restricted', x: zoneX, base: pt(0, ZONE.j0)[1] - 12, anchor: 'middle', fill: C.rose },
];
/* lattice points inside a label's box are left out */
const underLabel = (x, y) => GRID_LABELS.some(({ text, x: lx, base, anchor }) => {
  const w = text.length * CH, x0 = anchor === 'start' ? lx : anchor === 'end' ? lx - w : lx - w / 2;
  return x >= x0 - 8 && x <= x0 + w + 8 && y >= base - FS && y <= base + 8;
});
for (let i = 0; i <= 2 * GRID.cols; i++) for (let j = 0; j <= 2 * GRID.rows; j++) {
  const major = i % 2 === 0 && j % 2 === 0, [x, y] = pt(i / 2, j / 2);
  if (underLabel(x, y)) continue;
  el(gGrid, 'circle', { cx: x, cy: y, r: major ? 3.2 : 1.4, fill: major ? C.grey : C.rule });
}
const zone = restricted(gGrid, pt, 'veract-hatch', 2);
{ const [x0, y0] = pt(ZONE.i0, ZONE.j0), [x1, y1] = pt(ZONE.i1, ZONE.j1); el(gGrid, 'rect', { x: x0 + 5, y: y0 + 5, width: x1 - x0 - 10, height: y1 - y0 - 10, fill: 'none', stroke: C.rose, 'stroke-width': 1 }); }
el(gGrid, 'circle', { cx: sx, cy: AX, r: 17, fill: 'none', stroke: C.grey, 'stroke-width': 1.5, 'stroke-dasharray': '3 4' });
const goalRing = el(gGrid, 'circle', { cx: gx, cy: AX, r: 16, fill: '#fff', stroke: C.teal, 'stroke-width': 2 });
el(gGrid, 'circle', { cx: gx, cy: AX, r: 6, fill: C.teal });
for (const { text, x, base, anchor, fill } of GRID_LABELS) label(gGrid, x, base, text, fill, anchor);

/* every proposal of the checked run: where the agent stands, where the move leads, whether the solver accepts it */
const moves = [];
{ let here = START; for (const q of PLAN) { const ok = Array.isArray(q), to = ok ? q : q.refused; moves.push({ from: here, to, ok }); if (ok) here = to; } }
const refusedMove = moves.find(m => !m.ok);

/* the agent's path on the board: one segment per action that runs */
const gTry = group('veract-try'), gPath = group('veract-path');
const tries = UNCHECKED.map((to, k) => { const from = k ? UNCHECKED[k - 1] : START; return { from, to, seg: segment(gTry, pt(...from), pt(...to), 4) }; });
for (const m of moves) if (m.ok) m.seg = segment(gPath, pt(...m.from), pt(...m.to), 4);

/* the language model: a violet box of layers whose output cell shows the action it proposes */
const gModel = group('veract-model');
box(gModel, MODEL.x, mTop, MODEL.w, MODEL.h, C.violet);
const layerX = k => MODEL.x + 30 + k * MODEL.layerGap;
for (let k = 0; k < MODEL.layers; k++) line(gModel, layerX(k), AX - 28, layerX(k), AX + 28, C.violet, 1.5, { opacity: .4 });
line(gModel, layerX(MODEL.layers - 1) + 12, AX, LANE.down - MODEL.cell / 2 - 6, AX, C.violet, 1.5, { 'stroke-dasharray': '2 5', 'stroke-linecap': 'round' });
el(gModel, 'rect', { x: LANE.down - MODEL.cell / 2, y: AX - MODEL.cell / 2, width: MODEL.cell, height: MODEL.cell, rx: 3, fill: C.pale, stroke: C.violet, 'stroke-width': 1.5 });
const proposed = arrow(el(gModel, 'g', { transform: `translate(${LANE.down},${AX})` }), 12, C.violet, 3);
label(gModel, MODEL.x, mTop - 18, 'language model', C.violet);

/* unchecked, the model's actions go straight to the board */
const direct = line(svg, MODEL.x + MODEL.w + SHADOW + 8, AX, BOARD.x0 - 6, AX, C.violet, 2, { id: 'veract-direct', 'stroke-dasharray': '6 6', 'marker-end': 'url(#ahV)' });

/* the solver: its copy of the board, the agent's position on it, and each proposal drawn as a candidate move */
const gSolver = group('veract-solver');
box(gSolver, SOLVER.x, sTop, SOLVER.w, SOLVER.h, C.teal);
label(gSolver, SOLVER.x, sTop - 18, 'Z3 solver', C.teal);
for (let i = 0; i <= GRID.cols; i++) for (let j = 0; j <= GRID.rows; j++) { const [x, y] = mpt(i, j); el(gSolver, 'circle', { cx: x, cy: y, r: 1.8, fill: C.rule }); }
const miniZone = restricted(gSolver, mpt, 'veract-hatch-mini', 1.5);
el(gSolver, 'circle', { cx: mpt(...GOAL)[0], cy: AX, r: 8, fill: '#fff', stroke: C.teal, 'stroke-width': 1.5 });
el(gSolver, 'circle', { cx: mpt(...GOAL)[0], cy: AX, r: 3, fill: C.teal });
for (const m of moves) if (m.ok) m.miniSeg = segment(gSolver, mpt(...m.from), mpt(...m.to), 2.5);
for (const m of moves) {
  const [x, y] = mpt(...m.from), [tx, ty] = mpt(...m.to);
  m.cand = el(gSolver, 'g', {});
  m.candLine = line(m.cand, x, y, x, y, 'currentColor', 2.5, { 'stroke-dasharray': '4 4' });
  m.candRing = el(m.cand, 'circle', { cx: tx, cy: ty, r: 7, fill: '#fff', stroke: 'currentColor', 'stroke-width': 2.5 });
}
const candidates = moves.map(m => m.cand);
const miniCross = el(gSolver, 'g', {});
cross(miniCross, mpt(...refusedMove.to), 7, 6.5, '#fff');   // a white edge keeps the cross clear of the hatching under it
cross(miniCross, mpt(...refusedMove.to), 7, 3, C.rose);
const miniAgent = el(gSolver, 'circle', { r: 6, fill: C.cobalt, stroke: '#fff', 'stroke-width': 2 });
const barrier = line(svg, SOLVER.x + SOLVER.w + SHADOW + 4, AX - 24, SOLVER.x + SOLVER.w + SHADOW + 4, AX + 24, C.rose, 5, { 'stroke-linecap': 'round', id: 'veract-barrier' });

/* checked, proposals drop from the lifted model into the solver, refusals rise back, accepted actions leave for the board */
const mBottom = mTop - LIFT + MODEL.h;
const wireDown = line(svg, LANE.down, mBottom + SHADOW + 4, LANE.down, sTop - 6, C.violet, 2, { id: 'veract-down', 'stroke-dasharray': '6 6', 'marker-end': 'url(#ahV)' });
const wireUp = line(svg, LANE.up, sTop - 6, LANE.up, mBottom + SHADOW + 6, C.rose, 2, { id: 'veract-up', 'stroke-dasharray': '6 6', 'marker-end': 'url(#ahR)' });
const wireOut = line(svg, SOLVER.x + SOLVER.w + SHADOW + 8, AX, BOARD.x0 - 6, AX, C.teal, 2, { id: 'veract-out', 'stroke-dasharray': '6 6', 'marker-end': 'url(#ahT)' });

/* the paper's results: every episode a dot, the successful share filled, and no dot marked as a violation */
const gRes = group('veract-results');
box(gRes, CARD.x0, CARD.y0, CARD.x1 - CARD.x0, CARD.y1 - CARD.y0, C.rule);
el(gRes, 'rect', { x: FIELD.x, y: FIELD.y, width: FIELD.w, height: FIELD.h, fill: 'url(#veract-episode)' });
const successful = Math.round(EPISODES * SUCCESS_PCT / 100), fullCols = Math.floor(successful / FIELD.rows);
const successClip = el(el(defs, 'clipPath', { id: 'veract-success-clip' }), 'rect', { x: FIELD.x, y: FIELD.y, width: 0, height: FIELD.h });
const gSuccess = el(gRes, 'g', { 'clip-path': 'url(#veract-success-clip)' });
el(gSuccess, 'rect', { x: FIELD.x, y: FIELD.y, width: fullCols * FIELD.pitch, height: FIELD.h, fill: 'url(#veract-success)' });
el(gSuccess, 'rect', { x: FIELD.x + fullCols * FIELD.pitch, y: FIELD.y, width: FIELD.pitch, height: (successful - fullCols * FIELD.rows) * FIELD.pitch, fill: 'url(#veract-success)' });
label(gRes, CARD.x0, CARD.y0 - 18, `${EPISODES.toLocaleString('en-GB')} episodes`, C.ink);
el(gRes, 'circle', { cx: CARD.x0 + 9, cy: LEGEND_Y - 10, r: 8, fill: C.teal });
label(gRes, CARD.x0 + 28, LEGEND_Y, `${SUCCESS_PCT}% task success`, C.ink);
const violationText = '0 violations';
const violationRing = el(gRes, 'circle', { cx: CARD.x1 - violationText.length * CH - 19, cy: LEGEND_Y - 10, r: 7, fill: '#fff', stroke: C.rose, 'stroke-width': 2.5 });
label(gRes, CARD.x1, LEGEND_Y, violationText, C.ink, 'end');

/* the moving parts: a proposal and an accepted action, each a disc carrying its direction, and the agent */
const makeToken = (id, fill) => {
  const g = el(svg, 'g', { id });
  const disc = el(g, 'circle', { r: 13, fill, stroke: '#fff', 'stroke-width': 2 });
  return { g, disc, arrow: arrow(g, 7, '#fff', 2.5) };
};
const proposal = makeToken('veract-proposal', C.violet), action = makeToken('veract-action', C.teal);
const agent = el(svg, 'g', { id: 'veract-agent' });
const halo = el(agent, 'circle', { r: 19, fill: C.cobalt, opacity: .14 });
const disc = el(agent, 'circle', { r: 11, fill: C.cobalt, stroke: '#fff', 'stroke-width': 3 });
const broken = cross(agent, [0, 0], 4.5, 3, '#fff');   // shown on the agent once it has violated a rule
const at = p => `translate(${p[0]},${p[1]})`;

/* ---------- the shot ---------- */
const DIRECT = [[MODEL.x + MODEL.w, AX], [BOARD.x0, AX]];
const DOWN = [[LANE.down, mBottom], [LANE.down, sTop]];
const UP = [[LANE.up, sTop], [LANE.up, mBottom]];
const OUT = [[SOLVER.x + SOLVER.w, AX], [BOARD.x0, AX]];
const heading = m => `rotate(${Math.atan2(m.to[1] - m.from[1], m.to[0] - m.from[0]) * 180 / Math.PI})`;

function setup({ tl }) {
  tl.set(['#veract-model', proposed, direct, '#veract-solver', barrier, wireDown, wireUp, wireOut, '#veract-results', broken, proposal.g, action.g, miniCross, ...candidates, ...moves.map(m => m.candRing)], { opacity: 0 }, 0)
    .set(['#veract-grid', '#veract-try', '#veract-path', agent], { opacity: 1 }, 0)
    .set('#veract-model', { y: 0 }, 0)
    .set('#veract-solver', { y: 24 }, 0)
    .set(barrier, { scaleY: 0, svgOrigin: `${SOLVER.x + SOLVER.w + SHADOW + 4} ${AX}` }, 0)
    .set(successClip, { attr: { width: 0 } }, 0)
    .set([...tries, ...moves].flatMap(m => [m.seg, m.miniSeg]).filter(Boolean), { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(candidates, { color: C.violet }, 0)
    .set(zone, { attr: { 'stroke-width': 2 } }, 0)
    .set(miniZone, { attr: { 'stroke-width': 1.5 } }, 0)
    .set(proposed, { attr: { transform: 'rotate(0)' } }, 0)
    .set(agent, { attr: { transform: at(pt(...START)) } }, 0)
    .set([disc, halo], { attr: { fill: C.cobalt } }, 0)
    .set(miniAgent, { attr: { transform: at(mpt(...START)) } }, 0);
  for (const m of moves) tl.set(m.candLine, { attr: { x2: mpt(...m.from)[0], y2: mpt(...m.from)[1] } }, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  const propose = (t, move) => tl.to(proposed, { opacity: 1, attr: { transform: heading(move) }, duration: .25, ease: 'power2.out' }, t);
  /* a token appears at the first point carrying the move's direction and glides to the second; returns its arrival */
  const send = (t, token, move, [from, to], dur, fill) => {
    tl.set(token.arrow, { attr: { transform: heading(move) } }, t)
      .set(token.disc, { attr: { fill } }, t)
      .set(token.g, { opacity: 1, attr: { transform: at(from) } }, t)
      .to(token.g, { attr: { transform: at(to) }, duration: dur, ease: 'power1.inOut' }, t);
    return t + dur;
  };
  /* the action runs: its token is spent and the agent takes the step */
  const run = (t, token, move) => {
    tl.to(token.g, { opacity: 0, duration: .15 }, t)
      .to(agent, { attr: { transform: at(pt(...move.to)) }, duration: .3, ease: 'power2.inOut' }, t);
    draw(t, move.seg, .3);
    return t + .3;
  };
  /* a proposal drops into the solver and is drawn on its copy of the board; returns when the verdict is due */
  const submit = (t, move, pace) => {
    const top = send(t, proposal, move, DOWN, .25 * pace, C.violet), [x2, y2] = mpt(...move.to);
    tl.to(proposal.g, { opacity: 0, duration: .12 }, top)
      .set(move.cand, { opacity: 1 }, top)
      .to(move.candLine, { attr: { x2, y2 }, duration: .22 * pace, ease: 'power2.out' }, top)
      .to(move.candRing, { opacity: 1, duration: .1 }, top + .22 * pace - .1);
    return top + .42 * pace;
  };
  /* an accepted candidate advances the solver's copy of the board and leaves as an action; returns when the action runs */
  const ACCEPT = .12;                               // the candidate turns teal before the solver is free for the next proposal
  const accept = (t, move, pace) => {
    tl.to(move.cand, { color: C.teal, duration: ACCEPT }, t)
      .to(move.cand, { opacity: 0, duration: .2 }, t + ACCEPT)
      .to(miniAgent, { attr: { transform: at(mpt(...move.to)) }, duration: .25, ease: 'power2.inOut' }, t + ACCEPT);
    draw(t + ACCEPT, move.miniSeg, .25);
    return run(send(t + ACCEPT, action, move, OUT, .22 * pace, C.teal), action, move);
  };

  beat('An agent must reach the goal without entering the restricted area.', t => {
    tl.to(zone, { attr: { 'stroke-width': 4 }, duration: .3, yoyo: true, repeat: 1 }, t + .8)
      .to(goalRing, { attr: { r: 21 }, duration: .3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t + 1.5);
    return 2.1;
  });

  beat('A language model proposes each action, and the action runs.', t => {
    cam(t, FRAMES.unchecked, 1.4);
    enter(t + 1.2, ['#veract-model', direct], .5);
    propose(t + 1.8, tries[0]);
    const end = run(send(t + 2.1, proposal, tries[0], DIRECT, .5, C.violet), proposal, tries[0]);
    return end - t;
  });

  beat('Unchecked, the next proposal enters the restricted area and violates a rule.', t => {
    const end = run(send(t + .3, proposal, tries[1], DIRECT, .5, C.violet), proposal, tries[1]);
    tl.to(broken, { opacity: 1, duration: .3 }, end)
      .to([disc, halo], { attr: { fill: C.rose }, duration: .3 }, end)
      .to(zone, { attr: { 'stroke-width': 4 }, duration: .25, yoyo: true, repeat: 3 }, end);
    return end + 1.0 - t;
  });

  beat('VerAct places a Z3 solver between each proposal and its execution.', t => {
    leave(t, [broken, direct, proposed]);
    tl.to(tries.map(m => m.seg).reverse(), { attr: { 'stroke-dashoffset': 1 }, duration: .3, stagger: .25, ease: 'power1.in' }, t)
      .to(agent, { attr: { transform: at(pt(...START)) }, duration: .8, ease: 'power2.inOut' }, t)
      .to([disc, halo], { attr: { fill: C.cobalt }, duration: .3 }, t);
    cam(t + .3, FRAMES.checked, 1.4);
    tl.to('#veract-model', { y: -LIFT, duration: 1.0, ease: 'expo.inOut' }, t + .5);
    enter(t + 1.4, '#veract-solver', .8, { y: 0 });
    enter(t + 2.0, [wireDown, wireOut], .5);
    return 2.5;
  });

  beat('Each proposed action is checked against the rules before it runs.', t => {
    propose(t + .2, moves[0]);
    const ran = accept(submit(t + .6, moves[0], 1.6) + .3, moves[0], 1.6);
    return ran + .2 - t;
  });

  hold();
  beat('A refused action is returned to the model, which proposes another.', t => {
    const m = refusedMove, next = moves[moves.indexOf(m) + 1];
    const verdict = submit(t + .3, m, 1.6);
    tl.to(m.cand, { color: C.rose, duration: .15 }, verdict)
      .to(miniCross, { opacity: 1, duration: .15 }, verdict)
      .to(miniZone, { attr: { 'stroke-width': 3.5 }, duration: .2, yoyo: true, repeat: 1 }, verdict)
      .to(barrier, { opacity: 1, scaleY: 1, duration: .35, ease: 'back.out(2)' }, verdict);
    enter(verdict + .3, wireUp, .3);
    const home = send(verdict + .6, proposal, m, UP, .4, C.rose);
    tl.to(proposal.g, { opacity: 0, duration: .15 }, home)
      .to(proposed, { attr: { transform: heading(next) }, duration: .4, ease: 'back.out(1.6)' }, home + .3);
    return home + .7 - t;
  });

  beat('Only valid actions run, and the agent reaches the goal.', t => {
    leave(t, [refusedMove.cand, miniCross, wireUp]);
    tl.to(barrier, { scaleY: 0, opacity: 0, duration: .25 }, t);
    const rest = moves.slice(moves.indexOf(refusedMove) + 1);
    let s = t + .25, ran = s;
    rest.forEach((m, k) => {
      const pace = Math.max(.9, 1.3 - .15 * k);   // the first check is slow enough to follow, the rest settle into a rhythm
      propose(s, m);
      const verdict = submit(s + .05, m, pace);
      ran = accept(verdict, m, pace);
      s = verdict + ACCEPT;
    });
    tl.to(halo, { attr: { r: 30 }, duration: .3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, ran)
      .to(goalRing, { attr: { r: 21 }, duration: .3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, ran);
    return ran + .6 - t;
  });

  beat('Across 1,080 episodes and four frontier models: 80.1% task success, zero violations.', t => {
    cam(t, FRAMES.results, 1.4);
    enter(t + .7, '#veract-results', .6);
    tl.to(successClip, { attr: { width: (fullCols + 1) * FIELD.pitch }, duration: 1.5, ease: 'power2.inOut' }, t + 1.3)
      .to(violationRing, { attr: { r: 11 }, duration: .3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t + 2.9);
    return 3.5;
  });

  beat('', t => {
    leave(t, ['#veract-results', '#veract-model', '#veract-solver', wireDown, wireOut, '#veract-path']);
    tl.set(agent, { attr: { transform: at(pt(...START)) } }, t + .3);
    cam(t + .2, FRAMES.task, 1.6);
    return 2.0;
  });
}

  return Film.run({ svg, sub, open: FRAMES.task, setup, shots });
}
