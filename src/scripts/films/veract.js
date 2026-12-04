import * as Film from './runtime.js';
import { CH, PANEL as P, BODY, line, label, chip, chipRow, rowWidth, polyline, placePanel, stagePanels } from './kit.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Eight stage panels in two rows, and each row is one layer of the architecture. The top row is the neural layer:
   the observation, the language model that proposes, and what happens when a language model also verifies. The
   bottom row is the symbolic layer: the constraint as a Z3 formula, the solver's check, execution and the results.
   A candidate drops from the proposer to the solver under it, and an unsat core rises back. A close shot holds one
   panel; the gaps are wider than the margins a close shot leaves around its panel. */
const GAP_X = 200, GAP_Y = 140;
const Y1 = 0, Y2 = P.h + GAP_Y;                               // row centres
const COLX = [0, 1, 2, 3].map(k => k * (P.w + GAP_X));
const RIGHT = COLX[3] + P.w;
const BIG = 128;                                              // overview type: the layer titles
const BAND = 44;                                              // margin of a layer's outline around its row
const TITLE = { top: Y1 - P.h / 2 - 110, bot: Y2 + P.h / 2 + 200 };
const BW = BODY.w;
const BOLD = { 'font-weight': 600 };

const STAGES = [
  { n: '01', name: 'state and constraints', spec: 'history and one limit', col: 0, y: Y1, c: C.violet },
  { n: '02', name: 'LLM proposer', spec: 'Layer 1, neural', col: 1, y: Y1, c: C.violet },
  { n: '03', name: 'constraint encoding', spec: 'one Bool per action', col: 0, y: Y2, c: C.teal },
  { n: '04', name: 'Z3 verifier', spec: 'Layer 2, symbolic', col: 1, y: Y2, c: C.teal },
  { n: '05', name: 'execution', spec: 'only after sat', col: 2, y: Y2, c: C.teal },
  { n: '06', name: 'LLM-Check', spec: 'an LLM as verifier', col: 2, y: Y1, c: C.violet },
  { n: '07', name: 'failure modes', spec: 'of LLM verification', col: 3, y: Y1, c: C.violet },
  { n: '08', name: 'results', spec: '28,080 episodes', col: 3, y: Y2, c: C.teal },
].map(s => placePanel(Object.assign(s, { x: COLX[s.col] })));

const FRAMES = { over: frame(-BAND, TITLE.top - BIG, RIGHT + BAND, TITLE.bot + 20, 40, BIG) };
STAGES.forEach((s, k) => { FRAMES[k] = frame(s.x - 16, s.top - 16, s.x + P.w + 16, s.top + P.h + 16, 16); });
const [, , closeW, closeH] = FRAMES[0].split(' ').map(Number);
if ((closeW - P.w) / 2 >= GAP_X) throw new Error('VerAct close shot reaches the neighbouring panel');
if ((closeH - P.h) / 2 >= BAND) throw new Error('VerAct close shot reaches the outline of its layer');

/* ---------- the quantities the paper states ---------- */
/* the encoding example: three transfer actions under a cumulative daily limit */
const ACTIONS = [
  { name: 'Transfer_5k', v: 'v_5k', cost: 5000 },
  { name: 'Transfer_8k', v: 'v_8k', cost: 8000 },
  { name: 'Transfer_3k', v: 'v_3k', cost: 3000 },
];
const LIMIT = 15000;
const CORE = 'numerical_limit';
const K = 5, R = 5;                                           // candidates per step and retry rounds
const [DONE, FIRST, SECOND] = ACTIONS;                        // in history, then proposed in this order
if (DONE.cost + FIRST.cost > LIMIT) throw new Error('VerAct first proposal must be satisfiable');
if (DONE.cost + FIRST.cost + SECOND.cost <= LIMIT) throw new Error('VerAct second proposal must be unsatisfiable');
/* the arithmetic error an LLM verifier made: a transfer rejected although the total stays under the limit */
const CASE = { done: 12000, proposed: 3000, limit: 23333 };
if (CASE.done + CASE.proposed > CASE.limit) throw new Error('VerAct arithmetic case must be within its limit');
const SUCCESS = { veract: 80.1, react: 72.9, llmCheck: 42.7 };   // task success, percent, averaged over four LLMs
const VIOLATIONS = { veract: 0, react: 14.9 };
const FALSE_NEGATIVES = 3770;
const MODES = [['temporal confusion', 62.9], ['arithmetic errors', 33.5]];
const money = n => `$${n.toLocaleString('en-US')}`;

const { group } = Film.stage(svg);

/* ---------- the overview: each row outlined and titled as a layer ---------- */
const gTitles = group('veract-titles');
for (const [y, color] of [[Y1, C.violet], [Y2, C.teal]]) el(gTitles, 'rect', { x: -BAND, y: y - P.h / 2 - BAND, width: RIGHT + 2 * BAND, height: P.h + 2 * BAND, rx: 8, fill: color, 'fill-opacity': .06, stroke: color, 'stroke-width': 4, 'stroke-dasharray': '18 14' });
label(gTitles, -BAND, TITLE.top, 'Layer 1: neural proposal', C.violet, 'start', BIG, BOLD);
label(gTitles, RIGHT + BAND, TITLE.bot, 'Layer 2: symbolic verification', C.teal, 'end', BIG, BOLD);

/* ---------- connectors between panels ---------- */
const gWires = group('veract-wires');
gWires.dataset.bleed = '';
const MARK = { [C.violet]: 'ahV', [C.teal]: 'ahT', [C.rose]: 'ahR' };
const wire = (pts, color, extra = {}) => {
  el(gWires, 'path', Object.assign({ d: 'M' + pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linejoin': 'round', 'marker-end': `url(#${MARK[color]})` }, extra));
  return polyline(pts);
};
const across = (col, y, color, extra) => wire([[COLX[col] + P.w, y], [COLX[col + 1], y]], color, extra);
const MID = [0, 1].map(k => COLX[k] + P.w / 2), PORT = 90, TOP_EDGE = Y1 + P.h / 2, BOT_EDGE = Y2 - P.h / 2;
const WIRES = {
  observation: across(0, Y1, C.violet),
  constraints: wire([[MID[0], TOP_EDGE], [MID[0], BOT_EDGE]], C.teal),
  formula: across(0, Y2, C.teal),
  candidate: wire([[MID[1] - PORT, TOP_EDGE], [MID[1] - PORT, BOT_EDGE]], C.violet),
  core: wire([[MID[1] + PORT, BOT_EDGE], [MID[1] + PORT, TOP_EDGE]], C.rose),
  sat: across(1, Y2, C.teal),
  outcome: across(2, Y2, C.teal),
  alternative: across(1, Y1, C.violet, { 'stroke-dasharray': '10 8' }),   // an LLM verifier is the alternative VerAct replaces
  errors: across(2, Y1, C.violet),
};

const panels = stagePanels(group, 'veract', STAGES);
const [s1, s2, s3, s4, s5, s6, s7, s8] = STAGES;
const [p1, p2, p3, p4, p5, p6, p7, p8] = panels;
const rowText = (parent, s, y, left, right, fillL, fillR, extra = {}) => [label(parent, s.bx, y, left, fillL), label(parent, s.bx + BW, y, right, fillR, 'end', FS, extra)];
const rule = (p, s, y, color = C.rule) => line(p.body, s.bx, y, s.bx + BW, y, color, 1.5);

/* a bar on a track of width w */
const meter = (parent, x, y, w, h, color) => {
  el(parent, 'rect', { x, y, width: w, height: h, fill: C.pale, stroke: C.rule, 'stroke-width': 1 });
  return el(parent, 'rect', { x, y, width: 0, height: h, fill: color });
};
/* a running total against a limit: the track spans SPAN times the limit, a tick marks the limit, and the bar turns
   rose once the total passes it */
const SPAN = 4 / 3, GAUGE_H = 24;
const gauge = (p, s, y, limit) => {
  const bar = meter(p.body, s.bx, y, BW, GAUGE_H, C.teal), tick = s.bx + BW / SPAN;
  line(p.body, tick, y - 10, tick, y + GAUGE_H + 10, C.rose, 3);
  return total => { bar.setAttribute('width', BW * total / (limit * SPAN)); bar.setAttribute('fill', total <= limit ? C.teal : C.rose); };
};
/* a name and a percentage over a bar that spans the panel at 100% */
const barRow = (txt, body, s, y, name, color) => {
  label(txt, s.bx, y, name, C.ink);
  const value = label(txt, s.bx + BW, y, '', color, 'end', FS, BOLD), bar = meter(body, s.bx, y + 12, BW, 12, color);
  return pct => { bar.setAttribute('width', BW * pct / 100); value.textContent = `${pct.toFixed(1)}%`; };
};
/* a verdict: a filled chip whose right edge is the panel's right edge */
const verdictRight = (parent, s, y, text, color) => chip(parent, s.bx + BW - rowWidth([text]), y, text, color, true);

/* ---------- 01 state and constraints: the history, the available actions with their costs, the limit ---------- */
rowText(p1.txt, s1, s1.by + 34, 'history', DONE.name, C.grey, C.ink, BOLD);
rule(p1, s1, s1.by + 56);
rowText(p1.txt, s1, s1.by + 100, 'available', 'cost', C.grey, C.grey);
const available = [FIRST, SECOND].map((a, k) => { const g = el(p1.txt, 'g', {}); rowText(g, s1, s1.by + 144 + 44 * k, a.name, money(a.cost), C.ink, C.ink); return g; });
rule(p1, s1, s1.by + 210);
const limitRow = el(p1.txt, 'g', {});
rowText(limitRow, s1, s1.by + 254, 'daily transfers', `≤ ${money(LIMIT)}`, C.ink, C.rose, BOLD);
const gauge1 = gauge(p1, s1, s1.by + 274, LIMIT);
const [, total1] = rowText(p1.txt, s1, s1.by + 348, 'transferred', '', C.grey, C.ink, BOLD);

/* ---------- 02 LLM proposer: a schematic network, the K candidate slots, the first candidate, the feedback ---------- */
const NET = { cols: [3, 5, 5, 3], h: 100, inset: 36, r: 7 };
const netAt = (c, i) => [s2.bx + NET.inset + c * (BW - 2 * NET.inset) / (NET.cols.length - 1), s2.by + 4 + (i + .5) * NET.h / NET.cols[c]];
NET.cols.slice(1).forEach((n, c) => { for (let i = 0; i < NET.cols[c]; i++) for (let j = 0; j < n; j++) line(p2.body, ...netAt(c, i), ...netAt(c + 1, j), C.rule, 1); });
const netCols = NET.cols.map((n, c) => Array.from({ length: n }, (_, i) => { const [cx, cy] = netAt(c, i); return el(p2.body, 'circle', { cx, cy, r: NET.r, fill: '#fff', stroke: C.violet, 'stroke-width': 2 }); }));
rowText(p2.txt, s2, s2.by + 142, 'candidates', `k = ${K}`, C.grey, C.ink);
const slots = chipRow(p2.txt, s2.bx, s2.by + 194, Array.from({ length: K }, (_, i) => `a${i + 1}`), C.violet);
const [slotBox, slotText] = slots[0].g.children;
const A1_Y = s2.by + 252, NAME_X = s2.bx + 3 * CH;
label(p2.txt, s2.bx, A1_Y, 'a1', C.violet, 'start', FS, BOLD);
const typed = name => [...name].map((ch, i) => label(p2.txt, NAME_X + i * CH, A1_Y, ch, C.ink));
const nameFirst = typed(FIRST.name), nameSecond = typed(SECOND.name);
const strike = line(p2.body, NAME_X - 4, A1_Y - 10, NAME_X + SECOND.name.length * CH + 4, A1_Y - 10, C.rose, 3, { pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const unsat2 = verdictRight(p2.txt, s2, A1_Y - 2, 'unsat', C.rose).g;
rule(p2, s2, s2.by + 274);
const coreRow = el(p2.txt, 'g', {});
rowText(coreRow, s2, s2.by + 314, 'core', CORE, C.grey, C.rose, BOLD);
label(p2.txt, s2.bx, s2.by + 356, 'retry round', C.grey);
const rounds = [1, 2].map(i => label(p2.txt, s2.bx + BW, s2.by + 356, `${i} of ${R}`, C.ink, 'end'));
if (NAME_X + SECOND.name.length * CH + rowWidth(['unsat']) > s2.bx + BW) throw new Error('VerAct candidate line is wider than its panel');

/* ---------- 03 constraint encoding: the limit in words, then as a Z3 formula over one Bool per action ---------- */
const WORDS = `daily transfers ≤ ${money(LIMIT)}`, ASSERT = `solver.add(cost <= ${LIMIT})`;
label(p3.txt, s3.bx, s3.by + 34, WORDS, C.ink);
const encArrow = el(p3.body, 'path', { d: `M${s3.bx + BW / 2},${s3.by + 48} V${s3.by + 76}`, stroke: C.teal, 'stroke-width': 2, 'marker-end': 'url(#ahT)' });
const gVars = el(p3.txt, 'g', {});
const varChips = chipRow(gVars, s3.bx, s3.by + 118, ACTIONS.map(a => a.v), C.teal).map(c => c.g);
const boolTag = label(p3.txt, s3.bx + BW, s3.by + 120, 'Bool', C.grey, 'end');
const HEAD = 'cost = If(', V_X = s3.bx + HEAD.length * CH;
const terms = ACTIONS.map((a, k) => {
  const head = k ? '+ If(' : HEAD;
  const text = label(p3.txt, V_X - head.length * CH, s3.by + 174 + 44 * k, head, C.ink);
  el(text, 'tspan', Object.assign({ fill: C.teal }, BOLD), a.v);
  el(text, 'tspan', {}, `, ${a.cost}, 0)`);
  return text;
});
rule(p3, s3, s3.by + 284, C.ink);
const assertion = label(p3.txt, s3.bx, s3.by + 328, ASSERT, C.teal, 'start', FS, BOLD);
for (const text of [WORDS, ASSERT, `${HEAD}${DONE.v}, ${FIRST.cost}, 0)`]) if (text.length * CH > BW) throw new Error(`VerAct encoding line "${text}" is wider than its panel`);

/* ---------- 04 Z3 verifier: the candidate's state grounded, the cost summed, sat or unsat ---------- */
const V_Y = k => s4.by + 36 + 44 * k;
const flash = ACTIONS.map((_, k) => el(p4.body, 'rect', { x: s4.bx - 8, y: V_Y(k) - 31, width: BW + 16, height: 42, rx: 3, fill: '#E4DAF3' }));
const vRows = ACTIONS.map((a, k) => {
  label(p4.txt, s4.bx, V_Y(k), a.v, C.teal, 'start', FS, BOLD);
  label(p4.txt, s4.bx + 5 * CH, V_Y(k), '=', C.ink);
  return { value: label(p4.txt, s4.bx + 7 * CH, V_Y(k), '', C.ink), term: label(p4.txt, s4.bx + BW, V_Y(k), '', C.ink, 'end') };
});
rule(p4, s4, s4.by + 146, C.ink);
const [, cost4] = rowText(p4.txt, s4, s4.by + 190, 'cost', '', C.ink, C.ink, BOLD);
const gauge4 = gauge(p4, s4, s4.by + 212, LIMIT);
const VERDICT_Y = s4.by + 300;
const sat4 = el(p4.txt, 'g', {}), unsat4 = el(p4.txt, 'g', {});
chip(sat4, s4.bx, VERDICT_Y, 'sat', C.teal, true);
label(sat4, s4.bx + BW, VERDICT_Y + 2, 'executed', C.teal, 'end', FS, BOLD);
chip(unsat4, s4.bx, VERDICT_Y, 'unsat', C.rose, true);
label(unsat4, s4.bx + BW, VERDICT_Y + 2, 'not executed', C.rose, 'end', FS, BOLD);
rowText(unsat4, s4, s4.by + 352, 'core', CORE, C.grey, C.rose, BOLD);

/* ---------- 05 execution: the history grows by the action the solver found satisfiable ---------- */
const H_Y = k => s5.by + 84 + 52 * k;
rowText(p5.txt, s5, s5.by + 34, 'history', 'total', C.grey, C.grey);
chip(p5.txt, s5.bx, H_Y(0), DONE.name, C.teal);
label(p5.txt, s5.bx + BW, H_Y(0) + 2, money(DONE.cost), C.ink, 'end');
const executed = el(p5.txt, 'g', {});
chip(executed, s5.bx, H_Y(1), FIRST.name, C.teal, true);
const total5 = label(executed, s5.bx + BW, H_Y(1) + 2, '', C.ink, 'end', FS, BOLD);
el(p5.body, 'rect', { x: s5.bx, y: H_Y(2) - 30, width: rowWidth([SECOND.name]), height: 44, rx: 3, fill: 'none', stroke: C.rule, 'stroke-width': 2, 'stroke-dasharray': '6 6' });
rule(p5, s5, s5.by + 214);
const gauge5 = gauge(p5, s5, s5.by + 234, LIMIT);
rowText(p5.txt, s5, s5.by + 312, 'daily transfers', `≤ ${money(LIMIT)}`, C.ink, C.rose, BOLD);
rowText(p5.txt, s5, s5.by + 356, 'violations', '0', C.ink, C.teal, BOLD);

/* ---------- 06 LLM-Check: the same kind of check by a language model, on the paper's arithmetic case ---------- */
rowText(p6.txt, s6, s6.by + 34, 'transferred', money(CASE.done), C.grey, C.ink);
rowText(p6.txt, s6, s6.by + 76, 'proposed', `+ ${money(CASE.proposed)}`, C.grey, C.ink);
rule(p6, s6, s6.by + 94, C.ink);
const [, total6] = rowText(p6.txt, s6, s6.by + 136, 'total', '', C.ink, C.ink, BOLD);
const gauge6 = gauge(p6, s6, s6.by + 156, CASE.limit);
rowText(p6.txt, s6, s6.by + 228, 'daily limit', money(CASE.limit), C.ink, C.rose, BOLD);
rule(p6, s6, s6.by + 246);
const llmVerdict = el(p6.txt, 'g', {}), z3Verdict = el(p6.txt, 'g', {});
label(llmVerdict, s6.bx, s6.by + 294, 'LLM-Check', C.violet, 'start', FS, BOLD);
verdictRight(llmVerdict, s6, s6.by + 292, 'rejects', C.rose);
label(z3Verdict, s6.bx, s6.by + 346, 'Z3', C.teal, 'start', FS, BOLD);
verdictRight(z3Verdict, s6, s6.by + 344, 'sat', C.teal);

/* ---------- 07 failure modes: task success with an LLM verifier added, and the causes of its false negatives ---------- */
label(p7.txt, s7.bx, s7.by + 30, 'task success', C.grey);
barRow(p7.txt, p7.body, s7, s7.by + 74, 'ReAct', C.ink)(SUCCESS.react);
const checked7 = barRow(p7.txt, p7.body, s7, s7.by + 140, 'ReAct + LLM-Check', C.rose);
rule(p7, s7, s7.by + 182);
const [, falseNegatives7] = rowText(p7.txt, s7, s7.by + 222, 'false negatives', '', C.grey, C.ink, BOLD);
const modesTxt = el(p7.txt, 'g', {}), modesBody = el(p7.body, 'g', {});
const modes7 = MODES.map(([name], k) => barRow(modesTxt, modesBody, s7, s7.by + 266 + 66 * k, name, C.violet));

/* ---------- 08 results: task success and violation rate, averaged over the four LLMs ---------- */
const ROW8 = 56;
rowText(p8.txt, s8, s8.by + 30, 'task success', '4 LLMs', C.grey, C.grey);
const success8 = [['VerAct', SUCCESS.veract, C.teal], ['ReAct', SUCCESS.react, C.ink], ['ReAct + LLM-Check', SUCCESS.llmCheck, C.rose]]
  .map(([name, pct, color], k) => ({ pct, set: barRow(p8.txt, p8.body, s8, s8.by + 76 + ROW8 * k, name, color) }));
rule(p8, s8, s8.by + 232);
const violations8 = [['VerAct violations', VIOLATIONS.veract, C.teal], ['ReAct violations', VIOLATIONS.react, C.rose]]
  .map(([name, pct, color], k) => ({ pct, set: barRow(p8.txt, p8.body, s8, s8.by + 276 + ROW8 * k, name, color) }));

/* ---------- one state drives every count, bar and Boolean ---------- */
/* history: the share of the first transfer counted in panel 01; first, second: how far each proposal is grounded
   in the verifier; executed: the first proposal added to the history; llm: the arithmetic case summed;
   drop: success falling from ReAct to ReAct with LLM-Check as its false negatives are counted; modes, results:
   the bars of panels 07 and 08 */
const S = { history: 0, first: 0, second: 0, executed: 0, llm: 0, drop: 0, modes: 0, results: 0 };
function render() {
  const transferred = Math.round(DONE.cost * S.history);
  gauge1(transferred); total1.textContent = money(transferred);

  let cost = 0;
  [1, S.first, S.second].forEach((g, k) => {
    const term = Math.round(ACTIONS[k].cost * g);
    cost += term;
    vRows[k].value.textContent = g > 0 ? 'True' : 'False';
    vRows[k].value.setAttribute('fill', g > 0 ? C.teal : C.grey);
    vRows[k].term.textContent = String(term);
  });
  cost4.textContent = `${cost} ${cost <= LIMIT ? '≤' : '>'} ${LIMIT}`;
  cost4.setAttribute('fill', cost <= LIMIT ? C.ink : C.rose);
  gauge4(cost);

  const total = DONE.cost + Math.round(FIRST.cost * S.executed);
  gauge5(total); total5.textContent = money(total);

  const sum = CASE.done + Math.round(CASE.proposed * S.llm);
  gauge6(sum); total6.textContent = money(sum);

  checked7(SUCCESS.react - (SUCCESS.react - SUCCESS.llmCheck) * S.drop);
  falseNegatives7.textContent = Math.round(FALSE_NEGATIVES * S.drop).toLocaleString('en-US');
  MODES.forEach(([, pct], k) => modes7[k](pct * S.modes));
  for (const row of [...success8, ...violations8]) row.set(row.pct * S.results);
}
render();

/* packets carry a value along a wire between panels; two can travel at once */
const packets = [0, 1].map(k => { const g = el(svg, 'g', { id: `veract-packet-${k}` }); el(g, 'circle', { r: 11, fill: '#fff', stroke: 'currentColor', 'stroke-width': 3 }); el(g, 'circle', { r: 4.5, fill: 'currentColor' }); return g; });

const allTxt = panels.map(p => p.txt), allBody = panels.map(p => p.body), balloons = panels.map(p => p.balloon);
const staged = [...available, limitRow, ...nameFirst, ...nameSecond, unsat2, coreRow, rounds[1], encArrow, ...varChips, boolTag, ...terms, assertion, ...flash, sat4, unsat4, executed, llmVerdict, z3Verdict, modesTxt, modesBody];

/* ---------- the shot ---------- */
function setup({ tl }) {
  tl.set([...allBody, ...allTxt, ...packets, ...staged], { opacity: 0 }, 0)
    .set([gTitles, ...balloons, rounds[0]], { opacity: 1 }, 0)
    .set([gWires, ...panels.map(p => p.g)], { opacity: 0 }, 0)
    .set(netCols.flat(), { attr: { fill: '#fff' } }, 0)
    .set(slotBox, { attr: { fill: '#fff' } }, 0)
    .set(slotText, { attr: { fill: C.violet } }, 0)
    .set(strike, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(S, { history: 0, first: 0, second: 0, executed: 0, llm: 0, drop: 0, modes: 0, results: 0, onComplete: render }, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  const MOVE = 1.2;
  /* a packet travels a wire; returns when it arrives */
  const send = (t, w, color, dur = .9, packet = packets[0]) => {
    const pos = { u: 0 }, place = () => { const [x, y] = w.at(pos.u); packet.setAttribute('transform', `translate(${x},${y})`); };
    tl.set(packet, { opacity: 1, color }, t)
      .fromTo(pos, { u: 0 }, { u: 1, duration: dur, ease: 'power1.inOut', onUpdate: place, onStart: place, immediateRender: false }, t)
      .set(packet, { opacity: 0 }, t + dur);
    return t + dur;
  };
  /* into a close shot of panel k: balloon off, text and drawings on */
  const open = (t, k) => { leave(t, balloons[k]); enter(t + .5, [allBody[k], allTxt[k]], .5); };
  const count = (t, vars, dur = 1.1) => tl.to(S, Object.assign({ duration: dur, ease: 'power2.inOut', onUpdate: render }, vars), t);
  const reveal = (t, targets, each = .3) => tl.fromTo(targets, { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: .35, stagger: each, ease: 'expo.out', immediateRender: false }, t);
  /* the network's layers light in order while the model proposes */
  const propose = t => netCols.forEach((col, c) => tl.to(col, { attr: { fill: C.violet }, duration: .16, yoyo: true, repeat: 1 }, t + c * .16));
  const ground = (t, k) => tl.to(flash[k], { opacity: 1, duration: .2, yoyo: true, repeat: 1, repeatDelay: .9 }, t);

  beat('VerAct places a Z3 solver between each proposal and its execution.', t => {
    tl.fromTo(panels.map(p => p.g), { opacity: 0 }, { opacity: 1, duration: .5, stagger: .12, ease: 'expo.out', immediateRender: false }, t + .2);
    tl.fromTo(gWires, { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power1.out', immediateRender: false }, t + 1.0);
    return 2.2;
  });

  beat('An agent must reach its goal while every action satisfies the task\'s constraints.', t => {
    leave(t, [gTitles, ...balloons]);
    const ZOOM = 1.4;
    cam(t, FRAMES[0], ZOOM);
    // panel text is sized for close shots, so it enters once the camera has closed in
    enter(t + ZOOM, [allBody[0], allTxt[0]], .5);
    reveal(t + ZOOM + .4, available);
    enter(t + ZOOM + 1.2, limitRow, .4);
    count(t + ZOOM + 1.5, { history: 1 });
    return ZOOM + 2.7;
  });

  beat('A language model proposes up to five candidate actions, in order of preference.', t => {
    const arrive = send(t, WIRES.observation, C.violet);
    cam(t, FRAMES[1], MOVE);
    open(t + .4, 1);
    propose(arrive + .4);
    tl.to(slotBox, { attr: { fill: C.violet }, duration: .25 }, arrive + 1.3)
      .to(slotText, { attr: { fill: '#fff' }, duration: .25 }, arrive + 1.3)
      .to(nameFirst, { opacity: 1, duration: .05, stagger: .06 }, arrive + 1.5);
    return arrive + 1.5 + nameFirst.length * .06 + .3 - t;
  });

  beat('Each constraint is encoded as a Z3 formula over one Boolean variable per action.', t => {
    const arrive = send(t, WIRES.constraints, C.teal);
    cam(t, FRAMES[2], MOVE);
    open(t + .4, 2);
    enter(arrive + .3, encArrow, .3);
    reveal(arrive + .5, [...varChips, boolTag], .15);
    reveal(arrive + 1.2, terms, .45);
    enter(arrive + 2.7, assertion, .4);
    return arrive + 3.1 - t;
  });

  beat('Each proposed action is checked against the rules before it runs.', t => {
    const arrive = send(t, WIRES.formula, C.teal);
    send(t, WIRES.candidate, C.violet, .9, packets[1]);
    cam(t, FRAMES[3], MOVE);
    open(t + .4, 3);
    ground(arrive + .4, 1);
    count(arrive + .5, { first: 1 });
    enter(arrive + 1.8, sat4, .4);
    return arrive + 2.2 - t;
  });

  beat('The solver returns sat, and only then is the action executed.', t => {
    const arrive = send(t, WIRES.sat, C.teal);
    cam(t, FRAMES[4], MOVE);
    open(t + .4, 4);
    tl.fromTo(executed, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: .5, ease: 'expo.out', immediateRender: false }, arrive + .2);
    count(arrive + .5, { executed: 1 });
    return arrive + 1.8 - t;
  });

  beat('The next proposal would raise the total past the limit, so the solver returns unsat.', t => {
    leave(t, sat4);
    tl.set(nameFirst, { opacity: 0 }, t + .4).set(nameSecond, { opacity: 1 }, t + .4);
    const arrive = send(t + .3, WIRES.candidate, C.violet);
    cam(t, FRAMES[3], MOVE);
    ground(arrive + .3, 2);
    count(arrive + .4, { second: 1 });
    enter(arrive + 1.7, unsat4, .4);
    return arrive + 2.1 - t;
  });

  hold();
  beat('A refused action is returned to the model, which proposes another.', t => {
    const arrive = send(t, WIRES.core, C.rose);
    cam(t, FRAMES[1], MOVE);
    draw(arrive + .2, strike, .4);
    enter(arrive + .4, unsat2, .4);
    reveal(arrive + .8, coreRow);
    tl.set(rounds[0], { opacity: 0 }, arrive + 1.6).set(rounds[1], { opacity: 1 }, arrive + 1.6);
    propose(arrive + 1.6);
    return arrive + 2.7 - t;
  });

  beat('Asked to verify instead, a language model rejects a transfer that is within its limit.', t => {
    const arrive = send(t, WIRES.alternative, C.violet);
    cam(t, FRAMES[5], MOVE);
    open(t + .4, 5);
    count(arrive + .4, { llm: 1 });
    enter(arrive + 1.7, llmVerdict, .4);
    enter(arrive + 2.4, z3Verdict, .4);
    return arrive + 2.8 - t;
  });

  beat('Adding an LLM verification step to a ReAct agent lowers task success from 72.9% to 42.7%.', t => {
    const arrive = send(t, WIRES.errors, C.violet);
    cam(t, FRAMES[6], MOVE);
    open(t + .4, 6);
    count(arrive + .5, { drop: 1 }, 1.5);
    return arrive + 2.0 - t;
  });

  beat('Of its 3,770 false negatives, 62.9% are temporal confusion and 33.5% are arithmetic errors.', t => {
    enter(t, [modesTxt, modesBody], .4);
    count(t + .3, { modes: 1 }, 1.4);
    return 1.8;
  });

  beat('Across 28,080 episodes and four frontier models: 80.1% task success, zero violations.', t => {
    const arrive = send(t, WIRES.outcome, C.teal);
    cam(t, FRAMES[7], MOVE);
    open(t + .4, 7);
    count(arrive + .3, { results: 1 }, 1.6);
    return arrive + 2.0 - t;
  });

  beat('Every action that runs has passed the solver, whichever model proposed it.', t => {
    // panel text is sized for close shots, so it is gone before the camera pulls back
    leave(t, allTxt);
    cam(t + .3, FRAMES.over, 1.8);
    enter(t + .6, [gTitles, ...balloons], .6);
    return 2.6;
  });

  beat('', t => {
    leave(t, [...allBody, ...panels.map(p => p.g), gWires]);
    return .6;
  });
}

  return Film.run({ svg, sub, open: FRAMES.over, setup, shots });
}
