import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Two phones face each other. The speech lane runs above their centre line through the 3D animation, the sign
   lane below it through sign recognition. A half-shot holds one phone, one lane and its box; the phone the
   shot leaves out lies wholly outside the frame. Each box shows the words it is working on as chips in the
   free band between the two lanes. */
const CH = FS * 0.6;                                         // advance of one IBM Plex Mono character at FS
const DEPTH = 6;                                             // offset of the plate drawn under a phone, a box and the code
const PH = { w: 170, h: 320, y: 190, r: 24, inset: 6, side: 14, end: 36, button: { y: 40, w: 4, h: 26 } };
const GAP = 150;                                             // between a phone and a box: holds a lane label ('speech', 6 characters) with margins
const BOX = { w: 284, top: 64, bot: 104, leading: 44 };      // box heights: one line of label, two lines
const A = { x: 0 }, B = { x: PH.w + 2 * GAP + BOX.w };
const BOXX = { x0: A.x + PH.w + GAP, x1: A.x + PH.w + GAP + BOX.w };
const MID = (BOXX.x0 + BOXX.x1) / 2;
const CY = PH.y + PH.h / 2;                                  // the centre line of both phones
const LANE = { top: CY - 70, bot: CY + 70, half: 10, chevron: 40 };
const screen = p => ({ x: p.x + PH.side, y: PH.y + PH.end, w: PH.w - 2 * PH.side, h: PH.h - 2 * PH.end });
const SA = screen(A), SB = screen(B);
const AC = SA.x + SA.w / 2, BC = SB.x + SB.w / 2;
const WHO_Y = PH.y - 24;                                     // baseline of the phone labels
const QR = { cell: 14, n: 13, finder: 5, mini: 7 };
QR.size = QR.cell * QR.n;
const VF = { w: 116, h: 116, tick: 20 };                     // the camera viewfinder on a screen during the scan
const AV = { head: SB.y + 32, r: 18, shoulder: SB.y + 72, hip: SB.y + 154, half: 38, elbow: 52, hand: 9 };
const TAG = { asl: SB.y + 188, auslan: SB.y + 229, boxH: 40, rise: 29 };   // baselines in screen B; rise: box top to baseline
TAG.boxW = 6 * CH + 16;                                       // 'Auslan' with a margin each side
const SPEED = 300;                                           // a token's speed along a lane, world units per second

/* an illustrative sentence in spoken order and in sign order, and one illustrative recognised sign */
const SPOKEN = ['what', 'your', 'name'], SIGNED = ['your', 'name', 'what'], REPLY = 'hello';
const CHIP = { h: 40, gap: 8, off: 16, tuck: 24, margin: 4 };   // off: from a box edge to its chips; tuck: how far a chip slides under the box as it fades
CHIP.w = (BOX.w - (SPOKEN.length - 1) * CHIP.gap) / SPOKEN.length;   // the row of chips is as wide as the box above it
if (Math.max(...SPOKEN.map(w => w.length)) * CH + 2 * CHIP.margin > CHIP.w) throw new Error('S2S word chips are narrower than their words');
CHIP.top = LANE.top + BOX.top / 2 + CHIP.off + CHIP.h / 2;      // centre line of the chips under the 3D animation
CHIP.bot = LANE.bot - BOX.bot / 2 - CHIP.off - CHIP.h / 2;      // centre line of the chip over sign recognition
CHIP.hop = CHIP.h + CHIP.gap;                                   // a chip passing the others drops below the row
const slotX = k => BOXX.x0 + CHIP.w / 2 + k * (CHIP.w + CHIP.gap);

const WAVE = [.35, .6, .9, .5, .75, 1, .65, .85, .45, .7, .4, .55, .3], WSTEP = 9, WBAR = 5;
const IN = { half: 56 };                                     // the spoken waveform, centred on screen A
const OUT = { spk: SA.y + 58, s: .6, y: SA.y + 164, half: 44, step: .12 };   // the speaker glyph and the played waveform under it; step: seconds per bar
const HEARD = { n: 6, half: 16 };                            // bars per word in the waveform the 3D animation receives
const HAND = { s: 1.25, wrist: [BC - 1, CY + 52], width: 14, swing: 9, lag: .07, vf: { w: 116, h: 176 } };   // lag: seconds the tracked points run behind the hand
const TRAIL = { n: 8, lag: .03, r: 7, taper: .6, settle: .1 };   // dots behind the signing hand, each lag seconds behind the last; settle: seconds after a stroke at which the trail is still drawn out

const FRAMES = {
  open: frame(MID - QR.size / 2, CY - QR.size / 2, MID + QR.size / 2, CY + QR.size / 2 + 50, 100),
  wide: frame(A.x, WHO_Y - FS, B.x + PH.w, PH.y + PH.h, 26),
  halfA: frame(A.x, WHO_Y - FS, BOXX.x1, PH.y + PH.h, 24),
  halfB: frame(BOXX.x0, WHO_Y - FS, B.x + PH.w, PH.y + PH.h, 24),
  phoneB: frame(B.x + PH.w - 'Deaf person'.length * CH, WHO_Y - FS, B.x + PH.w, PH.y + PH.h, 24),
};
/* a half-shot leaves the other phone wholly out of frame */
const [hax, , haw] = FRAMES.halfA.split(' ').map(Number), [hbx] = FRAMES.halfB.split(' ').map(Number);
if (hax + haw >= B.x || hbx <= A.x + PH.w) throw new Error('S2S half-shot frames reach the other phone');

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start') => el(p, 'text', { x, y, 'font-size': FS, fill, 'text-anchor': anchor }, text);
const corners = (p, cx, cy, w, h, color, L = VF.tick) => {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  return el(p, 'path', { d: `M${x0},${y0 + L} V${y0} H${x0 + L} M${x1 - L},${y0} H${x1} V${y0 + L} M${x1},${y1 - L} V${y1} H${x1 - L} M${x0 + L},${y1} H${x0} V${y1 - L}`, fill: 'none', stroke: color, 'stroke-width': 2.5 });
};
/* a tinted plate offset down and to the right gives the object above it thickness */
const plate = (p, x, y, w, h, rx) => el(p, 'rect', { x: x + DEPTH, y: y + DEPTH, width: w, height: h, rx, fill: C.pale, stroke: C.rule, 'stroke-width': 1.5 });
const waveBars = (p, cx, cy, half, heights, fill) => heights.map((h, k) => el(p, 'rect', { x: cx - (heights.length - 1) * WSTEP / 2 + k * WSTEP - WBAR / 2, y: cy - half * h, width: WBAR, height: 2 * half * h, rx: WBAR / 2, fill }));

/* a fixed bit pattern for the illustrative code: three finder squares, a clear separator, deterministic fill */
const qrOn = (i, j) => {
  const F = QR.finder, far = QR.n - F;
  for (const [a, b] of [[0, 0], [far, 0], [0, far]]) {
    const u = i - a, v = j - b;
    if (u >= -1 && u <= F && v >= -1 && v <= F) {
      if (u < 0 || v < 0 || u === F || v === F) return false;
      return Math.min(u, v, F - 1 - u, F - 1 - v) !== 1;
    }
  }
  return ((i * 7 + j * 13) * 37 % 100) > 48;
};
function drawQR(p, cx, cy, cell, color) {
  const x = cx - cell * QR.n / 2, y = cy - cell * QR.n / 2, cells = [];
  for (let i = 0; i < QR.n; i++) for (let j = 0; j < QR.n; j++) if (qrOn(i, j)) cells.push(el(p, 'rect', { x: x + i * cell + 1, y: y + j * cell + 1, width: cell - 2, height: cell - 2, fill: color }));
  return cells;
}
const gQR = group('s2s-qr');
plate(gQR, MID - QR.size / 2 - 10, CY - QR.size / 2 - 10, QR.size + 20, QR.size + 20, 0);
el(gQR, 'rect', { x: MID - QR.size / 2 - 10, y: CY - QR.size / 2 - 10, width: QR.size + 20, height: QR.size + 20, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gQR, 'rect', { x: MID - QR.size / 2 - 4, y: CY - QR.size / 2 - 4, width: QR.size + 8, height: QR.size + 8, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
drawQR(gQR, MID, CY, QR.cell, C.ink);
label(gQR, MID, CY + QR.size / 2 + 50, 'QR code', C.ink, 'middle');

/* the lanes: double rails with chevrons along the centre line that point the way the lane runs; each passes
   behind its box and runs on past the edge of a half-shot */
function lane(id, y, dir) {
  const g = group(id);
  g.dataset.bleed = '';
  const x0 = A.x + PH.w, x1 = B.x;
  for (const dy of [-LANE.half, LANE.half]) line(g, x0, y + dy, x1, y + dy, C.ink, 2);
  for (let x = x0 + LANE.chevron / 2; x < x1; x += LANE.chevron) el(g, 'path', { d: `M${x - 3 * dir},${y - 5} L${x + 3 * dir},${y} L${x - 3 * dir},${y + 5}`, fill: 'none', stroke: C.rule, 'stroke-width': 1.5 });
  return g;
}
const gTop = lane('s2s-topLane', LANE.top, 1), gBot = lane('s2s-botLane', LANE.bot, -1);
const laneTag = (x0, x1, y, text) => label(svg, (x0 + x1) / 2, y, text, C.grey, 'middle');
const tags = {
  topSpeech: laneTag(A.x + PH.w, BOXX.x0, LANE.top - LANE.half - 14, 'speech'),
  topSigns: laneTag(BOXX.x1, B.x, LANE.top - LANE.half - 14, 'signs'),
  botSigns: laneTag(BOXX.x1, B.x, LANE.bot + LANE.half + 36, 'signs'),
  botSpeech: laneTag(A.x + PH.w, BOXX.x0, LANE.bot + LANE.half + 36, 'speech'),
};

/* the words a box is working on: drawn under the boxes, so a chip slides out from under a box edge and back.
   The 3D animation receives the speech as a waveform, one cluster of bars per word. */
const gWords = group('s2s-words');
const heard = SPOKEN.map((_, k) => waveBars(gWords, slotX(k), CHIP.top, HEARD.half, Array.from({ length: HEARD.n }, (_, j) => WAVE[(k * HEARD.n + j) % WAVE.length]), C.cobalt));
const chip = (word, color, w) => {
  const g = el(gWords, 'g', {});
  const r = el(g, 'rect', { x: -w / 2, y: -CHIP.h / 2, width: w, height: CHIP.h, rx: 3, fill: '#fff', stroke: color, 'stroke-width': 1.5 });
  return { g, r, text: label(g, 0, 11, word, C.ink, 'middle'), slot: SIGNED.indexOf(word) };
};
const chips = SPOKEN.map(word => chip(word, C.cobalt, CHIP.w));
const reply = chip(REPLY, C.violet, REPLY.length * CH + 16);

/* the two boxes, double outlined */
function box(id, y, h, lines, color) {
  const g = group(id);
  plate(g, BOXX.x0, y - h / 2, BOX.w, h, 4);
  const r = el(g, 'rect', { x: BOXX.x0, y: y - h / 2, width: BOX.w, height: h, rx: 4, fill: '#fff', stroke: color, 'stroke-width': 2 });
  el(g, 'rect', { x: BOXX.x0 + 6, y: y - h / 2 + 6, width: BOX.w - 12, height: h - 12, rx: 2, fill: 'none', stroke: color, 'stroke-width': 1 });
  lines.forEach((text, k) => label(g, MID, y + 11 + (k - (lines.length - 1) / 2) * BOX.leading, text, color, 'middle'));
  return { g, r };
}
const anim = box('s2s-anim', LANE.top, BOX.top, ['3D animation'], C.cobalt);
const rec = box('s2s-rec', LANE.bot, BOX.bot, ['sign', 'recognition'], C.violet);

/* the phones: a plate for thickness, a double outline, a tinted screen, an earpiece slot with a camera, a side
   button and a home bar; each label is aligned to its phone's outer edge, so a label wider than the phone
   overhangs only the gap */
function phone(p, x, who, outer) {
  plate(p, x, PH.y, PH.w, PH.h, PH.r);
  el(p, 'rect', { x: x - PH.button.w, y: PH.y + PH.button.y, width: PH.button.w + 2, height: PH.button.h, rx: 2, fill: C.ink });
  el(p, 'rect', { x, y: PH.y, width: PH.w, height: PH.h, rx: PH.r, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
  el(p, 'rect', { x: x + PH.inset, y: PH.y + PH.inset, width: PH.w - 2 * PH.inset, height: PH.h - 2 * PH.inset, rx: PH.r - PH.inset, fill: 'none', stroke: C.ink, 'stroke-width': 1 });
  el(p, 'rect', { x: x + PH.side, y: PH.y + PH.end, width: PH.w - 2 * PH.side, height: PH.h - 2 * PH.end, rx: 3, fill: C.pale, stroke: C.rule, 'stroke-width': 1.5 });
  line(p, x + PH.w / 2 - 22, PH.y + PH.end / 2 + 2, x + PH.w / 2 + 22, PH.y + PH.end / 2 + 2, C.ink, 2, { 'stroke-linecap': 'round' });
  el(p, 'circle', { cx: x + PH.w / 2 + 36, cy: PH.y + PH.end / 2 + 2, r: 3, fill: '#fff', stroke: C.ink, 'stroke-width': 1.5 });
  line(p, x + PH.w / 2 - 30, PH.y + PH.h - PH.end / 2 - 2, x + PH.w / 2 + 30, PH.y + PH.h - PH.end / 2 - 2, C.ink, 2, { 'stroke-linecap': 'round' });
  label(p, outer === 'start' ? x : x + PH.w, WHO_Y, who, C.ink, outer);
}
const gPhones = group('s2s-phones');
phone(gPhones, A.x, 'hearing person', 'start');
phone(gPhones, B.x, 'Deaf person', 'end');

/* the scan: a viewfinder with the code on each screen and a dashed sight line to the code, which turn teal
   once the two phones are joined */
const gScan = group('s2s-scan');
const sights = [line(gScan, MID - QR.size / 2 - 10, CY, A.x + PH.w, CY, C.cobalt, 2, { 'stroke-dasharray': '6 6' }),
  line(gScan, MID + QR.size / 2 + 10 + DEPTH, CY, B.x, CY, C.cobalt, 2, { 'stroke-dasharray': '6 6' })];
const finders = [corners(gScan, AC, CY, VF.w, VF.h, C.cobalt), corners(gScan, BC, CY, VF.w, VF.h, C.cobalt)];
const miniCells = [...drawQR(gScan, AC, CY, QR.mini, C.cobalt), ...drawQR(gScan, BC, CY, QR.mini, C.cobalt)];

/* phone A: speech in as a waveform; speech out as a waveform that a playhead plays under a speaker */
const gWave = group('s2s-wave');
const bars = waveBars(gWave, AC, CY, IN.half, WAVE, C.cobalt);
const gSpeak = group('s2s-speaker');
const SPK = AC - 9 * OUT.s;                                   // the glyph spans SPK - 30 s to SPK + 48 s, centred on the screen
el(gSpeak, 'path', { d: `M${SPK - 30 * OUT.s},${OUT.spk - 14 * OUT.s} h${18 * OUT.s} l${24 * OUT.s},${-22 * OUT.s} v${72 * OUT.s} l${-24 * OUT.s},${-22 * OUT.s} h${-18 * OUT.s} z`, fill: '#fff', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' });
const arcs = [22, 40].map(r => r * OUT.s).map(r => el(gSpeak, 'path', { d: `M${SPK + 8 * OUT.s + r * Math.cos(-.8)},${OUT.spk + r * Math.sin(-.8)} A${r},${r} 0 0 1 ${SPK + 8 * OUT.s + r * Math.cos(.8)},${OUT.spk + r * Math.sin(.8)}`, fill: 'none', stroke: C.cobalt, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
const played = waveBars(gSpeak, AC, OUT.y, OUT.half, WAVE, C.rule);
const PLAY = { x: AC - WAVE.length * WSTEP / 2, run: WAVE.length * WSTEP };
const playhead = line(gSpeak, PLAY.x, OUT.y - OUT.half - 8, PLAY.x, OUT.y + OUT.half + 8, C.ink, 1.5);

/* phone B: a signing 3D character drawn as a wireframe with no facial features, its language tags, and the
   signer's hand with its tracked points */
const gAvatar = group('s2s-avatar');
el(gAvatar, 'circle', { cx: BC, cy: AV.head, r: AV.r, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gAvatar, 'ellipse', { cx: BC, cy: AV.head, rx: AV.r, ry: AV.r / 3, fill: 'none', stroke: C.rule, 'stroke-width': 1 });
el(gAvatar, 'ellipse', { cx: BC, cy: AV.head, rx: AV.r / 2.5, ry: AV.r, fill: 'none', stroke: C.rule, 'stroke-width': 1 });
line(gAvatar, BC, AV.head + AV.r, BC, AV.shoulder, C.ink, 2);
el(gAvatar, 'path', { d: `M${BC - AV.half},${AV.hip} L${BC - AV.half},${AV.shoulder + 16} Q${BC - AV.half},${AV.shoulder} ${BC - AV.half + 16},${AV.shoulder} H${BC + AV.half - 16} Q${BC + AV.half},${AV.shoulder} ${BC + AV.half},${AV.shoulder + 16} L${BC + AV.half},${AV.hip}`, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
/* contour lines round the torso, as on a wireframe model */
for (let y = AV.shoulder + 28; y < AV.hip; y += 22) el(gAvatar, 'path', { d: `M${BC - AV.half},${y} Q${BC},${y + 9} ${BC + AV.half},${y}`, fill: 'none', stroke: C.rule, 'stroke-width': 1 });
line(gAvatar, BC, AV.shoulder + 6, BC, AV.hip, C.rule, 1, { 'stroke-dasharray': '2 4' });
/* arms are drawn over the torso with a white underlay, so they read as held in front of it */
const limb = (p, d) => { el(p, 'path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 8, 'stroke-linecap': 'round' }); el(p, 'path', { d, fill: 'none', stroke: C.ink, 'stroke-width': 2, 'stroke-linecap': 'round' }); };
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
const asl = label(svg, BC, TAG.asl, 'ASL', C.ink, 'middle');
const gAuslan = group('s2s-auslan');
el(gAuslan, 'rect', { x: BC - TAG.boxW / 2, y: TAG.auslan - TAG.rise, width: TAG.boxW, height: TAG.boxH, rx: 3, fill: '#fff', stroke: C.grey, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
label(gAuslan, BC, TAG.auslan, 'Auslan', C.grey, 'middle');

/* the signer's hand: every bone drawn wide in ink and again narrower in white leaves the outline of the hand.
   The tracked points are the wrist and each finger's knuckle and tip. */
const HAND_PTS = [[0, 0], [-16, -8], [-24, -20], [-28, -32], [-30, -42], [-10, -30], [-12, -48], [-13, -60], [-14, -70], [0, -32], [0, -52], [0, -65], [0, -76], [10, -30], [12, -48], [13, -60], [14, -70], [19, -24], [24, -38], [27, -48], [29, -56]];
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [0, 9], [9, 10], [10, 11], [11, 12], [0, 13], [13, 14], [14, 15], [15, 16], [0, 17], [17, 18], [18, 19], [19, 20], [5, 9], [9, 13], [13, 17]];
const FINGERS = [[2, 4], [5, 8], [9, 12], [13, 16], [17, 20]];   // knuckle and tip
const gHand = group('s2s-hand');
corners(gHand, BC, CY + 4, HAND.vf.w, HAND.vf.h, C.violet);
const hp = HAND_PTS.map(([x, y]) => [HAND.wrist[0] + x * HAND.s, HAND.wrist[1] + y * HAND.s]);
const gHandShape = el(gHand, 'g', {});
for (const [stroke, w] of [[C.ink, HAND.width], ['#fff', HAND.width - 3]]) BONES.forEach(([a, b]) => line(gHandShape, hp[a][0], hp[a][1], hp[b][0], hp[b][1], stroke, w, { 'stroke-linecap': 'round' }));
const gTrack = el(gHand, 'g', {});
const trackLines = FINGERS.flatMap(([k, tip]) => [[0, k], [k, tip]]).map(([a, b]) => line(gTrack, hp[a][0], hp[a][1], hp[b][0], hp[b][1], C.violet, 1.5));
const trackDots = [0, ...FINGERS.flat()].map(k => el(gTrack, 'circle', { cx: hp[k][0], cy: hp[k][1], r: 4, fill: C.violet }));

/* a token carries one message along a lane: ink on the way into a box, cobalt on the way out */
const token = el(svg, 'g', { id: 's2s-token' });
el(token, 'circle', { r: 10, fill: '#fff', stroke: 'currentColor', 'stroke-width': 2.5 });
el(token, 'circle', { r: 4, fill: 'currentColor' });
const at = (x, y) => `translate(${x},${y})`;

/* ---------- the shot ---------- */
function setup({ tl }) {
  tl.set([gPhones, gScan, gTop, gBot, anim.g, rec.g, ...Object.values(tags), gWave, gSpeak, gAvatar, asl, gAuslan, gHand, token, reply.g, ...chips.map(c => c.g)], { opacity: 0 }, 0)
    .set(gQR, { opacity: 1 }, 0)
    .set(miniCells, { attr: { fill: C.cobalt } }, 0)
    .set([...finders, ...sights], { attr: { stroke: C.cobalt } }, 0)
    .set(bars, { scaleY: 1, transformOrigin: '50% 50%' }, 0)
    .set(heard.flat(), { scaleY: 0, transformOrigin: '50% 50%' }, 0)
    .set(played, { scaleY: .12, transformOrigin: '50% 50%', attr: { fill: C.rule } }, 0)
    .set(playhead, { x: 0, opacity: 0 }, 0)
    .set(arcs, { opacity: 1 }, 0)
    .set([anim.r, rec.r], { attr: { 'stroke-width': 2 } }, 0)
    .set(armL, { rotation: 0, svgOrigin: `${ELB.l[0]} ${ELB.l[1]}` }, 0)
    .set([armR, ...trail], { rotation: 0, svgOrigin: `${ELB.r[0]} ${ELB.r[1]}` }, 0)
    .set([gHandShape, gTrack], { rotation: 0, svgOrigin: `${HAND.wrist[0]} ${HAND.wrist[1]}` }, 0)
    .set(trackDots, { scale: 0, transformOrigin: '50% 50%' }, 0)
    .set(trackLines, { opacity: 0 }, 0)
    .set(chips.map(c => c.text), { attr: { fill: C.ink } }, 0)
    .set(chips.map(c => c.r), { attr: { 'stroke-width': 1.5 } }, 0)
    .set(reply.g, { x: MID, y: CHIP.bot + CHIP.tuck }, 0)
    .set(token, { attr: { transform: at(A.x + PH.w, LANE.top) } }, 0);
  chips.forEach((c, k) => tl.set(c.g, { x: slotX(k), y: CHIP.top }, 0));
}

function shots({ tl, beat, cam, enter, leave, hold }) {
  const MOVE = 1.4;
  const pulse = (t, r) => tl.to(r, { attr: { 'stroke-width': 4 }, duration: .2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t);
  /* one message along a lane from x0 to x1; returns when it arrives */
  const travel = (t, x0, x1, y, color) => {
    const d = Math.abs(x1 - x0) / SPEED;
    tl.set(token, { opacity: 1, color, attr: { transform: at(x0, y) } }, t)
      .fromTo(token, { attr: { transform: at(x0, y) } }, { attr: { transform: at(x1, y) }, duration: d, ease: 'sine.inOut', immediateRender: false }, t)
      .set(token, { opacity: 0 }, t + d);
    return t + d;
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

  beat('One QR code joins two phones, with nothing to install.', () => 0);

  beat('A hearing person and a Deaf person each scan it.', t => {
    cam(t, FRAMES.wide, MOVE);
    enter(t + 1.0, gPhones, .6);
    enter(t + 1.7, gScan, .5);
    tl.to(miniCells, { attr: { fill: C.teal }, duration: .4, ease: 'power1.inOut' }, t + 2.8)
      .to([...finders, ...sights], { attr: { stroke: C.teal }, duration: .4, ease: 'power1.inOut' }, t + 2.8);
    return 3.2;
  });

  beat('When the hearing person speaks, the speech goes to the 3D animation.', t => {
    leave(t, [gQR, gScan]);
    cam(t + .3, FRAMES.halfA, MOVE);
    enter(t + 1.4, [gTop, anim.g, tags.topSpeech], .5);
    enter(t + 1.9, gWave, .4);
    tl.to(bars, { scaleY: .25, duration: .22, ease: 'sine.inOut', yoyo: true, repeat: 7, stagger: { each: .05, from: 'center' } }, t + 2.1);
    const arrived = travel(t + 2.6, A.x + PH.w, BOXX.x0, LANE.top, C.ink);
    pulse(arrived, anim.r);
    tl.to(heard.flat(), { scaleY: 1, duration: .3, ease: 'expo.out', stagger: .02 }, arrived + .3);
    /* each cluster of bars becomes its word */
    const words = arrived + 1.0, EACH = .25;
    chips.forEach((c, k) => {
      tl.to(heard[k], { scaleY: 0, duration: .25, ease: 'power2.in' }, words + k * EACH);
      enter(words + k * EACH + .2, c.g, .35);
    });
    /* the words take sign order: a word that moves back drops below the row to pass the others */
    const reorder = words + (chips.length - 1) * EACH + .5 + .4;
    chips.forEach((c, k) => {
      if (c.slot > k) tl.to(c.g, { y: CHIP.top + CHIP.hop, duration: .25, ease: 'power2.inOut' }, reorder)
        .to(c.g, { x: slotX(c.slot), duration: .5, ease: 'power2.inOut' }, reorder + .25)
        .to(c.g, { y: CHIP.top, duration: .25, ease: 'power2.inOut' }, reorder + .75);
      else if (c.slot < k) tl.to(c.g, { x: slotX(c.slot), duration: .5, ease: 'power2.inOut' }, reorder + .25);
    });
    return reorder + 1.1 - t;
  });

  hold();
  beat('A character on the other phone signs it in American Sign Language.', t => {
    leave(t, tags.topSpeech);
    cam(t, FRAMES.halfB, MOVE);
    leave(t + .6, gWave);
    enter(t + MOVE - .2, [tags.topSigns, gAvatar, asl], .5);
    /* word by word in sign order: the chip slides under the box, a message runs to the phone, the character signs */
    let done = t;
    [...chips].sort((a, b) => a.slot - b.slot).forEach((c, k) => {
      const s = t + MOVE + k * .9;
      tl.to(c.text, { attr: { fill: C.cobalt }, duration: .15 }, s)
        .to(c.r, { attr: { 'stroke-width': 3 }, duration: .15 }, s)
        .to(c.g, { y: CHIP.top - CHIP.tuck, opacity: 0, duration: .3, ease: 'power2.in' }, s + .15);
      done = stroke(travel(s + .45, BOXX.x1, B.x, LANE.top, C.cobalt), k);
    });
    return done + TRAIL.settle - t;
  });

  beat('When the Deaf person signs, the signs are recognised.', t => {
    leave(t, [gTop, anim.g, tags.topSigns, gAvatar, asl]);
    enter(t + .5, [gBot, rec.g, tags.botSigns], .5);
    enter(t + .8, gHand, .5);
    sway(gHandShape, t + 1.1);
    sway(gTrack, t + 1.1 + HAND.lag);
    tl.to(trackLines, { opacity: 1, duration: .3, ease: 'power1.out' }, t + 1.5)
      .to(trackDots, { scale: 1, duration: .25, ease: 'back.out(2)', stagger: .03 }, t + 1.5);
    const arrived = travel(t + 1.1 + SWAY.d - .5, B.x, BOXX.x1, LANE.bot, C.ink);
    pulse(arrived, rec.r);
    tl.to(reply.g, { y: CHIP.bot, opacity: 1, duration: .5, ease: 'expo.out' }, arrived + .2);
    return arrived + .8 - t;
  });

  beat('The recognised signs are spoken aloud on the hearing person’s phone.', t => {
    leave(t, tags.botSigns);
    cam(t, FRAMES.halfA, MOVE);
    leave(t + .6, gHand);
    enter(t + MOVE - .2, tags.botSpeech, .4);
    tl.to(reply.g, { y: CHIP.bot + CHIP.tuck, opacity: 0, duration: .3, ease: 'power2.in' }, t + MOVE);
    const arrived = travel(t + MOVE + .3, BOXX.x0, A.x + PH.w, LANE.bot, C.cobalt);
    enter(arrived, gSpeak, .4);
    /* the playhead crosses the waveform and each bar it passes sounds */
    const play = arrived + .3, d = WAVE.length * OUT.step;
    tl.set(playhead, { opacity: 1 }, play)
      .fromTo(playhead, { x: 0 }, { x: PLAY.run, duration: d, ease: 'none', immediateRender: false }, play)
      .set(playhead, { opacity: 0 }, play + d)
      .to(played, { scaleY: 1, attr: { fill: C.cobalt }, duration: .25, ease: 'power2.out', stagger: OUT.step }, play)
      .to(arcs, { opacity: .15, duration: .3, ease: 'sine.inOut', yoyo: true, repeat: 5, stagger: .12 }, play);
    return play + d + .25 - t;
  });

  beat('Next come more signs and Auslan, the sign language used in Australia.', t => {
    leave(t, [gBot, rec.g, tags.botSpeech]);
    cam(t, FRAMES.phoneB, MOVE);
    leave(t + .6, gSpeak);
    tl.set([armL, armR, ...trail], { rotation: 0 }, t);
    enter(t + MOVE - .2, [gAvatar, asl], .5);
    let done = t;
    [0, 1, 2, 0].forEach((pose, k) => { done = stroke(t + MOVE + .2 + k * (STROKE + TRAIL.n * TRAIL.lag), pose); });
    enter(t + MOVE + .9, gAuslan, .5);
    return done + TRAIL.settle - t;
  });

  beat('', t => {
    leave(t, [gPhones, gAvatar, asl, gAuslan]);
    cam(t + .2, FRAMES.open, 1.6);
    enter(t + 1.0, gQR, .6);
    tl.set(miniCells, { attr: { fill: C.cobalt } }, t + .4)
      .set([...finders, ...sights], { attr: { stroke: C.cobalt } }, t + .4);
    return 1.8;
  });
}

  return Film.run({ svg, sub, open: FRAMES.open, setup, shots });
}
