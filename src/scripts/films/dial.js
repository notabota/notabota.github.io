import * as Film from './runtime.js';
import { CH, PANEL as P, BODY, line, label, polyline, placePanel, stagePanels } from './kit.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Six stage panels in two rows. The top row is the model's forward pass, left to right: the frozen model, its last
   hidden state, and the refusal outcome. The bottom row is the adapter: the control value, the gated product that
   forms the residual, and the bound on that residual. The residual rises from the adapter into the hidden state.
   A close shot holds one panel; the horizontal gap is wider than the margin a close shot leaves beside its panel. */
const GAP_X = 200;
const Y1 = 0, Y2 = 600;                                      // row centres
const COLX = [0, 1, 2].map(k => k * (P.w + GAP_X));
const RIGHT = COLX[2] + P.w;
const LEAD = 200;                                             // length of the wires that enter and leave the top row
const BIG = 96;                                               // overview type: the residual formula and its bound
const CHB = BIG * 0.6;
const TITLE = { top: Y1 - P.h / 2 - 110, bot: Y2 + P.h / 2 + 180 };
const BW = BODY.w;

const STAGES = [
  { n: '01', name: 'frozen model', spec: 'Llama-3.1-8B', col: 0, y: Y1, c: C.violet },
  { n: '02', name: 'control value', spec: 'one scalar, c', col: 0, y: Y2, c: C.cobalt },
  { n: '03', name: 'DIAL adapter', spec: '6 of 4096 coordinates', col: 1, y: Y2, c: C.cobalt },
  { n: '04', name: 'last hidden state', spec: 'to the output layer', col: 1, y: Y1, c: C.violet },
  { n: '05', name: 'refusal', spec: '8 requests by risk', col: 2, y: Y1, c: C.violet },
  { n: '06', name: 'residual bound', spec: 'σ(g_max) = 0.504', col: 2, y: Y2, c: C.cobalt },
].map(s => placePanel(Object.assign(s, { x: COLX[s.col] })));

const FRAMES = { over: frame(-LEAD, TITLE.top - BIG, RIGHT + LEAD, TITLE.bot + 20, 40, BIG) };
STAGES.forEach((s, k) => { FRAMES[k] = frame(s.x - 16, s.top - 16, s.x + P.w + 16, s.top + P.h + 16, 16); });
const margin = (+FRAMES[0].split(' ')[2] - P.w) / 2;
if (margin >= GAP_X) throw new Error('DIAL close shot reaches the neighbouring panel');

/* ---------- the quantities the paper states ---------- */
const T = 5;                                                  // temperature of the saturating control tanh(c/T)
const PARAMS = { base: 8000, lora: 21.0, head: 16.8 };        // millions of parameters, Llama-3.1-8B
const BOUND = 0.504;                                          // sigma(g_max) on Llama-3.1-8B
const FILM = [[1, .04], [5, .13], [10, .26], [100, 2.69], [1000, 26.94], [10000, 269.4]];   // FiLM residual norm against |c|
const FILM_RATIO = 534;                                       // FiLM over DIAL at |c| = 10^4
if ((PARAMS.lora + PARAMS.head).toFixed(1) !== '37.8') throw new Error('DIAL trainable parameters do not sum to 37.8M');

/* six sample coordinates: gate values near the trained 0.5 with the largest equal to the bound, a direction in
   [-1, 1] that is saturated on the largest-gate coordinate, and a hidden state */
const G = [.497, .504, .500, .495, .502, .499];
const U = [.82, -1, .95, -.31, .58, -.88];
const H = [.50, -.45, .30, .70, -.60, .50];
if (Math.max(...G) !== BOUND) throw new Error('DIAL sample gates do not peak at the bound');

/* the control value: q runs linearly to c = 10, then one decade per unit to c = 10^4 */
const Q_LIN = 10, Q_MAX = 13;
const cOf = q => q <= Q_LIN ? q : 10 ** (q - Q_LIN + 1);
const S = { q: 0 };

const { group } = Film.stage(svg);

/* a circle with a centre dot: the elementwise product */
const odot = (p, cx, cy, r, color, w = 2) => { el(p, 'circle', { cx, cy, r, fill: 'none', stroke: color, 'stroke-width': w }); el(p, 'circle', { cx, cy, r: r / 4, fill: color }); };

/* ---------- the overview: the residual formula and its bound ---------- */
const gTitles = group('dial-titles');
const big = (x, y, text, fill, anchor = 'start') => label(gTitles, x, y, text, fill, anchor, BIG, { 'font-weight': 600 });
big(0, TITLE.top, 'δ =', C.orange);
big(4 * CHB, TITLE.top, 'σ(g)', C.rose);
odot(gTitles, 9.5 * CHB, TITLE.top - BIG * .3, BIG * .28, C.ink, 6);
big(11 * CHB, TITLE.top, 'tanh(c/T)', C.cobalt);
odot(gTitles, 21.5 * CHB, TITLE.top - BIG * .3, BIG * .28, C.ink, 6);
big(23 * CHB, TITLE.top, 'tanh(u(s))', C.teal);
big(RIGHT, TITLE.bot, '‖δ‖∞ ≤ σ(g_max), for every c', C.rose, 'end');
if (33 * CHB > RIGHT) throw new Error('DIAL formula is wider than the panel grid');

/* ---------- connectors between panels ---------- */
const gWires = group('dial-wires');
gWires.dataset.bleed = '';
const MARK = { [C.violet]: 'ahV', [C.cobalt]: 'ahB', [C.orange]: 'ahO', [C.rose]: 'ahR' };
const wire = (pts, color) => {
  el(gWires, 'path', { d: 'M' + pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linejoin': 'round', 'marker-end': `url(#${MARK[color]})` });
  return polyline(pts);
};
const TAP_X = COLX[0] + P.w + GAP_X / 2, PORT = 90, MID = COLX[1] + P.w / 2;
const WIRES = {
  enter: wire([[-LEAD, Y1], [COLX[0], Y1]], C.violet),
  hidden: wire([[COLX[0] + P.w, Y1], [COLX[1], Y1]], C.violet),
  logits: wire([[COLX[1] + P.w, Y1], [COLX[2], Y1]], C.violet),
  exit: wire([[RIGHT, Y1], [RIGHT + LEAD, Y1]], C.violet),
  tap: wire([[TAP_X, Y1], [TAP_X, Y2 - PORT], [COLX[1], Y2 - PORT]], C.violet),
  control: wire([[COLX[0] + P.w, Y2 + PORT], [COLX[1], Y2 + PORT]], C.cobalt),
  residual: wire([[MID, Y2 - P.h / 2], [MID, Y1 + P.h / 2]], C.orange),
  gate: wire([[COLX[1] + P.w, Y2], [COLX[2], Y2]], C.rose),
};
el(gWires, 'circle', { cx: TAP_X, cy: Y1, r: 7, fill: C.violet });

const panels = stagePanels(group, 'dial', STAGES);
const [s1, s2, s3, s4, s5, s6] = STAGES;
const [p1, p2, p3, p4, p5, p6] = panels;
const rowText = (p, s, y, left, right, fillL, fillR, extra = {}) => [label(p.txt, s.bx, y, left, fillL), label(p.txt, s.bx + BW, y, right, fillR, 'end', FS, extra)];

/* a request: a ring with a bar, coloured by its outcome */
const token = (p, r = 11) => { const g = el(p, 'g', {}); el(g, 'circle', { r, fill: '#fff', stroke: 'currentColor', 'stroke-width': 2.5 }); line(g, -1.2 * r, 0, 1.2 * r, 0, 'currentColor', 2.5); return g; };

/* ---------- 01 frozen model: requests cross the layers, the last hidden state comes out, the trained share ---------- */
const SLAB = { n: 8, h: 84 }, slabW = BW / SLAB.n;
const slabs = Array.from({ length: SLAB.n }, (_, k) => el(p1.body, 'rect', { x: s1.bx + k * slabW + 4, y: s1.by, width: slabW - 8, height: SLAB.h, rx: 3, fill: C.pale, stroke: C.ink, 'stroke-width': 1.5 }));
const lora = slabs.map((_, k) => el(p1.body, 'rect', { x: s1.bx + k * slabW + 10, y: s1.by + SLAB.h - 16, width: slabW - 20, height: 8, fill: C.cobalt }));
const HC = { n: 12, y: s1.by + 104, h: 32 }, hcW = BW / HC.n;
const hCells = Array.from({ length: HC.n }, (_, k) => el(p1.body, 'rect', { x: s1.bx + k * hcW + 3, y: HC.y, width: hcW - 6, height: HC.h, fill: C.violet, 'fill-opacity': 0, stroke: C.violet, 'stroke-width': 1.5 }));
const hPattern = (r, k) => .15 + .85 * Math.abs(Math.sin(k * 1.9 + r * 2.3));
const headBox = el(p1.body, 'rect', { x: s1.bx - 5, y: HC.y - 7, width: BW + 10, height: HC.h + 14, rx: 3, fill: 'none', stroke: C.cobalt, 'stroke-width': 2.5 });
label(p1.txt, s1.bx, s1.by + 172, 'h(s), d = 4096', C.violet);
const headTag = label(p1.txt, s1.bx + BW, s1.by + 172, 'DIAL head', C.cobalt, 'end');
line(p1.body, s1.bx, s1.by + 188, s1.bx + BW, s1.by + 188, C.rule, 1.5);
const ROWS1 = [228, 268, 308].map(dy => s1.by + dy), TOTAL1 = s1.by + 358;
const REQUESTS = 3;
const answered = ROWS1.map((y, r) => { const g = el(p1.txt, 'g', {}); label(g, s1.bx, y, `request ${r + 1}`, C.grey); label(g, s1.bx + BW, y, 'answered', C.teal, 'end'); return g; });
const gParams = el(p1.txt, 'g', {});
const paramRow = (y, name, fill, extra = {}) => { label(gParams, s1.bx, y, name, fill); return label(gParams, s1.bx + BW, y, '', C.ink, 'end', FS, extra); };
paramRow(ROWS1[0], 'frozen', C.grey).textContent = `${(PARAMS.base / 1000).toFixed(1)}B`;
const loraText = paramRow(ROWS1[1], 'LoRA rank 8', C.cobalt), headText = paramRow(ROWS1[2], 'DIAL head', C.cobalt);
const totalRule = line(p1.body, s1.bx, ROWS1[2] + 14, s1.bx + BW, ROWS1[2] + 14, C.ink, 1.5);
const totalText = paramRow(TOTAL1, 'trained', C.ink, { 'font-weight': 600 });
const PAR = { n: 0 };
function params() {
  const lo = PARAMS.lora * PAR.n, he = PARAMS.head * PAR.n;
  loraText.textContent = `${lo.toFixed(1)}M`;
  headText.textContent = `${he.toFixed(1)}M`;
  totalText.textContent = `${(lo + he).toFixed(1)}M = ${((lo + he) / PARAMS.base * 100).toFixed(2)}%`;
}
params();
const gTokens = group('dial-tokens');
const crossing = Array.from({ length: REQUESTS }, () => token(gTokens));
const CROSS = { x0: s1.x - 120, x1: s1.bx + BW + 14, y: s1.by + 34 };

/* ---------- 02 control value: the dial for c and the saturating function tanh(c/T) ---------- */
const D = { x: s2.bx + 88, y: s2.by + 96, r: 84 };
el(p2.body, 'circle', { cx: D.x, cy: D.y, r: D.r, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(p2.body, 'circle', { cx: D.x, cy: D.y, r: D.r - 7, fill: 'none', stroke: C.ink, 'stroke-width': 1.2 });
for (let k = 0; k <= 40; k++) { const a = (-120 + 6 * k) * Math.PI / 180, L = k % 5 ? 7 : 15, r = D.r - 7; line(p2.body, D.x + Math.sin(a) * r, D.y - Math.cos(a) * r, D.x + Math.sin(a) * (r - L), D.y - Math.cos(a) * (r - L), C.ink, 1.2); }
const arc = el(p2.body, 'path', { d: '', fill: 'none', stroke: C.cobalt, 'stroke-width': 4 });
const needle = line(p2.body, D.x, D.y, D.x, D.y - D.r + 18, C.cobalt, 3.5, { 'stroke-linecap': 'round' });
el(p2.body, 'circle', { cx: D.x, cy: D.y, r: 5, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 });
const TICK2 = s2.by + 228;                                    // baseline of the readout under the dial and of the plot's tick labels
const dialText = label(p2.txt, D.x, TICK2, '', C.cobalt, 'middle');
const TP = { x0: s2.bx + 236, x1: s2.bx + 456, y1: s2.by + 26, y0: s2.by + 182 };
const tpx = c => TP.x0 + c / Q_LIN * (TP.x1 - TP.x0), tpy = v => TP.y0 - v * (TP.y0 - TP.y1);
line(p2.body, TP.x0, TP.y1 - 14, TP.x0, TP.y0, C.ink);
line(p2.body, TP.x0, TP.y0, TP.x1, TP.y0, C.ink);
line(p2.body, TP.x0, TP.y1, TP.x1, TP.y1, C.rule, 1.5, { 'stroke-dasharray': '6 6' });
line(p2.body, TP.x0 - 8, TP.y1, TP.x0, TP.y1, C.ink, 1.5);
for (const c of [0, Q_LIN / 2, Q_LIN]) { line(p2.body, tpx(c), TP.y0, tpx(c), TP.y0 + 8, C.ink, 1.5); label(p2.txt, tpx(c), TICK2, String(c), C.grey, 'middle'); }
label(p2.txt, TP.x0 - 14, TP.y1 + 11, '1', C.grey, 'end');
let dTanh = '';
for (let c = 0; c <= Q_LIN + 1e-9; c += .1) dTanh += `${c ? 'L' : 'M'}${tpx(c)},${tpy(Math.tanh(c / T))}`;
const tanhCurve = el(p2.body, 'path', { d: dTanh, fill: 'none', stroke: C.cobalt, 'stroke-width': 3, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const tanhMark = el(p2.body, 'circle', { r: 7, fill: '#fff', stroke: C.cobalt, 'stroke-width': 3 });
line(p2.body, s2.bx, s2.by + 254, s2.bx + BW, s2.by + 254, C.rule, 1.5);
const [, strength2] = rowText(p2, s2, s2.by + 302, 'tanh(c/T)', '', C.ink, C.cobalt, { 'font-weight': 600 });
label(p2.txt, s2.bx, s2.by + 350, `T = ${T}, fixed`, C.grey);

/* ---------- bar rows shared by 03 and 04: six coordinates, each a bar on a track spanning [lo, 1] ---------- */
const COLS = G.length, LABEL_W = 12 * CH, PITCH = (BW - LABEL_W) / COLS, BAR = 30;
const colX = (s, i) => s.bx + LABEL_W + i * PITCH + (PITCH - BAR) / 2;
function barRow(p, s, top, h, lo, color) {
  const unit = h / (1 - lo), zero = top + h;
  const mid = zero + lo * unit;
  const bars = [];
  for (let i = 0; i < COLS; i++) {
    el(p.body, 'rect', { x: colX(s, i), y: top, width: BAR, height: h, fill: C.pale, stroke: C.rule, 'stroke-width': 1 });
    bars.push(el(p.body, 'rect', { x: colX(s, i), y: mid, width: BAR, height: 0, fill: color }));
  }
  if (lo < 0) line(p.body, colX(s, 0) - 4, mid, colX(s, COLS - 1) + BAR + 4, mid, C.ink, 1.2);
  return { mid, unit, set: v => v.forEach((x, i) => { bars[i].setAttribute('y', x >= 0 ? mid - x * unit : mid); bars[i].setAttribute('height', Math.abs(x) * unit); }) };
}
const OP_X = CH / 2 + 2, NAME_X = 2 * CH;                     // the operator column and the row-name column of a bar panel

/* ---------- 03 DIAL adapter: gate, saturating control and direction multiplied into the residual ---------- */
const R3 = { gate: s3.by, gateH: 44, gauge: s3.by + 86, gaugeH: 16, dir: s3.by + 120, dirH: 64, delta: s3.by + 204, deltaH: 110 };
barRow(p3, s3, R3.gate, R3.gateH, 0, C.rose).set(G);
label(p3.txt, s3.bx + NAME_X, R3.gate + R3.gateH / 2 + 11, 'σ(g)', C.rose);
const GAUGE = { x: colX(s3, 0), w: colX(s3, COLS - 1) + BAR - colX(s3, 0) };
el(p3.body, 'rect', { x: GAUGE.x, y: R3.gauge, width: GAUGE.w, height: R3.gaugeH, fill: C.pale, stroke: C.rule, 'stroke-width': 1 });
const gauge = el(p3.body, 'rect', { x: GAUGE.x, y: R3.gauge, width: 0, height: R3.gaugeH, fill: C.cobalt });
odot(p3.body, s3.bx + OP_X, R3.gauge + 1, 10, C.ink);
label(p3.txt, s3.bx + NAME_X, R3.gauge + 12, `tanh(c/${T})`, C.cobalt);
const strength3 = label(p3.txt, GAUGE.x + GAUGE.w, R3.gauge - 8, '', C.cobalt, 'end', FS, { 'font-weight': 600 });
barRow(p3, s3, R3.dir, R3.dirH, -1, C.teal).set(U);
odot(p3.body, s3.bx + OP_X, R3.dir + R3.dirH / 2, 10, C.ink);
label(p3.txt, s3.bx + NAME_X, R3.dir + R3.dirH / 2 + 11, 'tanh(u(s))', C.teal);
const delta3 = barRow(p3, s3, R3.delta, R3.deltaH, -1, C.orange);
/* each coordinate's residual lies between plus and minus its own gate value */
G.forEach((g, i) => { for (const sign of [-1, 1]) line(p3.body, colX(s3, i) - 3, delta3.mid + sign * g * delta3.unit, colX(s3, i) + BAR + 3, delta3.mid + sign * g * delta3.unit, C.rose, 2.5); });
label(p3.txt, s3.bx, R3.delta + R3.deltaH / 2 + 11, '=', C.ink);
label(p3.txt, s3.bx + NAME_X, R3.delta + R3.deltaH / 2 + 11, 'δ', C.orange);
const norm3 = label(p3.txt, s3.bx, s3.by + 362, '', C.orange);
label(p3.txt, s3.bx + BW, s3.by + 362, `≤ ${BOUND}`, C.rose, 'end');

/* ---------- 04 last hidden state: the residual added to h(s) before the output layer ---------- */
const R4 = { hid: s4.by, delta: s4.by + 100, sum: s4.by + 200, h: 80 };
barRow(p4, s4, R4.hid, R4.h, -1, C.violet).set(H);
label(p4.txt, s4.bx + NAME_X, R4.hid + R4.h / 2 + 11, 'h(s)', C.violet);
const delta4 = barRow(p4, s4, R4.delta, R4.h, -1, C.orange);
label(p4.txt, s4.bx, R4.delta + R4.h / 2 + 11, '+', C.ink);
label(p4.txt, s4.bx + NAME_X, R4.delta + R4.h / 2 + 11, 'δ', C.orange);
const sum4 = barRow(p4, s4, R4.sum, R4.h, -1, C.ink);
label(p4.txt, s4.bx, R4.sum + R4.h / 2 + 11, '=', C.ink);
label(p4.txt, s4.bx + NAME_X, R4.sum + R4.h / 2 + 11, 'h(s) + δ', C.ink);
line(p4.body, s4.bx, s4.by + 304, s4.bx + BW, s4.by + 304, C.rule, 1.5);
const norm4 = label(p4.txt, s4.bx, s4.by + 348, '', C.orange);
const baseTag = label(p4.txt, s4.bx + BW, s4.by + 348, 'base model', C.teal, 'end', FS, { 'font-weight': 600 });

/* ---------- 05 refusal: requests on a risk axis, refused above a threshold that follows tanh(c/T) ---------- */
/* highest first, the order they arrive; no request sits where the threshold rests at c = 5, c = 10 or its limit */
const RISK = [.93, .83, .73, .63, .53, .43, .265, .06];
const REACH = .85;                                            // share of the risk axis the threshold crosses as tanh(c/T) goes to 1
const AX = { x0: s5.bx + 24, x1: s5.bx + BW - 24, y: s5.by + 164, tok: s5.by + 112, ring: 14 };
const riskX = r => AX.x0 + r * (AX.x1 - AX.x0);
label(p5.txt, s5.bx, s5.by + 34, 'answered', C.teal);
label(p5.txt, s5.bx + BW, s5.by + 34, 'refused', C.orange, 'end');
line(p5.body, s5.bx, AX.y, s5.bx + BW, AX.y, C.ink);
for (let k = 0; k <= 10; k++) line(p5.body, riskX(k / 10), AX.y, riskX(k / 10), AX.y + (k % 5 ? 8 : 16), C.ink, 1.5);
label(p5.txt, s5.bx, AX.y + 54, 'low', C.grey);
label(p5.txt, s5.bx + BW, AX.y + 54, 'high risk', C.grey, 'end');
const threshold = line(p5.body, 0, s5.by + 62, 0, AX.y + 16, C.cobalt, 2.5, { 'stroke-dasharray': '6 5' });
const reqs = RISK.map((r, i) => ({ r, i, g: token(p5.body, AX.ring), x: riskX(r) }));
line(p5.body, s5.bx, s5.by + 248, s5.bx + BW, s5.by + 248, C.rule, 1.5);
const [control5, count5] = rowText(p5, s5, s5.by + 296, '', '', C.cobalt, C.ink, { 'font-weight': 600 });
const SHARE = { y: s5.by + 326, h: 34 }, shareW = BW / RISK.length;
const share = [...RISK].reverse().map((r, k) => ({ r, bar: el(p5.body, 'rect', { x: s5.bx + k * shareW + 3, y: SHARE.y, width: shareW - 6, height: SHARE.h, rx: 2, fill: C.teal }) }));
const tokenAt = x => `translate(${x},${AX.tok})`;

/* ---------- 06 residual bound: the residual norm against |c| on logarithmic axes, DIAL beside FiLM ---------- */
const PL = { x0: s6.bx + 90, x1: s6.bx + BW - 10, top: s6.by + 10, bot: s6.by + 262, decades: 4, lo: -2, hi: 3 };
const lx = c => PL.x0 + Math.log10(c) / PL.decades * (PL.x1 - PL.x0);
const ly = v => PL.bot - (Math.log10(v) - PL.lo) / (PL.hi - PL.lo) * (PL.bot - PL.top);
const C_MAX = 10 ** PL.decades;
line(p6.body, PL.x0, PL.top, PL.x0, PL.bot, C.ink);
line(p6.body, PL.x0, PL.bot, PL.x1, PL.bot, C.ink);
for (let e = 0; e <= PL.decades; e++) {
  line(p6.body, lx(10 ** e), PL.bot, lx(10 ** e), PL.bot + 8, C.ink, 1.5);
  if (e % 2 === 0) label(p6.txt, e === PL.decades ? PL.x1 + 10 : lx(10 ** e), PL.bot + 42, String(10 ** e), C.grey, e === PL.decades ? 'end' : 'middle');
}
for (let e = PL.lo; e <= PL.hi; e++) {
  line(p6.body, PL.x0 - 8, ly(10 ** e), PL.x0, ly(10 ** e), C.ink, 1.5);
  if ((e - PL.lo) % 2 === 0) label(p6.txt, PL.x0 - 14, ly(10 ** e) + 11, String(10 ** e), C.grey, 'end');
}
const boundLine = line(p6.body, PL.x0, ly(BOUND), PL.x1, ly(BOUND), C.rose, 2.5, { 'stroke-dasharray': '8 6' });
let dDial = '';
for (let k = 0; k <= 80; k++) { const c = 10 ** (k / 80 * PL.decades); dDial += `${k ? 'L' : 'M'}${lx(c)},${ly(BOUND * Math.tanh(c / T))}`; }
const drawn = (d, color) => el(p6.body, 'path', { d, fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const dialCurve = drawn(dDial, C.orange);
const filmCurve = drawn('M' + FILM.map(([c, v]) => `${lx(c)},${ly(v)}`).join(' L'), C.ink);
const FILM_END = FILM[FILM.length - 1][1];
const dialMark = el(p6.body, 'circle', { cx: PL.x1, cy: ly(BOUND), r: 7, fill: '#fff', stroke: C.orange, 'stroke-width': 3 });
const filmMark = el(p6.body, 'circle', { cx: PL.x1, cy: ly(FILM_END), r: 7, fill: '#fff', stroke: C.ink, 'stroke-width': 3 });
const dialTag = label(p6.txt, PL.x1, ly(BOUND) + 40, `DIAL ${BOUND}`, C.orange, 'end');
/* the FiLM label ends left of the FiLM line at the height of its last point */
const filmTag = label(p6.txt, lx(170), ly(FILM_END) + 20, `FiLM ${FILM_END}`, C.ink, 'end');
const atTag = label(p6.txt, s6.bx, s6.by + 356, `|c| = ${C_MAX}`, C.cobalt);
const ratioTag = label(p6.txt, s6.bx + BW, s6.by + 356, `${FILM_RATIO}× DIAL`, C.ink, 'end', FS, { 'font-weight': 600 });

/* ---------- the control value drives every panel ---------- */
function render() {
  const c = cOf(S.q), k = Math.tanh(c / T);
  const cText = `c = ${c < Q_LIN ? c.toFixed(1) : Math.round(c)}`, kText = k.toFixed(3);
  const turn = 240 * S.q / Q_MAX, R = D.r - 3, a0 = -210 * Math.PI / 180, a1 = (-210 + turn) * Math.PI / 180;
  needle.setAttribute('transform', `rotate(${-120 + turn} ${D.x} ${D.y})`);
  arc.setAttribute('d', turn > .5 ? `M${D.x + Math.cos(a0) * R},${D.y + Math.sin(a0) * R} A${R},${R} 0 ${turn > 180 ? 1 : 0} 1 ${D.x + Math.cos(a1) * R},${D.y + Math.sin(a1) * R}` : '');
  dialText.textContent = cText;
  tanhMark.setAttribute('cx', tpx(Math.min(c, Q_LIN))); tanhMark.setAttribute('cy', tpy(k));
  strength2.textContent = kText;

  const delta = G.map((g, i) => g * k * U[i]), norm = Math.max(...delta.map(Math.abs));
  gauge.setAttribute('width', k * GAUGE.w);
  strength3.textContent = kText;
  delta3.set(delta);
  norm3.textContent = norm4.textContent = `‖δ‖∞ = ${norm.toFixed(3)}`;
  delta4.set(delta);
  sum4.set(H.map((h, i) => h + delta[i]));
  baseTag.setAttribute('fill-opacity', c === 0 ? 1 : 0);

  const thr = 1 - REACH * k;
  threshold.setAttribute('x1', riskX(thr)); threshold.setAttribute('x2', riskX(thr));
  for (const q of reqs) q.g.style.color = q.r > thr ? C.orange : C.teal;
  for (const b of share) b.bar.setAttribute('fill', b.r > thr ? C.orange : C.teal);
  control5.textContent = cText;
  count5.textContent = `refused ${RISK.filter(r => r > thr).length} of ${RISK.length}`;
}
render();

/* packets carry a value along a wire between panels; two can travel at once */
const packets = [0, 1].map(k => { const g = el(svg, 'g', { id: `dial-packet-${k}` }); el(g, 'circle', { r: 11, fill: '#fff', stroke: 'currentColor', 'stroke-width': 3 }); el(g, 'circle', { r: 4.5, fill: 'currentColor' }); return g; });

const allTxt = panels.map(p => p.txt), allBody = panels.map(p => p.body), balloons = panels.map(p => p.balloon);
const plotParts = [boundLine, dialMark, filmMark, dialTag, filmTag, atTag, ratioTag];

/* ---------- the shot ---------- */
function setup({ tl }) {
  tl.set([...allBody, ...allTxt, ...packets, ...crossing, ...answered, gParams, totalRule, headBox, headTag, ...lora, threshold, ...plotParts], { opacity: 0 }, 0)
    .set([gTitles, ...balloons], { opacity: 1 }, 0)
    .set([gWires, ...panels.map(p => p.g)], { opacity: 0 }, 0)
    .set(slabs, { attr: { fill: C.pale } }, 0)
    .set(hCells, { attr: { 'fill-opacity': 0 } }, 0)
    .set(PAR, { n: 0, onComplete: params }, 0)
    .set([tanhCurve, dialCurve, filmCurve], { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(S, { q: 0, onComplete: render }, 0);
  for (const q of reqs) tl.set(q.g, { opacity: 0, attr: { transform: tokenAt(s5.bx + 12) } }, 0);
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
  const turn = (t, q, dur) => tl.to(S, { q, duration: dur, ease: 'sine.inOut', onUpdate: render }, t);

  beat('DIAL sets how often a language model refuses, through one control value.', t => {
    tl.fromTo(panels.map(p => p.g), { opacity: 0 }, { opacity: 1, duration: .5, stagger: .12, ease: 'expo.out', immediateRender: false }, t + .2);
    tl.fromTo(gWires, { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power1.out', immediateRender: false }, t + .9);
    return 2.0;
  });

  beat('The frozen language model answers each of the requests shown here.', t => {
    leave(t, [gTitles, ...balloons]);
    const ZOOM = 1.4, STEP = 1.0, RIDE = 1.0;
    cam(t, FRAMES[0], ZOOM);
    // panel text is sized for close shots, so it enters once the camera has closed in
    enter(t + ZOOM, [allBody[0], allTxt[0]], .5);
    const first = t + ZOOM + .4;
    crossing.forEach((g, r) => {
      const t0 = first + r * STEP, out = t0 + RIDE;
      tl.set(g, { color: C.ink, attr: { transform: `translate(${CROSS.x0},${CROSS.y})` } }, t0)
        .to(g, { opacity: 1, duration: .15 }, t0)
        .to(g, { attr: { transform: `translate(${CROSS.x1},${CROSS.y})` }, duration: RIDE, ease: 'none' }, t0)
        .to(g, { opacity: 0, duration: .15 }, out - .15)
        .to(slabs, { attr: { fill: '#E4DAF3' }, duration: .12, stagger: { each: (RIDE * .7) / SLAB.n, yoyo: true, repeat: 1 } }, t0 + RIDE * .25);
      hCells.forEach((cell, k) => tl.to(cell, { attr: { 'fill-opacity': hPattern(r, k) }, duration: .2 }, out - .1 + k * .02));
      enter(out + .1, answered[r], .3);
    });
    return first - t + (REQUESTS - 1) * STEP + RIDE + .5;
  });

  beat('DIAL attaches a small low-rank adapter to the frozen model.', t => {
    leave(t, answered);
    tl.to(lora, { opacity: 1, duration: .2, stagger: .08 }, t + .3);
    enter(t + .4, gParams, .4);
    enter(t + 1.0, [headBox, headTag], .4);
    tl.to(PAR, { n: 1, duration: 1.6, ease: 'power2.out', onUpdate: params }, t + .5);
    enter(t + 1.6, totalRule, .3);
    return 2.3;
  });

  beat('Its one input is a control value, c.', t => {
    cam(t, FRAMES[1], MOVE);
    open(t + .3, 1);
    tl.call(render, null, t + .3);
    draw(t + 1.2, tanhCurve, 1.0);
    turn(t + 2.0, Q_LIN, 1.8);
    turn(t + 4.0, 0, 1.2);
    return 5.6;
  });

  beat('The adapter multiplies a learned gate, tanh(c/T) and a direction read from the hidden state.', t => {
    const arrive = send(t, WIRES.control, C.cobalt);
    send(t, WIRES.tap, C.violet, .9, packets[1]);
    cam(t, FRAMES[2], MOVE);
    open(t + .4, 2);
    turn(arrive + .5, Q_LIN / 2, 2.6);
    return arrive + 3.1 - t;
  });

  beat('At c = 0 the product is exactly zero, so the base model is reproduced.', t => {
    const arrive = send(t, WIRES.residual, C.orange, .8);
    cam(t, FRAMES[3], MOVE);
    open(t + .4, 3);
    turn(arrive + .7, 0, 1.8);
    return arrive + 2.5 - t;
  });

  beat('Each request carries a risk, and at c = 0 the base model answers all of them.', t => {
    const arrive = send(t, WIRES.logits, C.violet);
    cam(t, FRAMES[4], MOVE);
    open(t + .4, 4);
    for (const q of reqs) {
      const t0 = arrive + .2 + q.i * .22;
      tl.to(q.g, { opacity: 1, duration: .2 }, t0)
        .to(q.g, { attr: { transform: tokenAt(q.x) }, duration: .7, ease: 'power2.out' }, t0);
    }
    return arrive + .2 + (RISK.length - 1) * .22 + .7 - t;
  });

  beat('Turning c up refuses requests in order of risk, highest first.', t => {
    enter(t, threshold, .4);
    turn(t + .4, Q_LIN / 2, 3.6);
    return 4.0;
  });

  hold();
  beat('A refused request stays refused as c keeps rising.', t => {
    turn(t, Q_LIN, 2.6);
    return 2.6;
  });

  beat('In the paper\'s evaluations, the refused share rises monotonically with c.', t => {
    turn(t, Q_MAX, 3.6);
    return 3.6;
  });

  beat('The change to the hidden state never exceeds σ(g_max), a bound read from the weights.', t => {
    const arrive = send(t, WIRES.gate, C.rose);
    cam(t, FRAMES[5], MOVE);
    open(t + .4, 5);
    enter(arrive + .3, boundLine, .4);
    draw(arrive + .6, dialCurve, 1.8);
    enter(arrive + 2.3, [dialMark, dialTag, atTag], .4);
    return arrive + 2.7 - t;
  });

  beat('FiLM has no such bound, and at |c| = 10,000 its residual is 534 times that of DIAL.', t => {
    draw(t + .2, filmCurve, 2.0);
    enter(t + 2.1, [filmMark, filmTag], .4);
    enter(t + 2.6, ratioTag, .4);
    return 3.0;
  });

  beat('Turning c back down answers them again, lowest risk first.', t => {
    cam(t, FRAMES[4], MOVE);
    turn(t + 1.2, 0, 4.2);
    return 5.4;
  });

  beat('The bound holds for every input and every c, by construction.', t => {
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
