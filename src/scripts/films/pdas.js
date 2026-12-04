import * as Film from './runtime.js';
import { CH, PANEL as P, BODY, line, label, corners, chip, polyline, placePanel, stagePanels } from './kit.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Seven stage panels. The app on the left starts two tests on the server: the read-aloud test along the top row
   and eye tracking along the bottom row. Both rows end at the dashboard on the right. A close shot holds one
   panel; the horizontal gap is wider than the margin a close shot leaves beside its panel. */
const GAP_X = 200;
const Y1 = 0, Y2 = 840, YM = (Y1 + Y2) / 2;                  // row centres; the app and the dashboard sit between the rows
const PITCH = P.w + GAP_X;
const COLX = [0, 1, 2, 3, 4].map(k => k * PITCH);
const TOPX = [COLX[1] + PITCH / 2, COLX[2] + PITCH / 2];     // the two read-aloud panels, centred over the three below
const RIGHT = COLX[4] + P.w;
const BIG = 128;                                             // overview type: the names of the parts
const PORT = 80;                                             // where the two branches leave and rejoin a panel side
const BW = BODY.w;
const TINT = { rose: '#F7DCE6', teal: '#D8EEEE' };

const STAGES = [
  { n: '01', name: 'screening questions', spec: 'Flutter, 25 questions', x: COLX[0], y: YM, c: C.teal },
  { n: '02', name: 'speech to text', spec: 'Google Web Speech API', x: TOPX[0], y: Y1, c: C.cobalt },
  { n: '03', name: 'text comparison', spec: 'difflib, word by word', x: TOPX[1], y: Y1, c: C.cobalt },
  { n: '04', name: 'eye detection', spec: 'OpenCV Haar cascades', x: COLX[1], y: Y2, c: C.violet },
  { n: '05', name: 'pupil centre', spec: 'blur, threshold 70', x: COLX[2], y: Y2, c: C.violet },
  { n: '06', name: 'gaze path', spec: 'one point per frame', x: COLX[3], y: Y2, c: C.violet },
  { n: '07', name: 'web dashboard', spec: 'Express, MongoDB', x: COLX[4], y: YM, c: C.teal },
].map(placePanel);

const TITLES = [
  ['app', COLX[0] + P.w / 2, YM - P.h / 2 - 60, 'middle', C.teal],
  ['read-aloud test', TOPX[0], Y1 - P.h / 2 - 110, 'start', C.cobalt],
  ['eye tracking', COLX[1], Y2 + P.h / 2 + 200, 'start', C.violet],
  ['dashboard', COLX[4] + P.w / 2, YM - P.h / 2 - 60, 'middle', C.teal],
];
const dashHalf = 'dashboard'.length * BIG * .6 / 2;

const FRAMES = { over: frame(COLX[0], TITLES[1][2] - BIG, COLX[4] + P.w / 2 + dashHalf, TITLES[2][2] + 20, 40, BIG) };
STAGES.forEach((s, k) => { FRAMES[k] = frame(s.x - 16, s.top - 16, s.x + P.w + 16, s.top + P.h + 16, 16); });
const margin = (+FRAMES[0].split(' ')[2] - P.w) / 2;
if (margin >= GAP_X) throw new Error('PDAS close shot reaches the neighbouring panel');

const { group } = Film.stage(svg);

/* ---------- the overview: the names of the parts ---------- */
const gTitles = group('pdas-titles');
for (const [text, x, y, anchor, c] of TITLES) label(gTitles, x, y, text, c, anchor, BIG, { 'font-weight': 600 });

/* ---------- wires: app to each test, along each row, and both rows into the dashboard ---------- */
const gWires = group('pdas-wires');
gWires.dataset.bleed = '';
const wire = (pts, color) => {
  el(gWires, 'path', { d: 'M' + pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linejoin': 'round', 'marker-end': color === C.cobalt ? 'url(#ahB)' : 'url(#ahV)' });
  return polyline(pts);
};
const AM = P.w + GAP_X / 2, BM = COLX[4] - GAP_X / 2;
const WIRES = {
  toSpeech: wire([[P.w, YM - PORT], [AM, YM - PORT], [AM, Y1], [TOPX[0], Y1]], C.cobalt),
  toCompare: wire([[TOPX[0] + P.w, Y1], [TOPX[1], Y1]], C.cobalt),
  countOut: wire([[TOPX[1] + P.w, Y1], [BM, Y1], [BM, YM - PORT], [COLX[4], YM - PORT]], C.cobalt),
  toEyes: wire([[P.w, YM + PORT], [AM, YM + PORT], [AM, Y2], [COLX[1], Y2]], C.violet),
  toPupil: wire([[COLX[1] + P.w, Y2], [COLX[2], Y2]], C.violet),
  toPath: wire([[COLX[2] + P.w, Y2], [COLX[3], Y2]], C.violet),
  pathOut: wire([[COLX[3] + P.w, Y2], [BM, Y2], [BM, YM + PORT], [COLX[4], YM + PORT]], C.violet),
};

const panels = stagePanels(group, 'pdas', STAGES);
const body = k => panels[k].body, txt = k => panels[k].txt;

/* ---------- 01 screening questions: a timed question with a recorded prompt and three options ---------- */
const s1 = STAGES[0];
const QUIZ = { total: 25, seconds: 15, points: 2 };          // questions, time limit of each, points of the first option
const OPTIONS = ['poor', 'fair', 'good or excellent'];
/* three of the app's items, each with an illustrative answer: [number, item, option chosen, share of the time limit used] */
const ITEMS = [[22, 'spelling', 0, .4], [23, 'reading speed', 1, .65], [24, 'reading accuracy', 0, .3]];
const TIMER = { y: s1.by + 6, h: 28, w: BW - 5 * CH, inset: 4 };   // the readout "15 s" takes the rest of the row
el(body(0), 'rect', { x: s1.bx, y: TIMER.y, width: TIMER.w, height: TIMER.h, rx: TIMER.h / 2, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
const timerFill = el(body(0), 'rect', { x: s1.bx + TIMER.inset, y: TIMER.y + TIMER.inset, width: 0, height: TIMER.h - 2 * TIMER.inset, rx: TIMER.h / 2 - TIMER.inset, fill: C.teal });
const timerText = label(txt(0), s1.bx + BW, TIMER.y + 25, '', C.ink, 'end');
const QS = { v: 0 };
function timer() {
  timerFill.setAttribute('width', QS.v * (TIMER.w - 2 * TIMER.inset));
  timerText.textContent = `${Math.round(QS.v * QUIZ.seconds)} s`;
}
const questions = ITEMS.map(([n, item]) => {
  const g = el(txt(0), 'g', {});
  label(g, s1.bx, s1.by + 88, `question ${n}/${QUIZ.total}`, C.grey);
  label(g, s1.bx, s1.by + 136, `“${item}”`, C.ink, 'start', FS, { 'font-weight': 600 });
  return g;
});
const SPK = { x: s1.bx + BW - 62, y: s1.by + 77 };
el(body(0), 'path', { d: `M${SPK.x},${SPK.y - 7} h9 l11,-9 v32 l-11,-9 h-9 z`, fill: '#fff', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' });
const prompt = [9, 17].map(r => el(body(0), 'path', { d: `M${SPK.x + 24 + r * Math.cos(-.8)},${SPK.y + r * Math.sin(-.8)} A${r},${r} 0 0 1 ${SPK.x + 24 + r * Math.cos(.8)},${SPK.y + r * Math.sin(.8)}`, fill: 'none', stroke: C.teal, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
const OPT = { y0: s1.by + 158, h: 42, step: 50 };
const options = OPTIONS.map((text, k) => {
  const y = OPT.y0 + k * OPT.step;
  const box = el(body(0), 'rect', { x: s1.bx, y, width: BW, height: OPT.h, rx: 4, fill: '#fff', stroke: C.rule, 'stroke-width': 2 });
  const radio = el(body(0), 'circle', { cx: s1.bx + 22, cy: y + OPT.h / 2, r: 8, fill: '#fff', stroke: C.teal, 'stroke-width': 2 });
  const texts = [label(txt(0), s1.bx + 44, y + 31, text, C.ink)];
  if (k === 0) texts.push(label(txt(0), s1.bx + BW - 14, y + 31, `+${QUIZ.points}`, C.teal, 'end', FS, { 'font-weight': 600 }));
  return { box, radio, texts, fills: k === 0 ? [C.ink, C.teal] : [C.ink] };
});
label(txt(0), s1.bx, s1.by + 352, `result = 100 × score/${QUIZ.total}`, C.grey);

/* ---------- 02 speech to text: the recording of the passage read aloud, then the recogniser's transcript ---------- */
const s2 = STAGES[1];
const TEXT = ['the', 'dog', 'was', 'on', 'the', 'bed'];
const HEARD = ['the', 'bog', 'saw', 'on', 'the', 'bed'];     // an illustrative reading with two changed words
const READ = { text: s2.by + 78, wave: s2.by + 172, amp: 54, step: 8, heard: s2.by + 340 };
const wordX = []; { let x = s2.bx; for (const w of TEXT) { wordX.push(x); x += (w.length + 1) * CH; } }
const wordEnd = k => wordX[k] + TEXT[k].length * CH;
label(txt(1), s2.bx, s2.by + 30, 'passage', C.grey);
const textWords = TEXT.map((w, k) => label(txt(1), wordX[k], READ.text, w, C.ink));
/* amplitude bars, loud within each word and quiet between; the recording ends in silence */
const bars = [];
for (let x = s2.bx + 4, i = 0; x <= s2.bx + BW - 4; x += READ.step, i++) {
  const spoken = TEXT.some((_, k) => x >= wordX[k] && x <= wordEnd(k));
  const a = spoken ? .25 + .75 * Math.abs(Math.sin(i * 1.7) * .6 + Math.sin(i * .53) * .4) : .08;
  bars.push(line(body(1), x, READ.wave - a * READ.amp, x, READ.wave + a * READ.amp, C.rule, 3, { 'stroke-linecap': 'round' }));
}
const playhead = line(body(1), s2.bx, READ.wave - READ.amp - 10, s2.bx, READ.wave + READ.amp + 10, C.rose, 2.5);
label(txt(1), s2.bx, s2.by + 292, 'transcript', C.grey);
const heardWords = HEARD.map((w, k) => label(txt(1), wordX[k], READ.heard, w, C.ink));

/* ---------- 03 text comparison: both texts one word per line, compared line by line; a line that holds a
   removed or an added word is counted ---------- */
const s3 = STAGES[2];
const DIFF = TEXT.map((w, k) => w !== HEARD[k]);
const CMP = { head: s3.by + 30, y0: s3.by + 76, step: 38, sign: 2 * CH, word: 3.5 * CH, right: BW / 2 + 8, boxH: 36 };
const rowY = r => CMP.y0 + r * CMP.step;
const cursor = el(body(2), 'rect', { x: s3.bx - 6, y: rowY(0) - 27, width: BW + 12, height: CMP.boxH, rx: 3, fill: C.pale });
label(txt(2), s3.bx, CMP.head, 'original', C.grey);
label(txt(2), s3.bx + CMP.right, CMP.head, 'transcript', C.grey);
const verdictX = s3.bx + (CMP.word + 3 * CH + CMP.right) / 2;
const rows = TEXT.map((w, r) => {
  const y = rowY(r), sides = [[s3.bx, w, C.rose, TINT.rose, '−'], [s3.bx + CMP.right, HEARD[r], C.teal, TINT.teal, '+']];
  const words = [], marks = [];
  for (const [x, word, c, tint, sign] of sides) {
    label(txt(2), x, y, String(r + 1), C.grey);
    if (DIFF[r]) {
      marks.push(el(body(2), 'rect', { x: x + CMP.sign - 6, y: y - 27, width: CMP.word - CMP.sign + word.length * CH + 12, height: CMP.boxH, rx: 3, fill: tint, stroke: c, 'stroke-width': 1.5 }));
      marks.push(label(txt(2), x + CMP.sign, y, sign, c, 'start', FS, { 'font-weight': 600 }));
    }
    words.push(label(txt(2), x + CMP.word, y, word, C.ink));
  }
  const verdict = label(txt(2), verdictX, y, DIFF[r] ? '≠' : '=', DIFF[r] ? C.rose : C.teal, 'middle', FS, { 'font-weight': 600 });
  return { words, marks, verdict };
});
const RULE3 = rowY(TEXT.length - 1) + 20;
line(body(2), s3.bx, RULE3, s3.bx + BW, RULE3, C.rule, 1.5);
const legend = el(txt(2), 'g', {});
label(legend, s3.bx, RULE3 + 38, '− diff_sub', C.rose);
label(legend, s3.bx + CMP.right, RULE3 + 38, '+ diff_add', C.teal);
label(txt(2), s3.bx, RULE3 + 82, 'count', C.grey);
const countText = label(txt(2), s3.bx + BW, RULE3 + 82, '', C.orange, 'end', FS, { 'font-weight': 600 });
const CNT = { n: 0 };
const count = () => { countText.textContent = String(Math.round(CNT.n)); };

/* ---------- 04 eye detection: a window slides over the webcam frame at growing sizes; the face is found first
   and the eyes inside it. The head is a schematic outline. ---------- */
const s4 = STAGES[3];
const CAMF = { x: s4.bx, y: s4.by + 4, w: 280, h: 356 };
const HEAD = { x: CAMF.x + CAMF.w / 2, y: s4.by + 140, rx: 72, ry: 90, eye: 30, eyeY: -8, shoulder: s4.by + 262, half: 116 };
corners(body(3), CAMF.x, CAMF.y, CAMF.x + CAMF.w, CAMF.y + CAMF.h, C.violet);
el(body(3), 'path', { d: `M${HEAD.x - HEAD.half},${CAMF.y + CAMF.h - 8} V${HEAD.shoulder + 38} Q${HEAD.x - HEAD.half},${HEAD.shoulder} ${HEAD.x - HEAD.half + 38},${HEAD.shoulder} H${HEAD.x + HEAD.half - 38} Q${HEAD.x + HEAD.half},${HEAD.shoulder} ${HEAD.x + HEAD.half},${HEAD.shoulder + 38} V${CAMF.y + CAMF.h - 8}`, fill: C.pale, stroke: C.ink, 'stroke-width': 2 });
el(body(3), 'ellipse', { cx: HEAD.x, cy: HEAD.y, rx: HEAD.rx, ry: HEAD.ry, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
const eyesAt = [-1, 1].map(side => [HEAD.x + side * HEAD.eye, HEAD.y + HEAD.eyeY]);
for (const [x, y] of eyesAt) {
  el(body(3), 'ellipse', { cx: x, cy: y, rx: 15, ry: 8, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
  el(body(3), 'circle', { cx: x, cy: y, r: 4.5, fill: C.ink });
}
const SCAN = { base: 70, factor: 1.3, passes: 3, rows: 3, pad: 8 };   // the window grows by the cascade's scale factor each pass
const win = el(body(3), 'rect', { fill: C.violet, 'fill-opacity': .1, stroke: C.violet, 'stroke-width': 2 });
const FACE = { side: 168 };
const faceBox = el(body(3), 'rect', { x: HEAD.x - FACE.side / 2, y: HEAD.y - FACE.side / 2, width: FACE.side, height: FACE.side, fill: 'none', stroke: C.cobalt, 'stroke-width': 3 });
const EYEBOX = 40;
const eyeBoxes = eyesAt.map(([x, y]) => el(body(3), 'rect', { x: x - EYEBOX / 2, y: y - EYEBOX / 2, width: EYEBOX, height: EYEBOX, fill: 'none', stroke: C.teal, 'stroke-width': 2.5 }));
const COL4 = CAMF.x + CAMF.w + 16;
label(txt(3), COL4, s4.by + 36, `scale ${SCAN.factor}`, C.grey);
const scaleText = label(txt(3), COL4, s4.by + 82, '', C.violet, 'start', FS, { 'font-weight': 600 });
const found = [['face 1', C.cobalt, s4.by + 190], ['eyes 2', C.teal, s4.by + 240]].map(([text, c, y]) => {
  const g = el(txt(3), 'g', {});
  el(g, 'rect', { x: COL4, y: y - 21, width: 20, height: 20, fill: 'none', stroke: c, 'stroke-width': 3 });
  label(g, COL4 + 32, y, text, c);
  return g;
});
const WS = { u: 0 };
function scan() {
  const k = Math.min(Math.floor(WS.u), SCAN.passes - 1), f = Math.min(WS.u - k, 1 - 1e-6);
  const scale = SCAN.factor ** k, size = SCAN.base * scale;
  const r = Math.floor(f * SCAN.rows), g = f * SCAN.rows - r, along = r % 2 ? 1 - g : g;
  const x0 = CAMF.x + SCAN.pad, x1 = CAMF.x + CAMF.w - SCAN.pad - size, y0 = CAMF.y + SCAN.pad, y1 = CAMF.y + CAMF.h - SCAN.pad - size;
  win.setAttribute('x', x0 + (x1 - x0) * along);
  win.setAttribute('y', y0 + (y1 - y0) * r / (SCAN.rows - 1));
  win.setAttribute('width', size);
  win.setAttribute('height', size);
  scaleText.textContent = `×${scale.toFixed(2)}`;
}

/* ---------- 05 pupil centre: the eye region is blurred and thresholded so that only the dark pupil remains;
   the centre of the box around it is the gaze sample of the frame ---------- */
const s5 = STAGES[4];
const IMG = { w: 228, h: 180, y: s5.by + 6, blur: 7, level: 70 };
const EYE = { cx: s5.bx + IMG.w / 2, cy: IMG.y + IMG.h / 2, iris: 30, pupil: 13, range: 42, drop: 8, half: 96, lid: 74 };
const THR = { cx: s5.bx + BW - IMG.w / 2 };
el(body(4), 'rect', { x: s5.bx, y: IMG.y, width: IMG.w, height: IMG.h, fill: C.pale, stroke: C.rule, 'stroke-width': 1.5 });
const almond = `M${EYE.cx - EYE.half},${EYE.cy} Q${EYE.cx},${EYE.cy - EYE.lid} ${EYE.cx + EYE.half},${EYE.cy} Q${EYE.cx},${EYE.cy + EYE.lid} ${EYE.cx - EYE.half},${EYE.cy} z`;
el(el(el(svg, 'defs', {}), 'clipPath', { id: 'pdas-eye-opening' }), 'path', { d: almond });
el(body(4), 'path', { d: almond, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
const iris = el(el(body(4), 'g', { 'clip-path': 'url(#pdas-eye-opening)' }), 'g', {});
el(iris, 'circle', { cx: EYE.cx, cy: EYE.cy, r: EYE.iris, fill: C.bar, stroke: C.ink, 'stroke-width': 1.5 });
el(iris, 'circle', { cx: EYE.cx, cy: EYE.cy, r: EYE.pupil, fill: C.ink });
const gCentre = el(body(4), 'g', {});
const crossV = line(gCentre, 0, IMG.y, 0, IMG.y + IMG.h, C.teal, 2);
const crossH = line(gCentre, s5.bx, 0, s5.bx + IMG.w, 0, C.teal, 2);
const centreDot = el(gCentre, 'circle', { r: 5, fill: C.rose });
el(body(4), 'rect', { x: THR.cx - IMG.w / 2, y: IMG.y, width: IMG.w, height: IMG.h, fill: C.ink });
const blob = el(body(4), 'g', {});
el(blob, 'circle', { cx: THR.cx, cy: EYE.cy, r: EYE.pupil, fill: '#fff' });
const blobBox = el(blob, 'rect', { x: THR.cx - EYE.pupil - 3, y: EYE.cy - EYE.pupil - 3, width: 2 * EYE.pupil + 6, height: 2 * EYE.pupil + 6, fill: 'none', stroke: C.rose, 'stroke-width': 2.5 });
label(txt(4), s5.bx, IMG.y + IMG.h + 40, `blur ${IMG.blur}×${IMG.blur}`, C.grey);
label(txt(4), THR.cx - IMG.w / 2, IMG.y + IMG.h + 40, `value < ${IMG.level}`, C.grey);
label(txt(4), s5.bx, s5.by + 284, 'centre', C.grey);
label(txt(4), s5.bx + BW, s5.by + 284, '(x + w/2, y + h/2)', C.ink, 'end');
const frameText = label(txt(4), s5.bx, s5.by + 336, '', C.grey);
const pointsText = label(txt(4), s5.bx + BW, s5.by + 336, '', C.violet, 'end', FS, { 'font-weight': 600 });
const E = { u: -.9, v: -1 }, FR = { n: 0 };
function eye() {
  const dx = E.u * EYE.range, dy = E.v * EYE.drop;
  iris.setAttribute('transform', `translate(${dx},${dy})`);
  blob.setAttribute('transform', `translate(${dx},${dy})`);
  crossV.setAttribute('x1', EYE.cx + dx); crossV.setAttribute('x2', EYE.cx + dx);
  crossH.setAttribute('y1', EYE.cy + dy); crossH.setAttribute('y2', EYE.cy + dy);
  centreDot.setAttribute('cx', EYE.cx + dx); centreDot.setAttribute('cy', EYE.cy + dy);
}
function frames() {
  const n = String(Math.floor(FR.n)).padStart(3, '0');
  frameText.textContent = `frame ${n}`;
  pointsText.textContent = `points ${n}`;
}

/* ---------- 06 gaze path: the pupil centres joined in frame order, on whole-pixel positions; the shape is a
   schematic reading of two lines ---------- */
const s6 = STAGES[5];
const PLOT = { x: s6.bx, y: s6.by + 6, w: BW, h: 270, cell: 36, left: 24, top: 27, cols: 12, rows: 6 };
const READING_SECONDS = 10;
const GRID = [[0, 1], [1, 1], [1, 2], [2, 1], [3, 1], [4, 2], [4, 1], [5, 1], [6, 2], [7, 1], [8, 1], [9, 2], [10, 1], [11, 1], [12, 2],
  [0, 4], [1, 4], [2, 5], [3, 4], [4, 4], [5, 5], [5, 4], [6, 4], [7, 5], [8, 4], [9, 4], [10, 5], [11, 4], [12, 5]];
if (GRID.some(([gx, gy]) => gx > PLOT.cols || gy > PLOT.rows)) throw new Error('PDAS gaze path leaves its plot');
el(body(5), 'rect', { x: PLOT.x, y: PLOT.y, width: PLOT.w, height: PLOT.h, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
for (let gx = 0; gx <= PLOT.cols; gx++) line(body(5), PLOT.x + PLOT.left + gx * PLOT.cell, PLOT.y + PLOT.h - 10, PLOT.x + PLOT.left + gx * PLOT.cell, PLOT.y + PLOT.h, C.ink, 1.5);
for (let gy = 0; gy <= PLOT.rows; gy++) line(body(5), PLOT.x, PLOT.y + PLOT.top + gy * PLOT.cell, PLOT.x + 10, PLOT.y + PLOT.top + gy * PLOT.cell, C.ink, 1.5);
const gaze = polyline(GRID.map(([gx, gy]) => [PLOT.x + PLOT.left + gx * PLOT.cell, PLOT.y + PLOT.top + gy * PLOT.cell]));
const gazePath = el(body(5), 'path', { d: 'M' + gaze.pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: C.violet, 'stroke-width': 2.5, 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const gazeHead = el(body(5), 'circle', { r: 7, fill: '#fff', stroke: C.violet, 'stroke-width': 3 });
label(txt(5), PLOT.x + PLOT.w / 2, PLOT.y + PLOT.h + 40, 'pupil centre, pixels', C.grey, 'middle');
label(txt(5), s6.bx, s6.by + 362, 'reading time', C.grey);
const timeText = label(txt(5), s6.bx + BW, s6.by + 362, '', C.violet, 'end', FS, { 'font-weight': 600 });
const GZ = { u: 0 };
function trace() {
  const [x, y] = gaze.at(GZ.u);
  gazeHead.setAttribute('cx', x); gazeHead.setAttribute('cy', y);
  timeText.textContent = `${(GZ.u * READING_SECONDS).toFixed(1)} s`;
}

/* ---------- 07 web dashboard: the fields of a stored record, with values withheld, and the rule that labels it ---------- */
const s7 = STAGES[6];
const RECORD = { y0: s7.by + 30, step: 38, value: 10.5 * CH, risk: 32 };
const FIELDS = [['name', .55], ['age', .2], ['gender', .3], ['diagnose', .7], ['timestamp', .85], ['detail', .2]];   // field and the drawn length of its withheld value
const fieldRows = FIELDS.map(([name, share], r) => {
  const g = el(txt(6), 'g', {}), y = RECORD.y0 + r * RECORD.step, scored = name === 'detail';
  label(g, s7.bx, y, name, scored ? C.teal : C.ink);
  const value = el(body(6), 'rect', { x: s7.bx + RECORD.value, y: y - 20, width: 0, height: 18, rx: 3, fill: scored ? C.teal : C.rule });
  return { g, value, w: share * (BW - RECORD.value) };
});
const RULE7 = RECORD.y0 + (FIELDS.length - 1) * RECORD.step + 22;
line(body(6), s7.bx, RULE7, s7.bx + BW, RULE7, C.rule, 1.5);
const riskRows = [[`detail ≥ ${RECORD.risk}`, 'at risk', C.orange, 'url(#ahO)', RULE7 + 48], [`detail < ${RECORD.risk}`, 'no risk', C.teal, 'url(#ahT)', RULE7 + 104]].map(([rule, verdict, c, head, y]) => {
  const g = el(txt(6), 'g', {}), chipW = verdict.length * CH + 24, chipX = s7.bx + BW - chipW;
  label(g, s7.bx, y, rule, C.ink);
  el(g, 'path', { d: `M${s7.bx + rule.length * CH + 14},${y - 10} H${chipX - 12}`, stroke: c, 'stroke-width': 2, 'marker-end': head });
  chip(g, chipX, y, verdict, c);
  return g;
});

/* packets carry a result along a wire: one for each branch */
const packets = ['pdas-packet-a', 'pdas-packet-b'].map(id => {
  const g = el(svg, 'g', { id });
  el(g, 'circle', { r: 11, fill: '#fff', stroke: 'currentColor', 'stroke-width': 3 });
  el(g, 'circle', { r: 4.5, fill: 'currentColor' });
  return g;
});

const allTxt = panels.map(p => p.txt), allBody = panels.map(p => p.body), balloons = panels.map(p => p.balloon), frames0 = panels.map(p => p.g);

/* ---------- the shot ---------- */
function setup({ tl }) {
  tl.set([...allBody, ...allTxt, ...packets, gWires, ...frames0], { opacity: 0 }, 0)
    .set([gTitles, ...balloons], { opacity: 1 }, 0)
    .set(questions, { opacity: 0 }, 0)
    .set(options.map(o => o.box), { attr: { fill: '#fff', stroke: C.rule } }, 0)
    .set(options.map(o => o.radio), { attr: { stroke: C.teal } }, 0)
    .set(prompt, { opacity: 1 }, 0)
    .set(QS, { v: 0, onComplete: timer }, 0)
    .set(bars, { attr: { stroke: C.rule } }, 0)
    .set(playhead, { attr: { x1: s2.bx, x2: s2.bx } }, 0)
    .set(textWords, { attr: { fill: C.ink } }, 0)
    .set(heardWords, { opacity: 0 }, 0)
    .set(cursor, { opacity: 0, attr: { y: rowY(0) - 27 } }, 0)
    .set([...rows.flatMap(r => [...r.marks, r.verdict]), legend], { opacity: 0 }, 0)
    .set(CNT, { n: 0, onComplete: count }, 0)
    .set(WS, { u: 0, onComplete: scan }, 0)
    .set([win, faceBox, ...eyeBoxes, ...found], { opacity: 0 }, 0)
    .set(eyeBoxes, { attr: { 'stroke-width': 2.5 } }, 0)
    .set(E, { u: -.9, v: -1, onComplete: eye }, 0)
    .set(FR, { n: 0, onComplete: frames }, 0)
    .set([blob, blobBox, gCentre], { opacity: 0 }, 0)
    .set(gazePath, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(GZ, { u: 0, onComplete: trace }, 0)
    .set(gazeHead, { opacity: 0 }, 0)
    .set([...fieldRows.map(f => f.g), ...riskRows], { opacity: 0 }, 0)
    .set(fieldRows.map(f => f.value), { attr: { width: 0 } }, 0);
  options.forEach(o => o.texts.forEach((t, k) => tl.set(t, { attr: { fill: o.fills[k] } }, 0)));
}

function shots({ tl, beat, cam, enter, leave, hold }) {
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

  beat('Three tests screen a child for dyslexia, and a web dashboard keeps the records.', t => {
    tl.fromTo(frames0, { opacity: 0 }, { opacity: 1, duration: .5, stagger: .12, ease: 'expo.out', immediateRender: false }, t + .2);
    tl.fromTo(gWires, { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power1.out', immediateRender: false }, t + 1.0);
    return 2.2;
  });

  beat('An app asks spoken screening questions about common signs of dyslexia.', t => {
    leave(t, [gTitles, ...balloons]);
    cam(t, FRAMES[0], 1.6);
    enter(t + 1.3, [allBody[0], allTxt[0]], .5);
    const STEP = 1.7, first = t + 1.8;
    ITEMS.forEach(([, , chosen, share], j) => {
      const q0 = first + j * STEP, o = options[chosen];
      tl.set(questions, { opacity: 0 }, q0).set(questions[j], { opacity: 1 }, q0)
        .set(options.map(p => p.box), { attr: { fill: '#fff', stroke: C.rule } }, q0)
        .set(options.map(p => p.radio), { attr: { stroke: C.teal } }, q0);
      options.forEach(p => p.texts.forEach((text, k) => tl.set(text, { attr: { fill: p.fills[k] } }, q0)));
      tl.to(prompt, { opacity: .15, duration: .2, ease: 'sine.inOut', yoyo: true, repeat: 3, stagger: .1 }, q0 + .1)
        .fromTo(QS, { v: 0 }, { v: share, duration: 1.0, ease: 'none', onUpdate: timer, onStart: timer, immediateRender: false }, q0 + .1)
        .to(o.box, { attr: { fill: C.teal, stroke: C.teal }, duration: .2 }, q0 + 1.15)
        .to(o.radio, { attr: { stroke: '#fff' }, duration: .2 }, q0 + 1.15)
        .to(o.texts, { attr: { fill: '#fff' }, duration: .2 }, q0 + 1.15);
    });
    return first + ITEMS.length * STEP + .2 - t;
  });

  beat('In a read-aloud test the child reads a passage, and the reading is transcribed.', t => {
    const arrive = send(t, WIRES.toSpeech, C.cobalt, 1.1);
    cam(t, FRAMES[1], MOVE + .2);
    open(t + .5, 1);
    const sweep = 2.8, t0 = arrive + .3, at = x => t0 + sweep * (x - s2.bx) / BW;
    tl.to(playhead, { attr: { x1: s2.bx + BW, x2: s2.bx + BW }, duration: sweep, ease: 'none' }, t0)
      .to(bars, { attr: { stroke: C.cobalt }, duration: .12, stagger: sweep / bars.length }, t0);
    textWords.forEach((w, k) => tl.to(w, { attr: { fill: C.cobalt }, duration: .1 }, at(wordX[k])).to(w, { attr: { fill: C.ink }, duration: .2 }, at(wordEnd(k))));
    tl.to(heardWords, { opacity: 1, duration: .15, stagger: .14 }, t0 + sweep + .2);
    return t0 + sweep + .2 + HEARD.length * .14 + .3 - t;
  });

  hold();
  beat('The transcript is compared with the original text, and the differences are counted.', t => {
    const arrive = send(t, WIRES.toCompare, C.cobalt);
    cam(t, FRAMES[2], MOVE);
    open(t + .4, 2);
    const STEP = .5, t0 = arrive + .5;
    enter(t0, cursor, .2);
    let n = 0;
    rows.forEach((row, r) => {
      const at = t0 + r * STEP;
      tl.to(cursor, { attr: { y: rowY(r) - 27 }, duration: .2, ease: 'power2.out' }, at);
      enter(at + .2, row.verdict, .2);
      if (DIFF[r]) {
        enter(at + .2, row.marks, .25);
        tl.to(CNT, { n: ++n, duration: .01, onUpdate: count }, at + .25);
        if (n === 1) enter(at + .3, legend, .3);
      }
    });
    leave(t0 + rows.length * STEP + .1, cursor);
    return t0 + rows.length * STEP + .6 - t;
  });

  beat('Webcam eye tracking follows the child’s gaze while reading.', t => {
    const arrive = send(t + .3, WIRES.toEyes, C.violet, 1.2);
    cam(t, FRAMES[3], MOVE + .4);
    open(t + .7, 3);
    const t0 = arrive + .2, pass = 1.0, done = t0 + SCAN.passes * pass;
    enter(t0, win, .2);
    tl.fromTo(WS, { u: 0 }, { u: SCAN.passes, duration: SCAN.passes * pass, ease: 'none', onUpdate: scan, onStart: scan, immediateRender: false }, t0);
    leave(done, win);
    tl.fromTo(faceBox, { opacity: 0, scale: 1.25, svgOrigin: `${HEAD.x} ${HEAD.y}` }, { opacity: 1, scale: 1, duration: .4, ease: 'expo.out', immediateRender: false }, done + .1);
    enter(done + .2, found[0], .3);
    enter(done + .7, [...eyeBoxes, found[1]], .3);
    tl.to(eyeBoxes[0], { attr: { 'stroke-width': 5 }, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, done + 1.1);
    return done + 2.2 - t;
  });

  beat('In each frame the eye region is thresholded, and the centre of the pupil is located.', t => {
    const arrive = send(t, WIRES.toPupil, C.violet);
    cam(t, FRAMES[4], MOVE);
    open(t + .4, 4);
    const t0 = arrive + .4, line1 = 1.5, back = .25;
    enter(t0, blob, .3);
    tl.fromTo(blobBox, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, t0 + .4);
    enter(t0 + .7, gCentre, .25);
    const move = t0 + 1.1;
    tl.fromTo(E, { u: -.9, v: -1 }, { u: .9, duration: line1, ease: 'steps(6)', onUpdate: eye, immediateRender: false }, move)
      .to(E, { u: -.9, v: 1, duration: back, ease: 'power2.inOut', onUpdate: eye }, move + line1)
      .to(E, { u: .9, duration: line1, ease: 'steps(6)', onUpdate: eye }, move + line1 + back)
      .fromTo(FR, { n: 0 }, { n: 48, duration: 2 * line1 + back, ease: 'none', onUpdate: frames, immediateRender: false }, move);
    return move + 2 * line1 + back + .3 - t;
  });

  beat('The pupil centres of all frames are joined into the gaze path of the reading.', t => {
    const arrive = send(t, WIRES.toPath, C.violet);
    cam(t, FRAMES[5], MOVE);
    open(t + .4, 5);
    const t0 = arrive + .4, dur = 3.6;
    enter(t0, gazeHead, .2);
    tl.to(gazePath, { attr: { 'stroke-dashoffset': 0 }, duration: dur, ease: 'none' }, t0)
      .fromTo(GZ, { u: 0 }, { u: 1, duration: dur, ease: 'none', onUpdate: trace, immediateRender: false }, t0);
    return t0 + dur + .3 - t;
  });

  beat('The records are kept on a web dashboard.', t => {
    const arrive = send(t, WIRES.pathOut, C.violet, 1.2);
    send(t, WIRES.countOut, C.cobalt, 1.2, packets[1]);
    cam(t, FRAMES[6], MOVE + .2);
    open(t + .5, 6);
    const t0 = arrive + .2, STEP = .24;
    fieldRows.forEach((f, r) => {
      enter(t0 + r * STEP, f.g, .3);
      tl.to(f.value, { attr: { width: f.w }, duration: .4, ease: 'expo.out' }, t0 + r * STEP + .1);
    });
    const rules = t0 + FIELDS.length * STEP + .3;
    riskRows.forEach((g, k) => tl.fromTo(g, { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: .4, ease: 'expo.out', immediateRender: false }, rules + k * .45));
    return rules + .45 + .6 - t;
  });

  beat('', t => {
    // panel text and drawings are sized for close shots, so they are gone before the camera pulls back
    leave(t, [...allTxt, ...allBody]);
    cam(t + .3, FRAMES.over, 1.8);
    enter(t + .6, [gTitles, ...balloons], .6);
    leave(t + 3.2, [...frames0, gWires]);
    return 3.6;
  });
}

  return Film.run({ svg, sub, open: FRAMES.over, setup, shots });
}
