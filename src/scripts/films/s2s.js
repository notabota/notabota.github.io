import * as Film from './runtime.js';
import { CH, PANEL as P, BODY, BALLOON, line, label, corners, chipRow, rowWidth, polyline, placePanel, stagePanels } from './kit.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* The engine is eight stage panels in two rows. Speech to sign runs left to right along the top row, from the
   hearing person's phone to the Deaf person's; sign to speech runs right to left along the bottom row and back.
   A close shot holds one panel; the horizontal gap is wider than the margin a close shot leaves beside its
   panel, so a neighbouring panel never shows as a sliver. */
const GAP_X = 200;
const Y1 = 0, Y2 = 600;                                      // row centres
const COLX = [0, 1, 2, 3].map(k => k * (P.w + GAP_X));
const RIGHT = COLX[3] + P.w;
const PH = { w: 200, h: 400, r: 28, inset: 7, side: 14, end: 40 };
const PHY = (Y1 + Y2) / 2 - PH.h / 2;
/* a phone shot is narrower than a panel shot, so the camera leaves more room beside a phone: PHONE_GAP clears it */
const PHONE_GAP = 300;
const PA = { x: COLX[0] - PHONE_GAP - PH.w }, PB = { x: RIGHT + PHONE_GAP };
const screen = p => ({ x: p.x + PH.side, y: PHY + PH.end, w: PH.w - 2 * PH.side, h: PH.h - 2 * PH.end });
const SA = screen(PA), SB = screen(PB);
const AC = SA.x + SA.w / 2, BC = SB.x + SB.w / 2, SCY = SA.y + SA.h / 2;
const WHO_Y = PHY - 26;
const BIG = 128;                                              // overview type: direction titles
const TITLE = { top: Y1 - P.h / 2 - 110, bot: Y2 + P.h / 2 + 200 };

/* panel k: column and row of each stage in flow order */
const STAGES = [
  { n: '01', name: 'speech AI', spec: '10 languages', col: 0, y: Y1, c: C.cobalt },
  { n: '02', name: 'grammar rules', spec: '5 ASL rules', col: 1, y: Y1, c: C.cobalt },
  { n: '03', name: 'sign script', spec: 'HamNoSys, 306 signs', col: 2, y: Y1, c: C.cobalt },
  { n: '04', name: '3D retargeting', spec: "IK on Vy's bones", col: 3, y: Y1, c: C.cobalt },
  { n: '05', name: 'body tracking', spec: '543 points, 25 fps', col: 3, y: Y2, c: C.violet },
  { n: '06', name: 'sign cutting', spec: 'neural tagger', col: 2, y: Y2, c: C.violet },
  { n: '07', name: '3D CNN', spec: 'I3D on cloud GPU', col: 1, y: Y2, c: C.violet },
  { n: '08', name: 'language AI', spec: '4 voice tones', col: 0, y: Y2, c: C.violet },
].map(s => placePanel(Object.assign(s, { x: COLX[s.col] })));
const BW = BODY.w;

const FRAMES = {
  over: frame(PA.x, TITLE.top - BIG, PB.x + PH.w, TITLE.bot + 20, 40, BIG),
  phoneA: frame(PA.x - 20, WHO_Y - FS, PA.x + PH.w + 20, PHY + PH.h, 16),
  phoneB: frame(PB.x - 20, WHO_Y - FS, PB.x + PH.w + 48 + 15 * CH, PHY + PH.h, 16),
};
const phoneMargin = (+FRAMES.phoneA.split(' ')[2] - PH.w) / 2;
if (phoneMargin >= PHONE_GAP) throw new Error('S2S phone shot reaches a panel');
STAGES.forEach((s, k) => { FRAMES[k] = frame(s.x - 16, s.top - 16, s.x + P.w + 16, s.top + P.h + 16, 16); });
const margin = (+FRAMES[0].split(' ')[2] - P.w) / 2;
if (margin >= GAP_X) throw new Error('S2S close shot reaches the neighbouring panel');

const { group } = Film.stage(svg);

/* ---------- the overview: direction titles ---------- */
const gTitles = group('s2s-titles');
label(gTitles, PA.x, TITLE.top, 'speech to sign', C.cobalt, 'start', BIG, { 'font-weight': 600 });
label(gTitles, PB.x + PH.w, TITLE.bot, 'sign to speech', C.violet, 'end', BIG, { 'font-weight': 600 });

/* ---------- connectors between phones and panels ---------- */
const gWires = group('s2s-wires');
const wire = (pts, color) => {
  el(gWires, 'path', { d: 'M' + pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linejoin': 'round', 'marker-end': color === C.cobalt ? 'url(#ahB)' : 'url(#ahV)' });
  return polyline(pts);
};
/* each phone is wired on its inner side, so the wires leave the label above the phone clear */
const AR = PA.x + PH.w, BL = PB.x, AM = AR + PHONE_GAP / 2, BM = BL - PHONE_GAP / 2;
const UP = PHY + 80, DOWN = PHY + PH.h - 80;
const WIRES = [
  wire([[AR, UP], [AM, UP], [AM, Y1], [COLX[0], Y1]], C.cobalt),
  ...[0, 1, 2].map(k => wire([[COLX[k] + P.w, Y1], [COLX[k + 1], Y1]], C.cobalt)),
  wire([[RIGHT, Y1], [BM, Y1], [BM, UP], [BL, UP]], C.cobalt),
  wire([[BL, DOWN], [BM, DOWN], [BM, Y2], [RIGHT, Y2]], C.violet),
  ...[2, 1, 0].map(k => wire([[COLX[k + 1], Y2], [COLX[k] + P.w, Y2]], C.violet)),
  wire([[COLX[0], Y2], [AM, Y2], [AM, DOWN], [AR, DOWN]], C.violet),
];
gWires.dataset.bleed = '';

const panels = stagePanels(group, 's2s', STAGES);

/* ---------- the phones ---------- */
function phone(p, x, who, outer) {
  el(p, 'rect', { x, y: PHY, width: PH.w, height: PH.h, rx: PH.r, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(p, 'rect', { x: x + PH.inset, y: PHY + PH.inset, width: PH.w - 2 * PH.inset, height: PH.h - 2 * PH.inset, rx: PH.r - PH.inset, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
  el(p, 'rect', { x: x + PH.side, y: PHY + PH.end, width: PH.w - 2 * PH.side, height: PH.h - 2 * PH.end, fill: 'none', stroke: C.rule, 'stroke-width': 1.5 });
  line(p, x + PH.w / 2 - 24, PHY + PH.end / 2 + 2, x + PH.w / 2 + 24, PHY + PH.end / 2 + 2, C.ink, 2, { 'stroke-linecap': 'round' });
  line(p, x + PH.w / 2 - 32, PHY + PH.h - PH.end / 2 - 2, x + PH.w / 2 + 32, PHY + PH.h - PH.end / 2 - 2, C.ink, 2, { 'stroke-linecap': 'round' });
  return label(p, outer === 'start' ? x : x + PH.w, WHO_Y, who, C.ink, outer);
}
const gPhones = group('s2s-phones');
const whoA = phone(gPhones, PA.x, 'hearing person', 'start');
const whoB = phone(gPhones, PB.x, 'Deaf person', 'end');

/* the joining code: a fixed illustrative bit pattern with three finder squares, inside a scan viewfinder */
const QR = { n: 13, f: 5, cell: 9 };
const qrOn = (i, j) => {
  const far = QR.n - QR.f;
  for (const [a, b] of [[0, 0], [far, 0], [0, far]]) {
    const u = i - a, v = j - b;
    if (u >= -1 && u <= QR.f && v >= -1 && v <= QR.f) {
      if (u < 0 || v < 0 || u === QR.f || v === QR.f) return false;
      return Math.min(u, v, QR.f - 1 - u, QR.f - 1 - v) !== 1;
    }
  }
  return ((i * 7 + j * 13) * 37 % 100) > 48;
};
const gScan = group('s2s-scan');
const qrCells = [], finders = [];
for (const cx of [AC, BC]) {
  const x = cx - QR.cell * QR.n / 2, y = SCY - QR.cell * QR.n / 2;
  for (let i = 0; i < QR.n; i++) for (let j = 0; j < QR.n; j++) if (qrOn(i, j)) qrCells.push(el(gScan, 'rect', { x: x + i * QR.cell + .5, y: y + j * QR.cell + .5, width: QR.cell - 1, height: QR.cell - 1, fill: C.ink }));
  finders.push(corners(gScan, cx - 80, SCY - 80, cx + 80, SCY + 80, C.cobalt));
}
const joined = label(gScan, AC, SA.y + SA.h - 24, 'joined', C.teal, 'middle');

/* phone A: the microphone level while the hearing person speaks, the speaker when the reply is spoken */
const gMic = group('s2s-mic');
const MICW = [.4, .7, 1, .6, .85, .5, .9, .35, .65];
const micBars = MICW.map((h, k) => el(gMic, 'rect', { x: AC - 4 * 14 + k * 14 - 3, y: SCY - 60 * h, width: 6, height: 120 * h, rx: 3, fill: C.cobalt }));
const gSpeak = group('s2s-speaker');
const SPK = AC - 22;
el(gSpeak, 'path', { d: `M${SPK - 30},${SCY - 14} h18 l24,-22 v72 l-24,-22 h-18 z`, fill: '#fff', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' });
const arcs = [22, 40, 58].map(r => el(gSpeak, 'path', { d: `M${SPK + 8 + r * Math.cos(-.8)},${SCY + r * Math.sin(-.8)} A${r},${r} 0 0 1 ${SPK + 8 + r * Math.cos(.8)},${SCY + r * Math.sin(.8)}`, fill: 'none', stroke: C.violet, 'stroke-width': 3, 'stroke-linecap': 'round' }));

/* phone B: Vy as a faceless wireframe signer with brows, so the face grammar shows; and the camera while the
   Deaf person signs back */
const gAvatar = group('s2s-avatar');
const AV = { head: SB.y + 70, r: 28, neck: SB.y + 100, shoulder: SB.y + 118, hip: SB.y + 250, half: 50, elbow: 70, hand: 11 };
const gHead = el(gAvatar, 'g', {});
el(gHead, 'circle', { cx: BC, cy: AV.head, r: AV.r, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gHead, 'ellipse', { cx: BC, cy: AV.head, rx: AV.r, ry: AV.r / 3, fill: 'none', stroke: C.rule, 'stroke-width': 1 });
el(gHead, 'ellipse', { cx: BC, cy: AV.head, rx: AV.r / 2.5, ry: AV.r, fill: 'none', stroke: C.rule, 'stroke-width': 1 });
const brows = el(gHead, 'g', {});
for (const dx of [-10, 10]) el(brows, 'path', { d: `M${BC + dx - 7},${AV.head - 9} Q${BC + dx},${AV.head - 14} ${BC + dx + 7},${AV.head - 9}`, fill: 'none', stroke: C.cobalt, 'stroke-width': 3, 'stroke-linecap': 'round' });
line(gAvatar, BC, AV.head + AV.r, BC, AV.shoulder, C.ink, 2);
el(gAvatar, 'path', { d: `M${BC - AV.half},${AV.hip} L${BC - AV.half},${AV.shoulder + 18} Q${BC - AV.half},${AV.shoulder} ${BC - AV.half + 18},${AV.shoulder} H${BC + AV.half - 18} Q${BC + AV.half},${AV.shoulder} ${BC + AV.half},${AV.shoulder + 18} L${BC + AV.half},${AV.hip}`, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
const limb = (p, d) => { el(p, 'path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round' }); el(p, 'path', { d, fill: 'none', stroke: C.ink, 'stroke-width': 2, 'stroke-linecap': 'round' }); };
const SHO = { l: [BC - AV.half + 6, AV.shoulder + 10], r: [BC + AV.half - 6, AV.shoulder + 10] };
const ELB = { l: [BC - AV.half - 10, AV.shoulder + AV.elbow], r: [BC + AV.half + 10, AV.shoulder + AV.elbow] };
limb(gAvatar, `M${SHO.l[0]},${SHO.l[1]} L${ELB.l[0]},${ELB.l[1]} M${SHO.r[0]},${SHO.r[1]} L${ELB.r[0]},${ELB.r[1]}`);
const forearm = (e, h) => { const g = el(gAvatar, 'g', {}); limb(g, `M${e[0]},${e[1]} L${h[0]},${h[1]}`); el(g, 'circle', { cx: h[0], cy: h[1], r: AV.hand, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 }); return g; };
const armL = forearm(ELB.l, [BC - 24, AV.shoulder + 52]), armR = forearm(ELB.r, [BC + 18, AV.shoulder - 8]);
const aslTag = label(gAvatar, BC, SB.y + SB.h - 20, 'ASL', C.cobalt, 'middle', FS, { 'font-weight': 600 });
/* the poster's two annotations of Vy, with leader lines from the part each names */
const gNotes = group('s2s-notes');
const NOTE_X = PB.x + PH.w + 48;
const note = (fromX, fromY, y, head, detail) => {
  el(gNotes, 'path', { d: `M${fromX},${fromY} L${PB.x + PH.w + 20},${y - 12} H${NOTE_X - 10}`, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 });
  el(gNotes, 'circle', { cx: fromX, cy: fromY, r: 4, fill: C.ink });
  label(gNotes, NOTE_X, y, head, C.ink, 'start', FS, { 'font-weight': 600 });
  label(gNotes, NOTE_X, y + 40, detail, C.grey);
};
note(BC + 16, AV.head - 12, AV.head - 30, 'face grammar', 'brows, head');
note(BC + AV.half + 10, AV.shoulder + AV.elbow, AV.shoulder + 110, 'IK solver', 'arms, per frame');
const gCam = group('s2s-cam');
corners(gCam, SB.x + 16, SB.y + 30, SB.x + SB.w - 16, SB.y + SB.h - 60, C.violet);
el(gCam, 'circle', { cx: SB.x + 30, cy: SB.y + SB.h - 30, r: 7, fill: C.rose });
label(gCam, SB.x + 46, SB.y + SB.h - 19, 'REC', C.rose);

/* ---------- 01 speech AI: the waveform and the transcript ---------- */
const s1 = STAGES[0], b1 = panels[0].body;
const WAVE = Array.from({ length: 30 }, (_, k) => .25 + .75 * Math.abs(Math.sin(k * 1.7) * Math.cos(k * .45)));
const waveBars = WAVE.map((h, k) => el(b1, 'rect', { x: s1.bx + k * (BW / WAVE.length) + 2, y: s1.by + 90 - 70 * h, width: BW / WAVE.length - 6, height: 140 * h, rx: 3, fill: C.cobalt }));
const playhead = line(b1, s1.bx, s1.by + 10, s1.bx, s1.by + 170, C.rose, 2.5);
const TRANSCRIPT = [['Want', 'to', 'grab', 'a'], ['coffee', 'together?']];
const words1 = [];
TRANSCRIPT.forEach((row, r) => {
  let x = s1.bx;
  row.forEach((w, k) => { const t = label(panels[0].txt, x, s1.by + 250 + r * 52, (r === 0 && k === 0 ? '“' : '') + w + (r === 1 && k === row.length - 1 ? '”' : ''), C.ink); words1.push(t); x += (t.textContent.length + 1) * CH; });
});
label(panels[0].txt, s1.bx, s1.by + 360, 'transcript, English', C.grey);

/* ---------- 02 grammar rules: English words reordered into glosses ---------- */
const s2 = STAGES[1], b2 = panels[1].body;
const ENG = [['want', true], ['to', false], ['grab', false], ['a', false], ['coffee', true], ['together', true]];
const ENG_ROWS = [[0, 1, 2, 3], [4, 5]];
const engTok = [];
ENG_ROWS.forEach((row, r) => {
  let x = s2.bx;
  row.forEach(i => {
    const [w, keep] = ENG[i], t = label(panels[1].txt, x, s2.by + 40 + r * 50, w, C.ink);
    const strike = keep ? null : line(b2, x - 4, s2.by + 30 + r * 50, x + w.length * CH + 4, s2.by + 30 + r * 50, C.rose, 3, { 'stroke-dasharray': 1, pathLength: 1, 'stroke-dashoffset': 1 });
    engTok.push({ t, strike, keep, x, y: s2.by + 40 + r * 50 });
    x += (w.length + 1) * CH;
  });
});
const RULES = 5, ruleLeds = [];
for (let k = 0; k < RULES; k++) ruleLeds.push(el(b2, 'rect', { x: s2.bx + k * 40, y: s2.by + 150, width: 26, height: 26, rx: 3, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 }));
label(panels[1].txt, s2.bx + RULES * 40 + 12, s2.by + 174, 'rules applied', C.grey);
const GLOSS = ['WANT', 'COFFEE', 'TOGETHER'];
const glossX0 = s2.bx + (BW - rowWidth(GLOSS)) / 2;
const gGloss2 = el(panels[1].txt, 'g', {});
const gloss2 = chipRow(gGloss2, glossX0, s2.by + 290, GLOSS, C.cobalt);
el(b2, 'path', { d: `M${s2.bx + BW / 2},${s2.by + 196} V${s2.by + 244}`, stroke: C.cobalt, 'stroke-width': 2, 'marker-end': 'url(#ahB)' });
label(panels[1].txt, s2.bx + BW / 2, s2.by + 370, 'ASL glosses', C.grey, 'middle');
if (rowWidth(GLOSS) > BW) throw new Error('S2S gloss row is wider than its panel');

/* ---------- 03 sign script: the gloss COFFEE looked up as its HamNoSys symbols, from coffee.sigml ---------- */
const s3 = STAGES[2], b3 = panels[2].body;
const gGloss3 = el(panels[2].txt, 'g', {});
const gloss3 = chipRow(gGloss3, s3.bx + (BW - rowWidth(GLOSS)) / 2, s3.by + 34, GLOSS, C.cobalt);
const [coffeeBox, coffeeText] = gloss3[1].g.children;
const coffeeX = +gloss3[1].g.firstChild.getAttribute('x') + gloss3[1].w / 2;
const lookup = el(b3, 'path', { d: `M${coffeeX},${s3.by + 52} V${s3.by + 96}`, stroke: C.cobalt, 'stroke-width': 2, 'marker-end': 'url(#ahB)' });
const SIGML = [['gloss', '"coffee"'], ['hand', 'hamfist'], ['palm', 'hampalml'], ['touch', 'hamchest'], ['move', 'hamcircleu']];
el(b3, 'rect', { x: s3.bx, y: s3.by + 104, width: BW, height: SIGML.length * 48 + 20, rx: 3, fill: C.pale, stroke: C.rule, 'stroke-width': 1.5 });
const sigRows = SIGML.map(([k, v], r) => {
  const g = el(panels[2].txt, 'g', {});
  label(g, s3.bx + 20, s3.by + 152 + r * 48, k, C.grey);
  label(g, s3.bx + 20 + 7 * CH, s3.by + 152 + r * 48, v, r ? C.ink : C.cobalt);
  return g;
});
if ((7 + 'hamcircleu'.length) * CH + 40 > BW) throw new Error('S2S sign script is wider than its panel');

/* ---------- 04 3D retargeting: a two-bone arm solved by inverse kinematics onto a target that traces
   hamcircleu, a small upward circle in front of the chest ---------- */
const s4 = STAGES[3], b4 = panels[3].body;
const IK = { sx: s4.bx + 96, sy: s4.by + 110, L1: 150, L2: 140, cx: s4.bx + 290, cy: s4.by + 232, r: 40 };
el(b4, 'rect', { x: IK.sx - 66, y: IK.sy - 14, width: 70, height: 270, rx: 18, fill: C.pale, stroke: C.rule, 'stroke-width': 1.5 });
el(b4, 'circle', { cx: IK.sx - 31, cy: IK.sy - 62, r: 34, fill: C.pale, stroke: C.rule, 'stroke-width': 1.5 });
el(b4, 'circle', { cx: IK.cx, cy: IK.cy, r: IK.r, fill: 'none', stroke: C.rose, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' });
label(panels[3].txt, IK.cx, IK.cy + IK.r + 44, 'hamcircleu', C.rose, 'middle');
const upper = line(b4, 0, 0, 0, 0, C.cobalt, 7, { 'stroke-linecap': 'round' });
const lower = line(b4, 0, 0, 0, 0, C.cobalt, 7, { 'stroke-linecap': 'round' });
const reach = line(b4, 0, 0, 0, 0, C.grey, 1.5, { 'stroke-dasharray': '4 5' });
const jS = el(b4, 'circle', { cx: IK.sx, cy: IK.sy, r: 9, fill: '#fff', stroke: C.ink, 'stroke-width': 2.5 });
const jE = el(b4, 'circle', { r: 9, fill: '#fff', stroke: C.ink, 'stroke-width': 2.5 });
const jW = el(b4, 'circle', { r: 7, fill: C.cobalt });
const target = el(b4, 'path', { d: 'M-14,0 H14 M0,-14 V14', stroke: C.rose, 'stroke-width': 2.5 });
const angS = label(panels[3].txt, s4.bx + BW, s4.by + 36, '', C.ink, 'end');
const angE = label(panels[3].txt, s4.bx + BW, s4.by + 80, '', C.ink, 'end');
const IKS = { phi: 0 };
const deg = a => Math.round(a * 180 / Math.PI);
function solve() {
  const tx = IK.cx + IK.r * Math.cos(IKS.phi - Math.PI / 2), ty = IK.cy + IK.r * Math.sin(IKS.phi - Math.PI / 2);
  const dx = tx - IK.sx, dy = ty - IK.sy, d = Math.min(Math.hypot(dx, dy), IK.L1 + IK.L2 - 1);
  const a = Math.atan2(dy, dx), b = Math.acos((IK.L1 ** 2 + d ** 2 - IK.L2 ** 2) / (2 * IK.L1 * d));
  const th1 = a + b, ex = IK.sx + IK.L1 * Math.cos(th1), ey = IK.sy + IK.L1 * Math.sin(th1);
  const th2 = Math.acos((IK.L1 ** 2 + IK.L2 ** 2 - d ** 2) / (2 * IK.L1 * IK.L2));
  for (const [ln, x1, y1, x2, y2] of [[upper, IK.sx, IK.sy, ex, ey], [lower, ex, ey, tx, ty], [reach, IK.sx, IK.sy, tx, ty]]) { ln.setAttribute('x1', x1); ln.setAttribute('y1', y1); ln.setAttribute('x2', x2); ln.setAttribute('y2', y2); }
  jE.setAttribute('cx', ex); jE.setAttribute('cy', ey); jW.setAttribute('cx', tx); jW.setAttribute('cy', ty);
  target.setAttribute('transform', `translate(${tx},${ty})`);
  angS.textContent = `shoulder ${Math.abs(deg(th1))}°`;
  angE.textContent = `elbow ${deg(th2)}°`;
}
solve();

/* ---------- 05 body tracking: pose, face and hand landmarks on the camera frame, counted per frame ---------- */
const s5 = STAGES[4], b5 = panels[4].body;
/* the counter column is as wide as its longest line, "frame 000"; the camera frame takes the rest */
const cx5 = s5.bx + BW - 'frame 000'.length * CH;
const TB = { cx: (s5.bx + cx5 - 12) / 2, top: s5.by + 10 };
corners(b5, s5.bx, s5.by, cx5 - 12, s5.by + 380, C.violet);
const gTrack = el(b5, 'g', {});
const POSE = { nose: [TB.cx, TB.top + 70], sl: [TB.cx - 70, TB.top + 150], sr: [TB.cx + 70, TB.top + 150], el: [TB.cx - 96, TB.top + 250], er: [TB.cx + 96, TB.top + 250], wl: [TB.cx - 40, TB.top + 210], wr: [TB.cx + 42, TB.top + 200], hl: [TB.cx - 52, TB.top + 350], hr: [TB.cx + 52, TB.top + 350] };
for (const [a, b] of [['sl', 'sr'], ['sl', 'el'], ['el', 'wl'], ['sr', 'er'], ['er', 'wr'], ['sl', 'hl'], ['sr', 'hr'], ['hl', 'hr']]) line(gTrack, POSE[a][0], POSE[a][1], POSE[b][0], POSE[b][1], C.teal, 2.5);
for (const p of Object.values(POSE)) el(gTrack, 'circle', { cx: p[0], cy: p[1], r: 5, fill: C.teal });
const facePts = [];
for (let k = 0; k < 36; k++) { const a = k / 36 * 2 * Math.PI; facePts.push(el(gTrack, 'circle', { cx: TB.cx + 36 * Math.cos(a), cy: TB.top + 66 + 46 * Math.sin(a), r: 2.2, fill: C.orange })); }
for (const [dx, dy] of [[-14, -8], [14, -8], [0, 8], [-8, 22], [0, 24], [8, 22]]) facePts.push(el(gTrack, 'circle', { cx: TB.cx + dx, cy: TB.top + 66 + dy, r: 2.2, fill: C.orange }));
const HAND_PTS = [[0, 0], [-16, -8], [-24, -20], [-28, -32], [-30, -42], [-10, -30], [-12, -48], [-13, -60], [-14, -70], [0, -32], [0, -52], [0, -65], [0, -76], [10, -30], [12, -48], [13, -60], [14, -70], [19, -24], [24, -38], [27, -48], [29, -56]];
const HAND_BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [0, 9], [9, 10], [10, 11], [11, 12], [0, 13], [13, 14], [14, 15], [15, 16], [0, 17], [17, 18], [18, 19], [19, 20], [5, 9], [9, 13], [13, 17]];
const hands = [[POSE.wl, -1], [POSE.wr, 1]].map(([w, side]) => {
  const g = el(gTrack, 'g', {}), pts = HAND_PTS.map(([x, y]) => [w[0] + side * x * .9, w[1] + y * .9]);
  HAND_BONES.forEach(([a, b]) => line(g, pts[a][0], pts[a][1], pts[b][0], pts[b][1], C.violet, 1.5));
  pts.forEach(([x, y]) => el(g, 'circle', { cx: x, cy: y, r: 3.2, fill: C.violet }));
  return g;
});
const COUNTS = [['pose', 33, C.teal], ['face', 468, C.orange], ['hands', 42, C.violet]];
const countText = COUNTS.map(([k, , c], r) => { label(panels[4].txt, cx5, s5.by + 60 + r * 50, k, C.grey); return label(panels[4].txt, s5.bx + BW, s5.by + 60 + r * 50, '0', c, 'end'); });
line(b5, cx5, s5.by + 196, s5.bx + BW, s5.by + 196, C.ink, 1.5);
label(panels[4].txt, cx5, s5.by + 240, 'total', C.ink);
const totalText = label(panels[4].txt, s5.bx + BW, s5.by + 240, '0', C.ink, 'end', FS, { 'font-weight': 600 });
const frameText = label(panels[4].txt, cx5, s5.by + 360, '', C.grey);
const TRACK = { n: 0, f: 0 };
function track() {
  let total = 0;
  COUNTS.forEach(([, v], r) => { const n = Math.round(v * TRACK.n); total += n; countText[r].textContent = String(n); });
  totalText.textContent = String(total);
  frameText.textContent = `frame ${String(Math.floor(TRACK.f)).padStart(3, '0')}`;
}
track();
if (COUNTS.reduce((a, c) => a + c[1], 0) !== 543) throw new Error('S2S landmark counts do not sum to 543');

/* ---------- 06 sign cutting: the tagger's boundary signal over the frames, cut into single signs ---------- */
const s6 = STAGES[5], b6 = panels[5].body;
const STRIP = { y: s6.by + 10, h: 52, n: 16 };
const cellW = BW / STRIP.n;
el(b6, 'rect', { x: s6.bx, y: STRIP.y, width: BW, height: STRIP.h, fill: C.ink });
const cells6 = [];
for (let k = 0; k < STRIP.n; k++) cells6.push(el(b6, 'rect', { x: s6.bx + k * cellW + 4, y: STRIP.y + 10, width: cellW - 8, height: STRIP.h - 20, rx: 2, fill: '#fff' }));
const SIG = { y0: s6.by + 250, h: 130 };
line(b6, s6.bx, SIG.y0, s6.bx + BW, SIG.y0, C.ink, 1.5);
const thrY = SIG.y0 - .6 * SIG.h;
line(b6, s6.bx, thrY, s6.bx + BW, thrY, C.grey, 1.5, { 'stroke-dasharray': '6 6' });
/* the first cut leaves the flat start of the signal wide enough for the "boundary" label, peak width included */
const CUTS = [('boundary'.length * CH + 40) / BW, .72];
const sig = u => .12 + .08 * Math.sin(u * 40) * Math.sin(u * 7) + CUTS.reduce((a, c) => a + .8 * Math.exp(-((u - c) ** 2) / .0012), 0);
let dSig = '';
for (let q = 0; q <= 1.0001; q += .005) dSig += `${q ? 'L' : 'M'}${s6.bx + q * BW},${SIG.y0 - Math.min(sig(q), 1) * SIG.h}`;
const sigPath = el(b6, 'path', { d: dSig, fill: 'none', stroke: C.violet, 'stroke-width': 2.5, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
const cutLines = CUTS.map(c => line(b6, s6.bx + c * BW, STRIP.y - 6, s6.bx + c * BW, SIG.y0, C.rose, 3));
const SEGS = ['YES', 'YOU', 'BUY'], bounds = [0, ...CUTS, 1];
const segs = SEGS.map((w, k) => {
  const x0 = s6.bx + bounds[k] * BW, x1 = s6.bx + bounds[k + 1] * BW, g = el(panels[5].txt, 'g', {});
  el(g, 'rect', { x: x0 + 6, y: SIG.y0 + 30, width: x1 - x0 - 12, height: 56, rx: 3, fill: '#fff', stroke: C.violet, 'stroke-width': 2 });
  label(g, (x0 + x1) / 2, SIG.y0 + 68, w, C.violet, 'middle');
  return g;
});
const scan6 = line(b6, s6.bx, STRIP.y - 6, s6.bx, SIG.y0, C.ink, 2);
label(panels[5].txt, s6.bx, thrY - 12, 'boundary', C.grey);   // over the flat start of the signal, clear of both peaks

/* ---------- 07 3D CNN: a space-time volume of frames convolved by I3D, scored against 52 signs ---------- */
const s7 = STAGES[6], b7 = panels[6].body;
/* three columns, clip | I3D | scores, each label under its own column; the back frame of the clip starts at the body top */
const VOL = { x: s7.bx, y: s7.by + 60, w: 120, h: 120, dx: 14, dy: -12, n: 5 };
for (let k = VOL.n - 1; k >= 0; k--) el(b7, 'rect', { x: VOL.x + k * VOL.dx, y: VOL.y + k * VOL.dy, width: VOL.w, height: VOL.h, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
const KERN = 44, kern = el(b7, 'g', {});
for (let k = 2; k >= 0; k--) el(kern, 'rect', { x: k * VOL.dx, y: k * VOL.dy, width: KERN, height: KERN, fill: 'none', stroke: C.violet, 'stroke-width': 2.5 });
/* the 3x3x3 kernel slides across the front frame and stays inside it */
const KPATH = { x0: VOL.x + 8, y0: VOL.y - 2 * VOL.dy + 8, x1: VOL.x + VOL.w - KERN - 2 * VOL.dx - 8, y1: VOL.y + VOL.h - KERN - 8 };
const COL_LABEL_Y = s7.by + 248;
label(panels[6].txt, VOL.x, COL_LABEL_Y, 'video clip', C.grey);
const VOL_R = VOL.x + VOL.w + (VOL.n - 1) * VOL.dx;
const NET = { x: VOL_R + 28, y: s7.by + 12, w: 110, h: 192 };
const layers = [0, 1, 2, 3].map(k => el(b7, 'rect', { x: NET.x + k * 14, y: NET.y + k * 24, width: NET.w - k * 28, height: NET.h - k * 48, rx: 3, fill: C.pale, stroke: C.violet, 'stroke-width': 2 }));
label(panels[6].txt, NET.x + NET.w / 2, COL_LABEL_Y, 'I3D', C.violet, 'middle', FS, { 'font-weight': 600 });
const BARS = { x: NET.x + NET.w + 28, y: s7.by + 12, n: 6, step: 32 };
BARS.w = s7.bx + BW - BARS.x;
const midY7 = NET.y + NET.h / 2;
for (const [x0, x1] of [[VOL_R + 4, NET.x - 4], [NET.x + NET.w + 4, BARS.x - 4]]) el(b7, 'path', { d: `M${x0},${midY7} H${x1}`, stroke: C.violet, 'stroke-width': 2, 'marker-end': 'url(#ahV)' });
const SCORES = [[.92, .3, .22, .15, .1, .06], [.18, .88, .26, .12, .09, .05], [.2, .14, .9, .3, .11, .07]];
const bars7 = Array.from({ length: BARS.n }, (_, k) => el(b7, 'rect', { x: BARS.x, y: BARS.y + k * BARS.step, width: 0, height: 18, fill: k === 0 ? C.orange : C.bar }));
label(panels[6].txt, s7.bx + BW, COL_LABEL_Y, '52 signs', C.grey, 'end');
line(b7, s7.bx, s7.by + 284, s7.bx + BW, s7.by + 284, C.rule, 1.5);
const gOut7 = el(panels[6].txt, 'g', {});
const out7 = chipRow(gOut7, s7.bx + (BW - rowWidth(SEGS)) / 2, s7.by + 352, SEGS, C.violet);

/* ---------- 08 language AI: glosses to an English sentence, voiced in one of four tones ---------- */
const s8 = STAGES[7], b8 = panels[7].body;
const gIn8 = el(panels[7].txt, 'g', {});
chipRow(gIn8, s8.bx + (BW - rowWidth(SEGS)) / 2, s8.by + 34, SEGS, C.violet);
el(b8, 'path', { d: `M${s8.bx + BW / 2},${s8.by + 56} V${s8.by + 104}`, stroke: C.violet, 'stroke-width': 2, 'marker-end': 'url(#ahV)' });
const SENT = '“Yes! You’re buying.”';
const sentChars = [...SENT].map((ch, k) => label(panels[7].txt, s8.bx + (BW - SENT.length * CH) / 2 + k * CH, s8.by + 160, ch, C.ink));
const TONES = 4, toneW = (BW - 3 * 16) / TONES;
const tones = Array.from({ length: TONES }, (_, k) => {
  const g = el(b8, 'g', {}), x = s8.bx + k * (toneW + 16), y = s8.by + 220;
  const box = el(g, 'rect', { x, y, width: toneW, height: 76, rx: 4, fill: '#fff', stroke: C.rule, 'stroke-width': 2 });
  let d = '';
  for (let q = 0; q <= 1.0001; q += .04) d += `${q ? 'L' : 'M'}${x + 12 + q * (toneW - 24)},${y + 38 - Math.sin(q * Math.PI) * (10 + 5 * k) * Math.sin(q * (14 + 6 * k))}`;
  const wave = el(g, 'path', { d, fill: 'none', stroke: C.grey, 'stroke-width': 2 });
  return { box, wave };
});
label(panels[7].txt, s8.bx, s8.by + 350, 'voice tone', C.grey);

/* a packet carries the message along a wire between stages */
const packet = el(svg, 'g', { id: 's2s-packet' });
el(packet, 'circle', { r: 11, fill: '#fff', stroke: 'currentColor', 'stroke-width': 3 });
el(packet, 'circle', { r: 4.5, fill: 'currentColor' });

const allTxt = panels.map(p => p.txt), allBody = panels.map(p => p.body), balloons = panels.map(p => p.balloon);

/* ---------- the shot ---------- */
function setup({ tl }) {
  tl.set([...allBody, ...allTxt, gMic, gSpeak, gAvatar, gNotes, gCam, joined, packet, whoA, whoB], { opacity: 0 }, 0)
    .set([gTitles, gPhones, gScan, ...balloons], { opacity: 1 }, 0)
    .set([gWires, ...panels.map(p => p.g)], { opacity: 0 }, 0)
    .set(finders, { attr: { stroke: C.cobalt } }, 0)
    .set(qrCells, { attr: { fill: C.ink } }, 0)
    .set(waveBars, { scaleY: 1, transformOrigin: '50% 50%' }, 0)
    .set(micBars, { scaleY: 1, transformOrigin: '50% 50%' }, 0)
    .set(playhead, { attr: { x1: s1.bx, x2: s1.bx } }, 0)
    .set(words1, { opacity: 0 }, 0)
    .set(engTok.map(e => e.t), { opacity: 1, attr: { fill: C.ink } }, 0)
    .set(engTok.filter(e => e.strike).map(e => e.strike), { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set(ruleLeds, { attr: { fill: '#fff' } }, 0)
    .set(gGloss2, { opacity: 0 }, 0)
    .set(lookup, { opacity: 0 }, 0)
    .set(coffeeBox, { attr: { fill: '#fff' } }, 0)
    .set(coffeeText, { attr: { fill: C.cobalt } }, 0)
    .set(sigRows, { opacity: 0 }, 0)
    .set(IKS, { phi: 0, onComplete: solve }, 0)
    .set(brows, { y: 0 }, 0)
    .set(gHead, { rotation: 0, svgOrigin: `${BC} ${AV.neck}` }, 0)
    .set(armL, { rotation: 0, svgOrigin: `${ELB.l[0]} ${ELB.l[1]}` }, 0)
    .set(armR, { rotation: 0, svgOrigin: `${ELB.r[0]} ${ELB.r[1]}` }, 0)
    .set(TRACK, { n: 0, f: 0, onComplete: track }, 0)
    .set(gTrack, { opacity: 0 }, 0)
    .set(hands, { rotation: 0, svgOrigin: `${TB.cx} ${TB.top + 200}` }, 0)
    .set(sigPath, { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set([...cutLines, ...segs], { opacity: 0 }, 0)
    .set(scan6, { attr: { x1: s6.bx, x2: s6.bx } }, 0)
    .set(cells6, { attr: { fill: '#fff' } }, 0)
    .set(kern, { x: KPATH.x0, y: KPATH.y0 }, 0)
    .set(layers, { attr: { fill: C.pale } }, 0)
    .set(bars7, { attr: { width: 0 } }, 0)
    .set(out7.map(o => o.g), { opacity: 0 }, 0)
    .set(sentChars, { opacity: 0 }, 0)
    .set(tones.map(t => t.box), { attr: { stroke: C.rule, 'stroke-width': 2 } }, 0)
    .set(tones.map(t => t.wave), { attr: { stroke: C.grey } }, 0)
    .set(arcs, { opacity: 1 }, 0);
}

function shots({ tl, beat, cam, enter, leave, hold }) {
  const MOVE = 1.2;
  /* the packet travels wire w; returns when it arrives */
  const send = (t, w, color, dur = .9) => {
    const pos = { u: 0 }, place = () => { const [x, y] = WIRES[w].at(pos.u); packet.setAttribute('transform', `translate(${x},${y})`); };
    tl.set(packet, { opacity: 1, color }, t)
      .fromTo(pos, { u: 0 }, { u: 1, duration: dur, ease: 'power1.inOut', onUpdate: place, onStart: place, immediateRender: false }, t)
      .set(packet, { opacity: 0 }, t + dur);
    return t + dur;
  };
  /* into a close shot of panel k: balloon off, text and drawings on */
  const open = (t, k) => { leave(t, balloons[k]); enter(t + .5, [allBody[k], allTxt[k]], .5); };

  beat('S2S translates speech into sign and sign into speech, through eight stages.', t => {
    tl.fromTo(panels.map(p => p.g), { opacity: 0 }, { opacity: 1, duration: .5, stagger: .12, ease: 'expo.out', immediateRender: false }, t + .2);
    tl.fromTo(gWires, { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power1.out', immediateRender: false }, t + 1.0);
    return 2.2;
  });

  beat('The two phones join by scanning one QR code, with nothing to install.', t => {
    leave(t, [gTitles, ...balloons]);
    cam(t, FRAMES.phoneA, 1.6);
    enter(t + 1.2, whoA, .4);
    tl.to(finders, { attr: { stroke: C.teal }, duration: .4 }, t + 2.0)
      .to(qrCells, { attr: { fill: C.teal }, duration: .4 }, t + 2.0);
    enter(t + 2.2, joined, .4);
    return 2.8;
  });

  beat('Speech AI transcribes what the hearing person says, in any of 10 languages.', t => {
    leave(t, [gScan, joined]);
    enter(t + .3, gMic, .3);
    tl.to(micBars, { scaleY: .3, duration: .2, yoyo: true, repeat: 9, stagger: { each: .04, from: 'center' }, ease: 'sine.inOut' }, t + .3);
    const arrive = send(t + .5, 0, C.cobalt, 1.1);
    cam(t + .4, FRAMES[0], MOVE);
    leave(t + .4, whoA);
    open(t + .9, 0);
    tl.to(playhead, { attr: { x1: s1.bx + BW, x2: s1.bx + BW }, duration: 2.4, ease: 'none' }, arrive + .2)
      .to(waveBars, { scaleY: .35, duration: .18, yoyo: true, repeat: 11, stagger: { each: .05 }, ease: 'sine.inOut' }, arrive + .2)
      .to(words1, { opacity: 1, duration: .15, stagger: .38 }, arrive + .4);
    return arrive + 2.7 - t;
  });

  beat('Five American Sign Language (ASL) grammar rules reorder the sentence into sign glosses.', t => {
    const arrive = send(t, 1, C.cobalt);
    cam(t, FRAMES[1], MOVE);
    open(t + .4, 1);
    let k = 0;
    engTok.forEach(e => { if (e.strike) tl.to(e.strike, { attr: { 'stroke-dashoffset': 0 }, duration: .3, ease: 'power2.out' }, arrive + .3 + .3 * k++).to(e.t, { attr: { fill: C.grey }, duration: .3 }, arrive + .3 + .3 * (k - 1)); });
    tl.to(ruleLeds, { attr: { fill: C.cobalt }, duration: .15, stagger: .22 }, arrive + .3);
    enter(arrive + 1.5, gGloss2, .6, { y: 0 });
    tl.fromTo(gGloss2, { y: -40 }, { y: 0, duration: .6, ease: 'expo.out', immediateRender: false }, arrive + 1.5);
    return arrive + 2.3 - t;
  });

  beat('Each gloss is looked up as a HamNoSys sign script, among 306 signs.', t => {
    const arrive = send(t, 2, C.cobalt);
    cam(t, FRAMES[2], MOVE);
    open(t + .4, 2);
    tl.to(coffeeBox, { attr: { fill: C.cobalt }, duration: .3 }, arrive + .2).to(coffeeText, { attr: { fill: '#fff' }, duration: .3 }, arrive + .2);
    enter(arrive + .5, lookup, .3);
    tl.fromTo(sigRows, { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: .35, stagger: .28, ease: 'expo.out', immediateRender: false }, arrive + .7);
    return arrive + .7 + 5 * .28 + .3 - t;
  });

  beat('An inverse-kinematics solver retargets the script onto Vy’s arm bones, frame by frame.', t => {
    const arrive = send(t, 3, C.cobalt);
    cam(t, FRAMES[3], MOVE);
    open(t + .4, 3);
    tl.fromTo(IKS, { phi: 0 }, { phi: 4 * Math.PI, duration: 4.2, ease: 'sine.inOut', onUpdate: solve, immediateRender: false }, arrive + .1);
    return arrive + 4.3 - t;
  });

  beat('Vy signs it in ASL, brows and head following the sentence, one of six signers.', t => {
    const arrive = send(t, 4, C.cobalt, 1.0);
    cam(t, FRAMES.phoneB, MOVE + .2);
    enter(t + .8, whoB, .4);
    enter(arrive, gAvatar, .5);
    enter(arrive + .9, gNotes, .4);
    tl.to(brows, { y: -7, duration: .35, ease: 'back.out(2)' }, arrive + .5)
      .to(gHead, { rotation: -8, duration: .5, ease: 'sine.inOut' }, arrive + .5)
      .to(armR, { rotation: -36, duration: .4, ease: 'sine.inOut', yoyo: true, repeat: 5 }, arrive + .4)
      .to(armL, { rotation: 30, duration: .5, ease: 'sine.inOut', yoyo: true, repeat: 3 }, arrive + .6);
    return arrive + 2.9 - t;
  });

  beat('In reply, tracking reads 543 body landmarks from every camera frame.', t => {
    leave(t, [gAvatar, gNotes]);
    leave(t + .5, whoB);
    enter(t + .3, gCam, .4);
    const arrive = send(t + .6, 5, C.violet, 1.0);
    cam(t + .5, FRAMES[4], MOVE);
    open(t + .9, 4);
    enter(arrive, gTrack, .3);
    tl.fromTo(facePts, { opacity: 0 }, { opacity: 1, duration: .05, stagger: .015, immediateRender: false }, arrive + .1)
      .to(TRACK, { n: 1, duration: 1.4, ease: 'power2.out', onUpdate: track }, arrive + .1)
      .to(TRACK, { f: 100, duration: 4, ease: 'none', onUpdate: track }, arrive + .1)
      .to(hands, { rotation: 10, duration: .4, yoyo: true, repeat: 5, ease: 'sine.inOut' }, arrive + .3);
    return arrive + 2.8 - t;
  });

  hold();
  beat('A neural tagger cuts the stream of frames into single signs.', t => {
    const arrive = send(t, 6, C.violet);
    cam(t, FRAMES[5], MOVE);
    open(t + .4, 5);
    tl.to(scan6, { attr: { x1: s6.bx + BW, x2: s6.bx + BW }, duration: 2.4, ease: 'none' }, arrive + .2)
      .to(sigPath, { attr: { 'stroke-dashoffset': 0 }, duration: 2.4, ease: 'none' }, arrive + .2)
      .to(cells6, { attr: { fill: C.pale }, duration: .1, stagger: 2.4 / STRIP.n }, arrive + .2);
    CUTS.forEach((c, k) => enter(arrive + .2 + 2.4 * c, cutLines[k], .15));
    tl.fromTo(segs, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .3, stagger: .8, ease: 'expo.out', immediateRender: false }, arrive + .2 + 2.4 * CUTS[0] - .3);
    return arrive + 2.8 - t;
  });

  beat('I3D, a 3D CNN on a cloud GPU, recognises each sign among 52.', t => {
    const arrive = send(t, 7, C.violet);
    cam(t, FRAMES[6], MOVE);
    open(t + .4, 6);
    SCORES.forEach((sc, r) => {
      const s0 = arrive + .2 + r * 1.3;
      tl.fromTo(kern, { x: KPATH.x0, y: KPATH.y0 }, { x: KPATH.x1, y: KPATH.y1, duration: .7, ease: 'power1.inOut', immediateRender: false }, s0)
        .to(layers, { attr: { fill: '#E4DAF3' }, duration: .12, stagger: .1, yoyo: true, repeat: 1 }, s0 + .3);
      bars7.forEach((b, k) => tl.to(b, { attr: { width: sc[k] * BARS.w, fill: sc[k] > .5 ? C.orange : C.bar }, duration: .4, ease: 'expo.out' }, s0 + .7));
      enter(s0 + 1.0, out7[r].g, .3);
    });
    return arrive + .2 + 3 * 1.3 + .2 - t;
  });

  beat('Language AI turns the glosses into a sentence, spoken in one of four voice tones.', t => {
    const arrive = send(t, 8, C.violet);
    cam(t, FRAMES[7], MOVE);
    open(t + .4, 7);
    tl.to(sentChars, { opacity: 1, duration: .05, stagger: .05 }, arrive + .2);
    const pick = arrive + .2 + sentChars.length * .05 + .2;
    tl.to(tones[1].box, { attr: { stroke: C.violet, 'stroke-width': 3 }, duration: .25 }, pick)
      .to(tones[1].wave, { attr: { stroke: C.violet }, duration: .25 }, pick);
    const home = send(pick + .5, 9, C.violet, 1.0);
    cam(pick + .4, FRAMES.phoneA, MOVE);
    leave(pick + .4, gMic);
    enter(pick + 1.2, whoA, .4);
    enter(home, gSpeak, .3);
    tl.to(arcs, { opacity: .15, duration: .3, yoyo: true, repeat: 5, stagger: .12, ease: 'sine.inOut' }, home + .2);
    return home + 2.2 - t;
  });

  beat('Both directions run live in the browser, between two phones.', t => {
    // panel text is sized for close shots, so it is gone before the camera pulls back
    leave(t, [gSpeak, gCam, whoA, ...allTxt]);
    cam(t + .3, FRAMES.over, 1.8);
    enter(t + .6, [gTitles, ...balloons], .6);
    return 2.6;
  });

  beat('', t => {
    leave(t, [...allBody, ...panels.map(p => p.g), gWires]);
    enter(t + .3, gScan, .4);
    tl.set(finders, { attr: { stroke: C.cobalt } }, t + .3).set(qrCells, { attr: { fill: C.ink } }, t + .3);
    return .9;
  });
}

  return Film.run({ svg, sub, open: FRAMES.over, setup, shots });
}
