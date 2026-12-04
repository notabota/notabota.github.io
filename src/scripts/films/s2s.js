import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Two phones scan one code, then part to make room for the engine between them: a lane through a row of four
   stage cells. Speech to sign runs left to right through its row; sign to speech runs right to left through its
   own row in the same place, and one row shows at a time. A row with both phones is wider than a frame may be,
   so a row shot holds the row and one phone, and the other phone lies wholly outside it. The film closes where
   the phones scanned: both rows, drawn small, lie between them on two lanes, and a message crosses each at once. */
const CH = FS * 0.6;                                         // advance of one IBM Plex Mono character at FS
const PH = { w: 170, h: 320, y: 190, r: 24, inset: 6, side: 14, end: 36 };
const QR = { cell: 14, n: 13, finder: 5, mini: 7, margin: 10 };
QR.size = QR.cell * QR.n;
const SIGHT = 191;                                           // length of the sight line from each phone to the code while they scan
const CELL = { w: 152, h: 200, gap: 20, inset: 6, tuck: 12 };   // tuck: how far inside a cell edge a message starts and ends
const GAP = 62;                                              // between a phone and the nearest cell: an end label's overhang and a frame margin
const PAD = 20;                                              // frame margin of a row shot
const A = { x: 0 };
const ROWX = A.x + PH.w + GAP;
const B = { x: ROWX + 4 * CELL.w + 3 * CELL.gap + GAP };
const JOINED = A.x + PH.w + 2 * SIGHT + QR.size + 2 * QR.margin - B.x;   // offset of phone B from its place while the phones scan
const MID = A.x + PH.w + SIGHT + QR.margin + QR.size / 2;    // centre of the code
const CY = PH.y + PH.h / 2;                                  // the centre line of both phones, of the lanes and of the cells
const cellX = place => ROWX + CELL.w / 2 + place * (CELL.w + CELL.gap);   // centre of the cell `place` cells from phone A
const screen = p => ({ x: p.x + PH.side, y: PH.y + PH.end, w: PH.w - 2 * PH.side, h: PH.h - 2 * PH.end });
const SA = screen(A), SB = screen(B);
const AC = SA.x + SA.w / 2, BC = SB.x + SB.w / 2;
const WHO_Y = PH.y - 24;                                     // baseline of the phone labels
const VF = { w: 116, h: 116, tick: 20 };                     // the camera viewfinder on a screen during the scan
const AV = { head: SB.y + 32, r: 18, shoulder: SB.y + 72, hip: SB.y + 154, half: 38, elbow: 52, hand: 9 };
const SPEED = 160;                                           // a message's speed along a lane, world units per second

/* the eight stages of the engine in the order a message passes them; each name is one label set on two lines */
const STAGES = {
  speech: [['speech', 'recognition'], ['ASL', 'grammar'], ['sign', 'script'], ['IK', 'retargeting']],
  sign: [['body', 'tracking'], ['sign', 'segmentation'], ['sign', 'recognition'], ['speech', 'synthesis']],
};
/* a label is wider than its cell, so labels alternate above and below the row */
const LABEL = { leading: 38, off: 16, cap: FS * 0.72, descent: FS * 0.25 };
const reach = names => Math.max(CELL.w, ...names.map(n => n.length * CH)) / 2;
const placed = [...STAGES.speech.map((names, k) => ({ names, place: k })), ...STAGES.sign.map((names, k) => ({ names, place: 3 - k }))];
for (const a of placed) for (const b of placed) {
  if (b.place === a.place + 2 && reach(a.names) + reach(b.names) + CH > cellX(b.place) - cellX(a.place)) throw new Error('S2S stage labels on one side of the row touch');
}
const ROW = {
  left: Math.min(...placed.map(s => cellX(s.place) - reach(s.names))),
  right: Math.max(...placed.map(s => cellX(s.place) + reach(s.names))),
  top: CY - CELL.h / 2 - LABEL.off - LABEL.leading - LABEL.cap,
  bottom: CY + CELL.h / 2 + LABEL.off + LABEL.cap + LABEL.leading + LABEL.descent,
};

const WAVE = [.35, .6, .9, .5, .75, 1, .65, .85, .45, .7, .4, .55, .3], WSTEP = 9, WBAR = 5;
const IN = { half: 56 };                                     // the spoken waveform, centred on screen A
const OUT = { spk: SA.y + 58, s: .6, y: SA.y + 164, half: 44, step: .09 };   // the speaker glyph and the played waveform under it; step: seconds per bar
const HAND = { s: 1.25, wrist: [BC - 1, CY + 52], width: 14, swing: 9, lag: .07, vf: { w: 116, h: 176 } };   // lag: seconds the landmarks run behind the hand
const TRAIL = { n: 8, lag: .03, r: 7, taper: .6, settle: .1 };   // dots behind the signing hand, each lag seconds behind the last; settle: seconds after a stroke at which the trail is still drawn out

/* inside the cells a word is a block; the illustrative sentence has three, and the tinted one is its question
   word, first as spoken and last in sign order */
const BLK = { w: 34, h: 16, gap: 8 };
const SLOT = [-1, 0, 1].map(k => k * (BLK.w + BLK.gap));     // three word slots across a cell, from its centre
const SIGN_SLOT = [2, 0, 1];                                 // the slot each spoken word takes in sign order
const DIM = .35;                                             // opacity of a stage's drawing before a message reaches it
const TINT = .25;                                            // fill opacity of a marked shape

/* the closing shot: one lane per direction between the joined phones, each through its four stages drawn as
   small cells, and the settings the engine serves in a row under the phones */
const TALK = { lane: 56, cell: 72, pitch: 120, inset: 5, left: A.x + PH.w, right: B.x + JOINED, cross: 1.3 };   // cross: seconds a message takes between the phones
const USES = { names: ['face-to-face', 'class', 'call'], gap: 64, y: PH.y + PH.h + 50 };
USES.w = USES.names.reduce((w, name) => w + name.length * CH, 0) + (USES.names.length - 1) * USES.gap;

const FRAMES = {
  open: frame(MID - QR.size / 2, CY - QR.size / 2, MID + QR.size / 2, CY + QR.size / 2 + 50, 100),
  wide: frame(A.x, WHO_Y - FS, B.x + JOINED + PH.w, PH.y + PH.h, 26),
  rowA: frame(A.x, ROW.top, ROW.right, ROW.bottom, PAD),
  rowB: frame(ROW.left, ROW.top, B.x + PH.w, ROW.bottom, PAD),
  talk: frame(A.x, WHO_Y - FS, B.x + JOINED + PH.w, USES.y + LABEL.descent, 26),
};
/* a row shot leaves the other phone wholly out of frame */
const [rax, , raw] = FRAMES.rowA.split(' ').map(Number), [rbx] = FRAMES.rowB.split(' ').map(Number);
if (rax + raw >= B.x || rbx <= A.x + PH.w) throw new Error('S2S row shots reach the other phone');

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const at = (x, y) => `translate(${x},${y})`;
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const stroked = (p, d, stroke, w = 2, extra = {}) => el(p, 'path', Object.assign({ d, fill: 'none', stroke, 'stroke-width': w }, extra));
const corners = (p, cx, cy, w, h, color, L = VF.tick) => {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  return stroked(p, `M${x0},${y0 + L} V${y0} H${x0 + L} M${x1 - L},${y0} H${x1} V${y0 + L} M${x1},${y1 - L} V${y1} H${x1 - L} M${x0 + L},${y1} H${x0} V${y1 - L}`, color, 2.5);
};
const waveBars = (p, cx, cy, half, heights, fill, step = WSTEP, bar = WBAR) => heights.map((h, k) => el(p, 'rect', { x: cx - (heights.length - 1) * step / 2 + k * step - bar / 2, y: cy - half * h, width: bar, height: 2 * half * h, rx: bar / 2, fill }));
const block = (p, x, y, color, marked, w = BLK.w) => el(p, 'rect', { x: x - w / 2, y: y - BLK.h / 2, width: w, height: BLK.h, rx: 3, fill: marked ? color : '#fff', 'fill-opacity': marked ? TINT : 1, stroke: color, 'stroke-width': 1.5 });

/* a fixed bit pattern for the illustrative code: three finder squares, a clear separator, deterministic fill */
const FINDERS = [[0, 0], [QR.n - QR.finder, 0], [0, QR.n - QR.finder]];
/* the finder whose square or separator holds a cell, or -1 */
const finderAt = (i, j) => FINDERS.findIndex(([a, b]) => i - a >= -1 && i - a <= QR.finder && j - b >= -1 && j - b <= QR.finder);
const qrOn = (i, j) => {
  const f = finderAt(i, j), F = QR.finder;
  if (f < 0) return ((i * 7 + j * 13) * 37 % 100) > 48;
  const u = i - FINDERS[f][0], v = j - FINDERS[f][1];
  return u >= 0 && v >= 0 && u < F && v < F && Math.min(u, v, F - 1 - u, F - 1 - v) !== 1;
};
/* the cells of each finder square, and the data modules column by column; a module is an outlined square */
function drawQR(p, cx, cy, cell, color) {
  const x = cx - cell * QR.n / 2, y = cy - cell * QR.n / 2, finders = FINDERS.map(() => []), modules = [];
  for (let i = 0; i < QR.n; i++) for (let j = 0; j < QR.n; j++) {
    if (!qrOn(i, j)) continue;
    const f = finderAt(i, j);
    (f < 0 ? modules : finders[f]).push(el(p, 'rect', { x: x + i * cell + 1, y: y + j * cell + 1, width: cell - 2, height: cell - 2, fill: color }));
  }
  return { finders, modules };
}
const gQR = group('s2s-qr');
const CODE = { x: MID - QR.size / 2 - QR.margin, y: CY - QR.size / 2 - QR.margin, w: QR.size + 2 * QR.margin };
el(gQR, 'rect', { x: CODE.x, y: CODE.y, width: CODE.w, height: CODE.w, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gQR, 'rect', { x: CODE.x + 6, y: CODE.y + 6, width: CODE.w - 12, height: CODE.w - 12, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
const code = drawQR(gQR, MID, CY, QR.cell, C.ink);
const codeTag = label(gQR, MID, CY + QR.size / 2 + 50, 'QR code', C.ink, 'middle');
const codeParts = [...code.finders.flat(), ...code.modules, codeTag];

/* the lane: double rails between the phones, which pass behind the cells and run on past the edge of a row
   shot, and for each direction a set of chevrons along the centre line that point the way a message runs */
const LANE = { half: 10, every: 40 };
const gRails = group('s2s-rails');
gRails.dataset.bleed = '';
for (const dy of [-LANE.half, LANE.half]) line(gRails, A.x + PH.w, CY + dy, B.x, CY + dy, C.ink, 2);
function chevrons(id, dir) {
  const g = group(id);
  g.dataset.bleed = '';
  for (let x = A.x + PH.w + LANE.every / 2; x < B.x; x += LANE.every) stroked(g, `M${x - 3 * dir},${CY - 5} L${x + 3 * dir},${CY} L${x - 3 * dir},${CY + 5}`, C.rule, 1.5);
  return g;
}
const gSpeechWay = chevrons('s2s-speechWay', 1), gSignWay = chevrons('s2s-signWay', -1);

/* a stage cell: a double outline and its label; `icon` holds the stage's drawing, with the cell's
   centre as its origin */
function stage(row, names, place, color) {
  const cx = cellX(place), x = cx - CELL.w / 2, y = CY - CELL.h / 2, above = place % 2 === 0;
  const g = el(row, 'g', {});
  const outline = [el(g, 'rect', { x, y, width: CELL.w, height: CELL.h, rx: 4, fill: '#fff', stroke: C.grey, 'stroke-width': 2 }),
    el(g, 'rect', { x: x + CELL.inset, y: y + CELL.inset, width: CELL.w - 2 * CELL.inset, height: CELL.h - 2 * CELL.inset, rx: 2, fill: 'none', stroke: C.grey, 'stroke-width': 1 })];
  const text = el(g, 'text', { 'font-size': FS, fill: C.grey });
  names.forEach((name, k) => {
    if (k) text.appendChild(document.createTextNode(' '));
    const baseline = above ? y - LABEL.off - (names.length - 1 - k) * LABEL.leading : y + CELL.h + LABEL.off + LABEL.cap + k * LABEL.leading;
    el(text, 'tspan', { x: cx - name.length * CH / 2, y: baseline }, name);
  });
  return { g, outline, text, color, cx, icon: el(g, 'g', { transform: at(cx, CY) }) };
}
const gSpeechRow = group('s2s-speechRow'), gSignRow = group('s2s-signRow');
const speech = STAGES.speech.map((names, k) => stage(gSpeechRow, names, k, C.cobalt));
const sign = STAGES.sign.map((names, k) => stage(gSignRow, names, 3 - k, C.violet));
const stages = [...speech, ...sign];

/* speech recognition: the speech arrives as a waveform, one cluster of bars per word, and each cluster becomes
   its word */
const HEARD = { y: -40, half: 24, n: 4, step: 8, words: 44 };
const heard = SLOT.map((x, k) => waveBars(speech[0].icon, x, HEARD.y, HEARD.half, Array.from({ length: HEARD.n }, (_, j) => WAVE[(k * HEARD.n + j) % WAVE.length]), C.cobalt, HEARD.step));
const heardMarks = SLOT.map(x => stroked(speech[0].icon, `M${x - 5},-2 L${x},5 L${x + 5},-2`, C.rule, 2));
const words = SLOT.map((x, k) => block(speech[0].icon, x, HEARD.words, C.cobalt, k === 0));

/* ASL grammar: one mark per grammar rule, and the words taking sign order */
const RULES = { n: 5, y: -58, size: 12, pitch: 22, row: 22 };
const ruleMarks = Array.from({ length: RULES.n }, (_, k) => el(speech[1].icon, 'rect', { x: (k - (RULES.n - 1) / 2) * RULES.pitch - RULES.size / 2, y: RULES.y - RULES.size / 2, width: RULES.size, height: RULES.size, rx: 2, fill: '#fff', stroke: C.cobalt, 'stroke-width': 1.5 }));
const ordered = SLOT.map((x, k) => ({ r: block(speech[1].icon, x, RULES.row, C.cobalt, k === 0), dx: SLOT[SIGN_SLOT[k]] - x, back: SIGN_SLOT[k] > k }));

/* sign script: each sign in sign order is looked up as a line of notation symbols for its hand shape, its
   orientation and its movement; the symbols are illustrative */
const SCRIPT = { rows: [-54, 0, 54], gloss: -48, glossW: 30, x: [-14, 16, 46], rule: 13 };
const SYMBOLS = [
  ['M-7,-8 V3 Q-7,8 0,8 Q7,8 7,3 V-8 M0,-8 V1', 'M0,8 V-8 M-5,-3 L0,-8 L5,-3', 'M-8,5 Q0,-11 8,5 M3,4 H8 V-1'],
  ['M-6,8 H6 M0,8 V-9', 'M-6,6 L6,-6 M-1,-6 H6 V1', 'M-8,5 L-3,-5 L3,5 L8,-5'],
  ['M-7,0 A7,7 0 1 0 7,0 A7,7 0 1 0 -7,0', 'M8,0 H-8 M-3,-5 L-8,0 L-3,5', 'M-8,-4 H8 M-8,4 H8 M4,-8 L8,-4 L4,0'],
];
const lookups = SCRIPT.rows.map((y, k) => {
  line(speech[2].icon, SCRIPT.x[0] - 12, y + SCRIPT.rule, SCRIPT.x[2] + 12, y + SCRIPT.rule, C.rule, 1);
  return { gloss: block(speech[2].icon, SCRIPT.gloss, y, C.cobalt, k === SIGN_SLOT[0], SCRIPT.glossW),
    symbols: SYMBOLS[k].map((d, i) => stroked(speech[2].icon, d, C.ink, 2, { transform: at(SCRIPT.x[i], y), 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 })) };
});

/* IK retargeting: an arm of two bones hung from a fixed shoulder; a target marks where the script puts the
   wrist, and the bones turn until the wrist reaches it. Angles are in degrees from the x axis. */
const IK = { s: [-34, -32], bone: 60, rest: [80, -15], poses: [[100, -50], [68, 12], [86, -32]] };
const along = (deg, len) => [len * Math.cos(deg * Math.PI / 180), len * Math.sin(deg * Math.PI / 180)];
const joints = ([u, f]) => {
  const [ex, ey] = along(u, IK.bone), [wx, wy] = along(f, IK.bone);
  return { e: [IK.s[0] + ex, IK.s[1] + ey], w: [IK.s[0] + ex + wx, IK.s[1] + ey + wy] };
};
const REST_ARM = joints(IK.rest);
const bone = (p, a, b) => line(p, a[0], a[1], b[0], b[1], C.cobalt, 2.5, { 'stroke-linecap': 'round' });
const joint = (p, c) => el(p, 'circle', { cx: c[0], cy: c[1], r: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
const gIK = speech[3].icon;
stroked(gIK, `M${IK.s[0] - 14},${IK.s[1] - 12} h28 M${IK.s[0]},${IK.s[1] - 12} V${IK.s[1]}` + [-10, -2, 6, 14].map(dx => ` M${IK.s[0] + dx},${IK.s[1] - 12} l-5,-6`).join(''), C.ink, 1.5);
const upperArm = el(gIK, 'g', {});
bone(upperArm, IK.s, REST_ARM.e);
const foreArm = el(upperArm, 'g', {});                        // turns with the upper arm and about the elbow
bone(foreArm, REST_ARM.e, REST_ARM.w);
el(foreArm, 'circle', { cx: REST_ARM.w[0], cy: REST_ARM.w[1], r: 5, fill: C.cobalt });
joint(upperArm, REST_ARM.e);
joint(gIK, IK.s);
const target = el(gIK, 'g', {});
el(target, 'circle', { r: 9, fill: 'none', stroke: C.ink, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' });
stroked(target, 'M-13,0 H13 M0,-13 V13', C.ink, 1);

/* the signer's hand: wrist, knuckles and finger joints, and the bones between them */
const HAND_PTS = [[0, 0], [-16, -8], [-24, -20], [-28, -32], [-30, -42], [-10, -30], [-12, -48], [-13, -60], [-14, -70], [0, -32], [0, -52], [0, -65], [0, -76], [10, -30], [12, -48], [13, -60], [14, -70], [19, -24], [24, -38], [27, -48], [29, -56]];
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [0, 9], [9, 10], [10, 11], [11, 12], [0, 13], [13, 14], [14, 15], [15, 16], [0, 17], [17, 18], [18, 19], [19, 20], [5, 9], [9, 13], [13, 17]];

/* body tracking: the landmarks found on the hand in the camera frame, which follow it */
const MARKS = { s: 1.4, wrist: [0, 54] };
const gMarks = el(sign[0].icon, 'g', {});
const mp = HAND_PTS.map(([x, y]) => [MARKS.wrist[0] + x * MARKS.s, MARKS.wrist[1] + y * MARKS.s]);
BONES.forEach(([a, b]) => line(gMarks, mp[a][0], mp[a][1], mp[b][0], mp[b][1], C.violet, 1.5));
mp.forEach(([x, y]) => el(gMarks, 'circle', { cx: x, cy: y, r: 3.2, fill: C.violet }));

/* sign segmentation: a strip of camera frames under the tagger's signal, which peaks where one sign ends and
   the next begins; the strip is cut at the peaks into one clip per sign */
const CUT = { n: [2, 3, 2], pitch: 18, w: 14, h: 24, y: 6, part: 6, base: -30, peak: -58, slope: 11, clip: 30 };
CUT.frames = CUT.n.reduce((a, b) => a + b, 0);
const frameX = i => (i - (CUT.frames - 1) / 2) * CUT.pitch;
const clips = [], bounds = [];
CUT.n.forEach((n, c) => {
  const first = CUT.n.slice(0, c).reduce((a, b) => a + b, 0), g = el(sign[1].icon, 'g', {});
  if (c) bounds.push(frameX(first) - CUT.pitch / 2);
  const frames = Array.from({ length: n }, (_, j) => el(g, 'rect', { x: frameX(first + j) - CUT.w / 2, y: CUT.y - CUT.h / 2, width: CUT.w, height: CUT.h, rx: 2, fill: C.violet, 'fill-opacity': 0, stroke: C.violet, 'stroke-width': 1.5 }));
  const bracket = stroked(g, `M${frameX(first) - CUT.w / 2},${CUT.clip} v8 H${frameX(first + n - 1) + CUT.w / 2} v-8`, C.violet, 2);
  clips.push({ g, frames, bracket, dx: (c - (CUT.n.length - 1) / 2) * CUT.part });
});
const signal = stroked(sign[1].icon, `M${frameX(0) - CUT.pitch / 2},${CUT.base}` + bounds.map(x => ` L${x - CUT.slope},${CUT.base} L${x},${CUT.peak} L${x + CUT.slope},${CUT.base}`).join('') + ` L${frameX(CUT.frames - 1) + CUT.pitch / 2},${CUT.base}`, C.violet, 2, { 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const cuts = bounds.map(x => line(sign[1].icon, x, CUT.peak, x, CUT.y + CUT.h / 2 + 4, C.ink, 1.5, { 'stroke-dasharray': '3 3' }));

/* sign recognition: a window sweeps the stacked frames of one clip, as a 3D convolution does, and the scores
   of the candidate signs grow until one leads */
const REC = { x: -30, y: -64, w: 48, h: 34, dx: 6, dy: -5, n: 3, win: 14, in: 4, rows: [8, 28, 48, 68], bar: 10, x0: -30, run: 86, scores: [.3, .92, .5, .18] };
REC.best = REC.scores.indexOf(Math.max(...REC.scores));
const gRec = sign[2].icon;
for (let k = REC.n - 1; k >= 0; k--) el(gRec, 'rect', { x: REC.x + k * REC.dx, y: REC.y + k * REC.dy, width: REC.w, height: REC.h, rx: 2, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
const windowBox = el(gRec, 'rect', { x: REC.x + REC.in, y: REC.y + REC.in, width: REC.win, height: REC.win, fill: 'none', stroke: C.violet, 'stroke-width': 2.5 });
stroked(gRec, `M-6,${REC.y + REC.h + 8} L0,${REC.y + REC.h + 15} L6,${REC.y + REC.h + 8}`, C.rule, 2);
const scores = REC.rows.map((y, k) => {
  line(gRec, REC.x0, y, REC.x0 + REC.run, y, C.rule, 1);
  return { tick: el(gRec, 'rect', { x: REC.x0 - 26, y: y - REC.bar / 2, width: REC.bar, height: REC.bar, rx: 2, fill: C.violet, 'fill-opacity': 0, stroke: C.violet, 'stroke-width': 1.5 }),
    bar: el(gRec, 'rect', { x: REC.x0, y: y - REC.bar / 2, width: REC.run * REC.scores[k], height: REC.bar, rx: 2, fill: C.rule }) };
});

/* speech synthesis: joining words turn the recognised signs into a sentence, one of four voice tones is
   chosen, and the sentence becomes a waveform */
const SAY = { y: -58, w: 26, join: 10, tones: 4, tone: 2, toneY: -10, r: 9, pitch: 26, wave: 48, half: 28 };
const gSay = sign[3].icon;
SLOT.forEach(x => block(gSay, x, SAY.y, C.violet, false, SAY.w));
const joins = SLOT.slice(1).map((x, k) => block(gSay, (x + SLOT[k]) / 2, SAY.y, C.grey, false, SAY.join));
const toneX = k => (k - (SAY.tones - 1) / 2) * SAY.pitch;
const tones = Array.from({ length: SAY.tones }, (_, k) => el(gSay, 'circle', { cx: toneX(k), cy: SAY.toneY, r: SAY.r, fill: '#fff', stroke: C.violet, 'stroke-width': 1.5 }));
const chooser = el(gSay, 'circle', { cx: toneX(0), cy: SAY.toneY, r: SAY.r + 4, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 });
const voiced = waveBars(gSay, 0, SAY.wave, SAY.half, WAVE, C.violet);

/* the closing lanes: rails and chevrons as on the row's lane, and four small cells per direction in the order a
   message passes them */
const gTalk = group('s2s-talk');
const lanes = [{ dir: 1, y: CY - TALK.lane, color: C.cobalt }, { dir: -1, y: CY + TALK.lane, color: C.violet }].map(({ dir, y, color }) => {
  for (const dy of [-LANE.half, LANE.half]) line(gTalk, TALK.left, y + dy, TALK.right, y + dy, C.ink, 2);
  for (let x = TALK.left + LANE.every / 2; x < TALK.right; x += LANE.every) stroked(gTalk, `M${x - 3 * dir},${y - 5} L${x + 3 * dir},${y} L${x - 3 * dir},${y + 5}`, C.rule, 1.5);
  const cells = [-1.5, -.5, .5, 1.5].map(k => {
    const cx = MID + dir * k * TALK.pitch, x = cx - TALK.cell / 2, top = y - TALK.cell / 2;
    return { cx, outline: [el(gTalk, 'rect', { x, y: top, width: TALK.cell, height: TALK.cell, rx: 4, fill: '#fff', stroke: C.grey, 'stroke-width': 2 }),
      el(gTalk, 'rect', { x: x + TALK.inset, y: top + TALK.inset, width: TALK.cell - 2 * TALK.inset, height: TALK.cell - 2 * TALK.inset, rx: 2, fill: 'none', stroke: C.grey, 'stroke-width': 1 })] };
  });
  return { y, color, from: dir > 0 ? TALK.left : TALK.right, to: dir > 0 ? TALK.right : TALK.left, cells };
});
const gUses = group('s2s-uses');
const uses = USES.names.map((name, k) => label(gUses, MID - USES.w / 2 + USES.names.slice(0, k).reduce((w, n) => w + n.length * CH + USES.gap, 0), USES.y, name, C.ink));

/* the phones: a double outline, a tinted screen, an earpiece slot and a home bar; each label is aligned to its
   phone's outer edge */
function phone(p, x, who, outer) {
  el(p, 'rect', { x, y: PH.y, width: PH.w, height: PH.h, rx: PH.r, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(p, 'rect', { x: x + PH.inset, y: PH.y + PH.inset, width: PH.w - 2 * PH.inset, height: PH.h - 2 * PH.inset, rx: PH.r - PH.inset, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
  el(p, 'rect', { x: x + PH.side, y: PH.y + PH.end, width: PH.w - 2 * PH.side, height: PH.h - 2 * PH.end, rx: 3, fill: C.pale, stroke: C.rule, 'stroke-width': 1.5 });
  line(p, x + PH.w / 2 - 22, PH.y + PH.end / 2 + 2, x + PH.w / 2 + 22, PH.y + PH.end / 2 + 2, C.ink, 2, { 'stroke-linecap': 'round' });
  line(p, x + PH.w / 2 - 30, PH.y + PH.h - PH.end / 2 - 2, x + PH.w / 2 + 30, PH.y + PH.h - PH.end / 2 - 2, C.ink, 2, { 'stroke-linecap': 'round' });
  return label(p, outer === 'start' ? x : x + PH.w, WHO_Y, who, C.ink, outer);
}
/* the scan: a viewfinder with the code on a screen and a dashed sight line to the code, which turn teal once
   the two phones are joined */
function scan(p, cx, x1, x2) {
  return { sight: line(p, x1, CY, x2, CY, C.cobalt, 2, { 'stroke-dasharray': '6 6' }), finder: corners(p, cx, CY, VF.w, VF.h, C.cobalt), cells: Object.values(drawQR(p, cx, CY, QR.mini, C.cobalt)).flat(2) };
}
const gPhoneA = group('s2s-phoneA');
const whoA = phone(gPhoneA, A.x, 'hearing person', 'start');
const gScanA = group('s2s-scanA');
const scanA = scan(gScanA, AC, CODE.x, A.x + PH.w);
/* phone B and its half of the scan move together between the place where the phones scan and its own place */
const gSideB = group('s2s-sideB');
const gPhoneB = el(gSideB, 'g', {});
const whoB = phone(gPhoneB, B.x, 'Deaf person', 'end');
const gScanB = el(gSideB, 'g', {});
const scanB = scan(gScanB, BC, CODE.x + CODE.w - JOINED, B.x);
const scanned = { cells: [...scanA.cells, ...scanB.cells], strokes: [scanA.sight, scanA.finder, scanB.sight, scanB.finder] };

/* phone A: speech in as a waveform; speech out as a waveform that a playhead plays under a speaker */
const gWave = group('s2s-wave');
const bars = waveBars(gWave, AC, CY, IN.half, WAVE, C.cobalt);
const gSpeak = group('s2s-speaker');
const SPK = AC - 9 * OUT.s;                                   // the glyph spans SPK - 30 s to SPK + 48 s, centred on the screen
el(gSpeak, 'path', { d: `M${SPK - 30 * OUT.s},${OUT.spk - 14 * OUT.s} h${18 * OUT.s} l${24 * OUT.s},${-22 * OUT.s} v${72 * OUT.s} l${-24 * OUT.s},${-22 * OUT.s} h${-18 * OUT.s} z`, fill: '#fff', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' });
const arcs = [22, 40].map(r => r * OUT.s).map(r => stroked(gSpeak, `M${SPK + 8 * OUT.s + r * Math.cos(-.8)},${OUT.spk + r * Math.sin(-.8)} A${r},${r} 0 0 1 ${SPK + 8 * OUT.s + r * Math.cos(.8)},${OUT.spk + r * Math.sin(.8)}`, C.cobalt, 2.5, { 'stroke-linecap': 'round' }));
const played = waveBars(gSpeak, AC, OUT.y, OUT.half, WAVE, C.rule);
const PLAY = { x: AC - WAVE.length * WSTEP / 2, run: WAVE.length * WSTEP };
const playhead = line(gSpeak, PLAY.x, OUT.y - OUT.half - 8, PLAY.x, OUT.y + OUT.half + 8, C.ink, 1.5);

/* phone B: a signing 3D character drawn as a wireframe with no facial features, and the signer's hand in the
   camera's viewfinder */
const gAvatar = group('s2s-avatar');
el(gAvatar, 'circle', { cx: BC, cy: AV.head, r: AV.r, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gAvatar, 'ellipse', { cx: BC, cy: AV.head, rx: AV.r, ry: AV.r / 3, fill: 'none', stroke: C.rule, 'stroke-width': 1 });
el(gAvatar, 'ellipse', { cx: BC, cy: AV.head, rx: AV.r / 2.5, ry: AV.r, fill: 'none', stroke: C.rule, 'stroke-width': 1 });
line(gAvatar, BC, AV.head + AV.r, BC, AV.shoulder, C.ink, 2);
el(gAvatar, 'path', { d: `M${BC - AV.half},${AV.hip} L${BC - AV.half},${AV.shoulder + 16} Q${BC - AV.half},${AV.shoulder} ${BC - AV.half + 16},${AV.shoulder} H${BC + AV.half - 16} Q${BC + AV.half},${AV.shoulder} ${BC + AV.half},${AV.shoulder + 16} L${BC + AV.half},${AV.hip}`, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
/* contour lines round the torso, as on a wireframe model */
for (let y = AV.shoulder + 28; y < AV.hip; y += 22) stroked(gAvatar, `M${BC - AV.half},${y} Q${BC},${y + 9} ${BC + AV.half},${y}`, C.rule, 1);
line(gAvatar, BC, AV.shoulder + 6, BC, AV.hip, C.rule, 1, { 'stroke-dasharray': '2 4' });
/* arms are drawn over the torso with a white underlay, so they read as held in front of it */
const limb = (p, d) => { stroked(p, d, '#fff', 8, { 'stroke-linecap': 'round' }); stroked(p, d, C.ink, 2, { 'stroke-linecap': 'round' }); };
const SHO = { l: [BC - AV.half + 5, AV.shoulder + 8], r: [BC + AV.half - 5, AV.shoulder + 8] };
const ELB = { l: [BC - AV.half - 8, AV.shoulder + AV.elbow], r: [BC + AV.half + 8, AV.shoulder + AV.elbow] };
const REST = { l: [BC - 16, AV.shoulder + 20], r: [BC + 16, AV.shoulder + 20] };
limb(gAvatar, `M${SHO.l[0]},${SHO.l[1]} L${ELB.l[0]},${ELB.l[1]} M${SHO.r[0]},${SHO.r[1]} L${ELB.r[0]},${ELB.r[1]}`);
/* the trail: dots that turn about the elbow as the right hand does, each a little later than the one before;
   at rest they lie under the hand */
const trail = Array.from({ length: TRAIL.n }, (_, k) => el(gAvatar, 'circle', { cx: REST.r[0], cy: REST.r[1], r: TRAIL.r - TRAIL.taper * k, fill: C.cobalt, opacity: .9 - .08 * k }));
if (TRAIL.r >= AV.hand) throw new Error('S2S trail dots show round the resting hand');
const forearm = (e, h) => {
  const g = el(gAvatar, 'g', {});
  limb(g, `M${e[0]},${e[1]} L${h[0]},${h[1]}`);
  el(g, 'circle', { cx: h[0], cy: h[1], r: AV.hand, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 });
  return g;
};
const armL = forearm(ELB.l, REST.l), armR = forearm(ELB.r, REST.r);

/* every bone drawn wide in ink and again narrower in white leaves the outline of the hand */
const gHand = group('s2s-hand');
corners(gHand, BC, CY + 4, HAND.vf.w, HAND.vf.h, C.violet);
const hp = HAND_PTS.map(([x, y]) => [HAND.wrist[0] + x * HAND.s, HAND.wrist[1] + y * HAND.s]);
const gHandShape = el(gHand, 'g', {});
for (const [stroke, w] of [[C.ink, HAND.width], ['#fff', HAND.width - 3]]) BONES.forEach(([a, b]) => line(gHandShape, hp[a][0], hp[a][1], hp[b][0], hp[b][1], stroke, w, { 'stroke-linecap': 'round' }));

/* a token carries one message along a lane; the closing shot has one on each lane */
const tokens = ['s2s-token', 's2s-reply'].map(id => {
  const g = el(svg, 'g', { id });
  el(g, 'circle', { r: 10, fill: '#fff', stroke: 'currentColor', 'stroke-width': 2.5 });
  el(g, 'circle', { r: 4, fill: 'currentColor' });
  return g;
});
const token = tokens[0];

/* ---------- the shot ---------- */
function setup({ tl }) {
  const centred = { transformOrigin: '50% 50%', smoothOrigin: false };
  tl.set([gPhoneA, gPhoneB, gScanA, gScanB, gRails, gSpeechWay, gSignWay, ...stages.map(s => s.g), gWave, gSpeak, gAvatar, gHand, gTalk, ...uses, ...tokens], { opacity: 0 }, 0)
    .set([gQR, whoA, whoB], { opacity: 1 }, 0)
    .set(codeParts, { opacity: 0 }, 0)
    .set(gSideB, { x: JOINED }, 0)
    .set(scanned.cells, { attr: { fill: C.cobalt } }, 0)
    .set(scanned.strokes, { attr: { stroke: C.cobalt } }, 0)
    .set(gAvatar, { x: 0 }, 0)
    .set([...stages, ...lanes.flatMap(l => l.cells)].flatMap(s => s.outline), { attr: { stroke: C.grey } }, 0)
    .set(stages.map(s => s.outline[0]), { attr: { 'stroke-width': 2 } }, 0)
    .set(stages.map(s => s.text), { attr: { fill: C.grey } }, 0)
    .set(stages.map(s => s.icon), { opacity: DIM }, 0)
    .set(bars, Object.assign({ scaleY: 1 }, centred), 0)
    .set(heard.flat(), Object.assign({ scaleY: .15 }, centred), 0)
    .set(heardMarks, { attr: { stroke: C.rule } }, 0)
    .set(words, Object.assign({ scale: 0 }, centred), 0)
    .set(ruleMarks, { attr: { fill: '#fff' } }, 0)
    .set(ordered.map(o => o.r), { x: 0, y: 0 }, 0)
    .set(lookups.map(l => l.gloss), { attr: { 'stroke-width': 1.5 } }, 0)
    .set(lookups.flatMap(l => l.symbols), { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(upperArm, { rotation: 0, svgOrigin: `${IK.s[0]} ${IK.s[1]}`, smoothOrigin: false }, 0)
    .set(foreArm, { rotation: 0, svgOrigin: `${REST_ARM.e[0]} ${REST_ARM.e[1]}`, smoothOrigin: false }, 0)
    .set(target, { x: REST_ARM.w[0], y: REST_ARM.w[1], opacity: 0 }, 0)
    .set(gMarks, { rotation: 0, svgOrigin: `${MARKS.wrist[0]} ${MARKS.wrist[1]}`, smoothOrigin: false }, 0)
    .set(clips.flatMap(c => c.frames), { attr: { 'fill-opacity': 0 } }, 0)
    .set(clips.map(c => c.g), { x: 0 }, 0)
    .set(clips.map(c => c.bracket), { opacity: 0 }, 0)
    .set(signal, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(cuts, { scaleY: 0, transformOrigin: '50% 0%', smoothOrigin: false }, 0)
    .set(windowBox, { x: 0, y: 0 }, 0)
    .set(scores.map(s => s.bar), { scaleX: 0, transformOrigin: '0% 50%', smoothOrigin: false, attr: { fill: C.rule } }, 0)
    .set(scores.map(s => s.tick), { attr: { 'fill-opacity': 0 } }, 0)
    .set(joins, Object.assign({ scale: 0 }, centred), 0)
    .set(tones, { attr: { fill: '#fff' } }, 0)
    .set(chooser, { x: 0 }, 0)
    .set(voiced, Object.assign({ scaleY: .12 }, centred), 0)
    .set(played, Object.assign({ scaleY: .12, attr: { fill: C.rule } }, centred), 0)
    .set(playhead, { x: 0, opacity: 0 }, 0)
    .set(arcs, { opacity: 1 }, 0)
    .set(armL, { rotation: 0, svgOrigin: `${ELB.l[0]} ${ELB.l[1]}`, smoothOrigin: false }, 0)
    .set([armR, ...trail], { rotation: 0, svgOrigin: `${ELB.r[0]} ${ELB.r[1]}`, smoothOrigin: false }, 0)
    .set(gHandShape, { rotation: 0, svgOrigin: `${HAND.wrist[0]} ${HAND.wrist[1]}`, smoothOrigin: false }, 0)
    .set(tokens, { color: C.ink, attr: { transform: at(A.x + PH.w, CY) } }, 0);
}

function shots({ tl, beat, cam, enter, leave, hold, draw }) {
  const MOVE = 1.4, LIT = .25;
  /* one message along the lane from x0 to x1; returns when it arrives */
  const travel = (t, x0, x1) => {
    const d = Math.abs(x1 - x0) / SPEED;
    tl.set(token, { opacity: 1, attr: { transform: at(x0, CY) } }, t)
      .fromTo(token, { attr: { transform: at(x0, CY) } }, { attr: { transform: at(x1, CY) }, duration: d, ease: 'sine.inOut', immediateRender: false }, t)
      .set(token, { opacity: 0 }, t + d);
    return t + d;
  };
  /* a message leaves or enters a cell just inside its edge; `dir` is the way the message runs */
  const edge = (s, side) => s.cx + side * (CELL.w / 2 - CELL.tuck);
  const hop = (t, from, to) => { const dir = Math.sign(to.cx - from.cx); return travel(t, edge(from, dir), edge(to, -dir)); };
  /* a stage the message has reached: its outline takes the row's colour, its label darkens and its drawing shows in full */
  const light = (t, s) => {
    tl.to(s.outline, { attr: { stroke: s.color }, duration: LIT, ease: 'power1.out' }, t)
      .to(s.text, { attr: { fill: C.ink }, duration: LIT, ease: 'power1.out' }, t)
      .to(s.icon, { opacity: 1, duration: LIT, ease: 'power1.out' }, t)
      .to(s.outline[0], { attr: { 'stroke-width': 4 }, duration: .2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t);
    return t;
  };
  /* one sign: both forearms turn to a pose and hold it, the trail following the right hand; returns when the hand arrives */
  const POSES = [{ r: 48, l: -24 }, { r: -50, l: 10 }, { r: 30, l: -10 }], STROKE = .45;
  const stroke = (t, k) => {
    const turn = (target, rotation, from) => tl.to(target, { rotation, duration: STROKE, ease: 'sine.inOut' }, from);
    turn(armR, POSES[k].r, t);
    turn(armL, POSES[k].l, t + TRAIL.lag);
    trail.forEach((dot, i) => turn(dot, POSES[k].r, t + (i + 1) * TRAIL.lag));
    return t + STROKE;
  };
  /* the signer's hand sways about the wrist and comes back to rest */
  const SWAY = { in: .25, swing: .45, swings: 4 };
  SWAY.d = 2 * SWAY.in + SWAY.swings * SWAY.swing;
  const sway = (target, t) => tl.to(target, { rotation: -HAND.swing, duration: SWAY.in, ease: 'sine.inOut' }, t)
    .to(target, { rotation: HAND.swing, duration: SWAY.swing, ease: 'sine.inOut', yoyo: true, repeat: SWAY.swings - 1 }, t + SWAY.in)
    .to(target, { rotation: 0, duration: SWAY.in, ease: 'sine.inOut' }, t + SWAY.d - SWAY.in);

  beat('One QR code joins two phones, with nothing to install.', t => {
    /* the code is drawn in: its finder squares one by one, its modules column by column, then its label */
    const FINDER = { at: .15, each: .25, d: .35 }, SWEEP = 1.3;
    code.finders.forEach((cells, k) => enter(t + FINDER.at + k * FINDER.each, cells, FINDER.d));
    const modulesAt = t + FINDER.at + code.finders.length * FINDER.each + .2;
    enter(modulesAt, code.modules, .2, { stagger: SWEEP / code.modules.length, ease: 'power1.out' });
    enter(modulesAt + SWEEP + .1, codeTag, .4);
    return modulesAt + SWEEP + .5 - t;
  });

  beat('A hearing person and a Deaf person each scan it.', t => {
    cam(t, FRAMES.wide, MOVE);
    enter(t + 1.0, [gPhoneA, gPhoneB], .6);
    enter(t + 1.7, [gScanA, gScanB], .5);
    tl.to(scanned.cells, { attr: { fill: C.teal }, duration: .4, ease: 'power1.inOut' }, t + 2.8)
      .to(scanned.strokes, { attr: { stroke: C.teal }, duration: .4, ease: 'power1.inOut' }, t + 2.8);
    return 3.2;
  });

  beat('Speech is transcribed, then reordered by 5 grammar rules of American Sign Language.', t => {
    leave(t, [gQR, gScanA, gScanB, whoA, whoB]);
    cam(t + .3, FRAMES.rowA, MOVE);
    tl.to(gSideB, { x: 0, duration: MOVE, ease: 'expo.inOut' }, t + .3);
    enter(t + 1.1, [gRails, gSpeechWay, ...speech.map(s => s.g)], .5, { stagger: .08 });
    enter(t + 1.3, gWave, .4);
    tl.to(bars, { scaleY: .25, duration: .22, ease: 'sine.inOut', yoyo: true, repeat: 7, stagger: { each: .05, from: 'center' } }, t + 1.5);
    /* speech recognition: the clusters of bars rise, then each becomes its word */
    const heardAt = light(travel(t + 2.0, A.x + PH.w, edge(speech[0], -1)), speech[0]);
    tl.to(heard.flat(), { scaleY: 1, duration: .3, ease: 'expo.out', stagger: .02 }, heardAt + .1);
    const EACH = .25, wordsAt = heardAt + .6;
    words.forEach((w, k) => {
      tl.to(heardMarks[k], { attr: { stroke: C.cobalt }, duration: .2 }, wordsAt + k * EACH)
        .to(w, { scale: 1, duration: .35, ease: 'back.out(2)' }, wordsAt + k * EACH + .1);
    });
    /* ASL grammar: the rules apply one by one while the words take sign order; a word that moves back drops
       below the row to pass the others */
    const rulesAt = light(hop(wordsAt + words.length * EACH + .2, speech[0], speech[1]), speech[1]);
    tl.to(ruleMarks, { attr: { fill: C.cobalt }, duration: .2, ease: 'power1.out', stagger: .14 }, rulesAt + .1);
    const reorder = rulesAt + .35, DROP = BLK.h + BLK.gap;
    ordered.forEach(o => {
      if (o.back) tl.to(o.r, { y: DROP, duration: .25, ease: 'power2.inOut' }, reorder)
        .to(o.r, { x: o.dx, duration: .5, ease: 'power2.inOut' }, reorder + .25)
        .to(o.r, { y: 0, duration: .25, ease: 'power2.inOut' }, reorder + .75);
      else tl.to(o.r, { x: o.dx, duration: .5, ease: 'power2.inOut' }, reorder + .25);
    });
    return reorder + 1.1 - t;
  });

  hold();
  beat('A script for each of 306 signs moves the character’s arm bones.', t => {
    cam(t, FRAMES.rowB, MOVE);
    leave(t + .4, gWave);
    enter(t + .9, gAvatar, .5);
    const scriptAt = light(hop(t + 1.0, speech[1], speech[2]), speech[2]);
    /* sign by sign: its script is written, the target moves and the bones reach it, a message runs to the
       phone and the character signs */
    const EACH = .9, SOLVE = .6, SEND = .85;
    let done = t;
    lookups.forEach((l, k) => {
      const s = scriptAt + .2 + k * EACH;
      tl.to(l.gloss, { attr: { 'stroke-width': 3 }, duration: .15 }, s);
      l.symbols.forEach((symbol, i) => draw(s + .1 + i * .12, symbol, .3));
      if (k === 0) light(hop(s + .3, speech[2], speech[3]), speech[3]);
      const pose = IK.poses[k], reached = joints(pose);
      tl.to(target, { x: reached.w[0], y: reached.w[1], opacity: 1, duration: .2, ease: 'power2.out' }, s + SOLVE)
        .to(upperArm, { rotation: pose[0] - IK.rest[0], duration: .35, ease: 'sine.inOut' }, s + SOLVE + .1)
        .to(foreArm, { rotation: (pose[1] - IK.rest[1]) - (pose[0] - IK.rest[0]), duration: .35, ease: 'sine.inOut' }, s + SOLVE + .1);
      done = stroke(travel(s + SEND, edge(speech[3], 1), B.x), k);
    });
    return done + TRAIL.settle - t;
  });

  beat('The Deaf person’s 543 body landmarks are tracked, then cut into signs.', t => {
    leave(t, [gSpeechWay, ...speech.map(s => s.g), gAvatar]);
    enter(t + .4, [gSignWay, ...sign.map(s => s.g)], .5, { stagger: .08 });
    enter(t + .6, gHand, .5);
    sway(gHandShape, t + .9);
    sway(gMarks, t + .9 + HAND.lag);
    const trackedAt = light(travel(t + 1.2, B.x, edge(sign[0], 1)), sign[0]);
    /* sign segmentation: the tagger reads the frames one by one as its signal is drawn, then the strip is cut at
       the peaks and the clips part */
    const cutAt = light(hop(trackedAt + .8, sign[0], sign[1]), sign[1]);
    const READ = .7, frames = clips.flatMap(c => c.frames);
    draw(cutAt + .1, signal, READ);
    tl.to(frames, { attr: { 'fill-opacity': TINT }, duration: READ / frames.length, ease: 'none', stagger: { each: READ / frames.length, yoyo: true, repeat: 1 } }, cutAt + .1)
      .to(cuts, { scaleY: 1, duration: .25, ease: 'power2.out' }, cutAt + .1 + READ + .1);
    clips.forEach(c => tl.to(c.g, { x: c.dx, duration: .3, ease: 'power2.inOut' }, cutAt + READ + .45));
    enter(cutAt + READ + .6, clips.map(c => c.bracket), .3, { stagger: .08 });
    return cutAt + READ + 1.1 - t;
  });

  beat('A 3D neural network recognises each sign, and a chosen voice tone speaks the sentence.', t => {
    cam(t, FRAMES.rowA, MOVE);
    leave(t + .5, gHand);
    enter(t + .9, gSpeak, .4);
    /* sign recognition: the window sweeps the clip, the scores grow and the leading sign is marked */
    const seenAt = light(hop(t + .7, sign[1], sign[2]), sign[2]);
    const SWEEP = { x: REC.w - REC.win - 2 * REC.in, y: REC.h - REC.win - 2 * REC.in };
    tl.to(windowBox, { x: SWEEP.x, duration: .3, ease: 'sine.inOut' }, seenAt + .1)
      .to(windowBox, { y: SWEEP.y, duration: .1, ease: 'sine.inOut' }, seenAt + .4)
      .to(windowBox, { x: 0, duration: .3, ease: 'sine.inOut' }, seenAt + .5)
      .to(scores.map(s => s.bar), { scaleX: 1, duration: .45, ease: 'power2.out', stagger: .06 }, seenAt + .6)
      .to([scores[REC.best].bar, scores[REC.best].tick], { attr: { fill: C.violet }, duration: .2, ease: 'power1.out' }, seenAt + 1.1);
    /* speech synthesis: joining words complete the sentence, a voice tone is chosen and the waveform rises */
    const saidAt = light(hop(seenAt + 1.3, sign[2], sign[3]), sign[3]);
    tl.to(joins, { scale: 1, duration: .3, ease: 'back.out(2)', stagger: .1 }, saidAt + .1)
      .to(chooser, { x: toneX(SAY.tone) - toneX(0), duration: .4, ease: 'power2.inOut' }, saidAt + .4)
      .to(tones[SAY.tone], { attr: { fill: C.violet }, duration: .2, ease: 'power1.out' }, saidAt + .8)
      .to(voiced, { scaleY: 1, duration: .25, ease: 'power2.out', stagger: .03 }, saidAt + .9);
    const arrived = travel(saidAt + 1.2, edge(sign[3], -1), A.x + PH.w);
    /* the playhead crosses the waveform on the phone and each bar it passes sounds */
    const play = arrived + .1, d = WAVE.length * OUT.step;
    tl.set(playhead, { opacity: 1 }, play)
      .fromTo(playhead, { x: 0 }, { x: PLAY.run, duration: d, ease: 'none', immediateRender: false }, play)
      .set(playhead, { opacity: 0 }, play + d)
      .to(played, { scaleY: 1, attr: { fill: C.cobalt }, duration: .25, ease: 'power2.out', stagger: OUT.step }, play)
      .to(arcs, { opacity: .15, duration: .25, ease: 'sine.inOut', yoyo: true, repeat: 3, stagger: .12 }, play);
    return play + d + .25 - t;
  });

  /* one exchange: a message crosses each lane at once and each small cell takes its row's colour as the message
     reaches it; on arrival the character signs and the speaker plays. Returns when both have finished. */
  const QUIET = { scaleY: .12, attr: { fill: C.rule }, duration: .3, ease: 'power2.in' };
  const exchange = (t, pose) => {
    lanes.forEach((lane, i) => {
      tl.set(tokens[i], { opacity: 1, attr: { transform: at(lane.from, lane.y) } }, t)
        .fromTo(tokens[i], { attr: { transform: at(lane.from, lane.y) } }, { attr: { transform: at(lane.to, lane.y) }, duration: TALK.cross, ease: 'sine.inOut', immediateRender: false }, t)
        .set(tokens[i], { opacity: 0 }, t + TALK.cross);
      lane.cells.forEach(cell => {
        /* when a sine.inOut tween has covered the cell's share of the lane */
        const reached = t + TALK.cross * Math.acos(1 - 2 * (cell.cx - lane.from) / (lane.to - lane.from)) / Math.PI;
        tl.to(cell.outline, { attr: { stroke: lane.color }, duration: LIT, ease: 'power1.out' }, reached)
          .to(cell.outline[0], { attr: { 'stroke-width': 4 }, duration: .2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, reached);
      });
    });
    const arrived = t + TALK.cross;
    tl.to(played, { scaleY: 1, attr: { fill: C.cobalt }, duration: .25, ease: 'power2.out', stagger: .03 }, arrived)
      .to(arcs, { opacity: .15, duration: .2, ease: 'sine.inOut', yoyo: true, repeat: 1, stagger: .1 }, arrived);
    return stroke(arrived, pose) + TRAIL.settle;
  };

  beat('Both directions run through one engine during one conversation.', t => {
    leave(t, [gRails, gSignWay, ...sign.map(s => s.g)]);
    cam(t, FRAMES.talk, MOVE);
    tl.to(gSideB, { x: JOINED, duration: MOVE, ease: 'expo.inOut' }, t)
      .set(gAvatar, { x: JOINED }, t)
      .set([armL, armR, ...trail], { rotation: 0 }, t)
      .to(played, QUIET, t + .2);
    enter(t + .8, [gTalk, gAvatar, whoA, whoB], .5);
    return exchange(t + 1.1, 0) - t;
  });

  beat('The same engine serves face-to-face talk, classes and calls.', t => {
    enter(t + .1, uses, .45, { stagger: .3 });
    tl.to(played, QUIET, t + .1);
    return exchange(t + .5, 1) - t;
  });

  beat('', t => {
    leave(t, [gPhoneA, gPhoneB, gAvatar, gSpeak, gTalk, ...uses]);
    cam(t + .2, FRAMES.open, 1.6);
    /* the card returns blank, so the loop opens on the code being drawn in */
    tl.set(codeParts, { opacity: 0 }, t + .9);
    enter(t + 1.0, gQR, .6);
    return 1.8;
  });
}

  return Film.run({ svg, sub, open: FRAMES.open, setup, shots });
}
