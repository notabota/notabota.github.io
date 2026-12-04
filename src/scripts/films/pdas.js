import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* Four stations, each framed alone: the app with its spoken questions (north-west), the read-aloud test below it,
   the eye-tracking screen east of the test and the dashboard above the screen. A station is hidden unless the
   camera frames it. */
const CH = FS * 0.6;                                 // advance of one IBM Plex Mono character at FS
const SHADOW = 8;                                    // offset of the pale layer under each raised object

const PHONE = { x: 160, y: 140, w: 250, h: 430, r: 34, bezel: 12 };
const PCX = PHONE.x + PHONE.w / 2;
const SPEAKER = { y: PHONE.y + 150, r: 62, k: 1.8 };  // k scales the loudspeaker glyph
const LEVEL = { y: PHONE.y + 268, n: 9, step: 16, amp: 22 };
const STEPS = { y: PHONE.y + PHONE.h - 74, gap: 44, r: 8 };
const QUEST = ['reversed letters', 'difficulty with spelling'];
const VOICE = { x: PHONE.x + PHONE.w + 14, y: PHONE.y + PHONE.h / 2, radii: [24, 42, 60], half: .75 };
const CARD = { x: PHONE.x + PHONE.w + 96, h: 96, pad: 30, gap: 64, tail: 18 };
CARD.w = Math.max(...QUEST.map(q => q.length)) * CH + 2 * CARD.pad;
const cardY = k => VOICE.y + (k ? CARD.gap / 2 : -CARD.gap / 2 - CARD.h);

const WFS = 60, WCH = WFS * 0.6;                    // passage words are drawn larger than labels
const TEXT = ['the', 'dog', 'was'];
const HEARD = ['the', 'bog', 'saw'];                // an illustrative reading with two reversals
const DIFF = TEXT.map((w, k) => w !== HEARD[k]);
const SHEET = { x: 170, y: 780, h: 150, margin: 78, fold: 26, pad: 46 };
const ICON_X = SHEET.x + 32;                         // the microphone and the transcript mark sit under the sheet's margin
const WGAP = 2 * WCH;
const wordX = []; { let x = SHEET.x + 146; for (const w of TEXT) { wordX.push(x); x += w.length * WCH + WGAP; } }
const wordW = k => TEXT[k].length * WCH;
const wordC = k => wordX[k] + wordW(k) / 2;
const PASS_END = wordX[TEXT.length - 1] + wordW(TEXT.length - 1);
SHEET.w = PASS_END + SHEET.pad - SHEET.x;
/* baselines and centre lines below the sheet's top edge; the transcript is written at `heard` and compared at `near` */
const ROW = { greek: SHEET.y + 44, text: SHEET.y + 120, mark: SHEET.y + 176, wave: SHEET.y + 210, near: SHEET.y + 264, heard: SHEET.y + 330, count: SHEET.y + 346 };
const WAVE = { step: 6, amp: 28, head: 38, bracket: 40 };
const BOX = { pad: 10, up: 52, down: 14 };           // the outline drawn round a misread word
const TALLY = { x: wordX[0] + 'differences = 0'.length * CH + 40, step: 30, size: 18 };

const SCREEN = { x: 1180, y: 880, w: 580, h: 400, bezel: 14, neck: 26, foot: 12 };
const SCX = SCREEN.x + SCREEN.w / 2;
const WEBCAM = { w: 76, h: 44, clip: 6 };
const PAGE = { x: SCREEN.x + 50, y: SCREEN.y + 80, pitch: 80, unit: 21, bar: 14 };
const LINES = [[3, 3, 3, 2, 3, 3], [5, 2, 4, 3, 4], [2, 6, 3, 4, 2], [4, 3, 5]];   // letters per drawn word
/* fixations: line, word, radius (a longer rest draws a larger dot); the eighth looks back one word */
const GAZE = [[0, 0, 9], [0, 1, 13], [0, 2, 10], [0, 4, 9], [0, 5, 11], [1, 0, 10], [1, 2, 12], [1, 1, 14], [1, 3, 9], [1, 4, 10], [2, 1, 12], [2, 2, 9], [2, 4, 10], [3, 0, 11], [3, 2, 12]];
const PACE = { saccade: .12, sweep: .26, rest: .013 };   // seconds per saccade, per return sweep, per unit of radius
const EYE = { x: SCREEN.x + SCREEN.w + 40, w: 190, h: 150, half: 62, lid: 52, iris: 19, pupil: 9, dx: 10, dy: 4 };
EYE.y = SCREEN.y + (SCREEN.h - EYE.h) / 2;
EYE.cx = EYE.x + EYE.w / 2; EYE.cy = EYE.y + EYE.h / 2;

const DASH = { x: 1180, y: 150, w: 780, bar: 44, side: 150, row: 112, pad: 16 };
DASH.h = DASH.bar + 2 * DASH.pad + 3 * DASH.row;
const VALUE = { x: DASH.x + DASH.side + 290, end: DASH.x + DASH.w - 30 };
const TRACE = { sx: .6, sy: .22 };                   // scale of the gaze path kept in the record

const FRAMES = {
  app: frame(PHONE.x, PHONE.y - 20 - FS, CARD.x + CARD.w + SHADOW, PHONE.y + PHONE.h + SHADOW),
  read: frame(SHEET.x, SHEET.y, SHEET.x + SHEET.w + SHADOW, ROW.count + 14),
  gaze: frame(SCREEN.x, SCREEN.y - WEBCAM.clip - WEBCAM.h, EYE.x + EYE.w + SHADOW, SCREEN.y + SCREEN.h + SCREEN.neck + SCREEN.foot),
  record: frame(DASH.x, DASH.y - 20 - FS, DASH.x + DASH.w + SHADOW, DASH.y + DASH.h + SHADOW),
};

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start', size = FS) => el(p, 'text', { x, y, 'font-size': size, fill, 'text-anchor': anchor }, text);
const path = (p, d, stroke, w = 2, extra = {}) => el(p, 'path', Object.assign({ d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, extra));
/* a path that api.draw() reveals; a round cap would show as a dot while the path is still undrawn */
const drawn = { pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, 'stroke-linecap': 'butt' };
const raised = (p, x, y, w, h, rx, stroke = C.ink, sw = 2) => {
  el(p, 'rect', { x: x + SHADOW, y: y + SHADOW, width: w, height: h, rx, fill: C.pale });
  return el(p, 'rect', { x, y, width: w, height: h, rx, fill: '#fff', stroke, 'stroke-width': sw });
};
const pill = (p, x, cy, w, h, fill) => el(p, 'rect', { x, y: cy - h / 2, width: w, height: h, rx: h / 2, fill });

/* the app: a phone whose loudspeaker asks, a voice level, and one step mark per question */
const gApp = group('pdas-app');
label(gApp, PHONE.x, PHONE.y - 20, 'screening app', C.grey);
raised(gApp, PHONE.x, PHONE.y, PHONE.w, PHONE.h, PHONE.r);
el(gApp, 'rect', { x: PHONE.x + PHONE.bezel, y: PHONE.y + PHONE.bezel, width: PHONE.w - 2 * PHONE.bezel, height: PHONE.h - 2 * PHONE.bezel, rx: PHONE.r - PHONE.bezel, fill: C.pale, stroke: C.ink, 'stroke-width': 1 });
pill(gApp, PCX - 22, PHONE.y + 32, 44, 8, C.ink);
pill(gApp, PCX - 36, PHONE.y + PHONE.h - 30, 72, 5, C.rule);
el(gApp, 'circle', { cx: PCX, cy: SPEAKER.y, r: SPEAKER.r, fill: '#fff', stroke: C.rule, 'stroke-width': 1.5 });
const sk = SPEAKER.k, sx = PCX - 22.5 * sk, sy = SPEAKER.y;
el(gApp, 'path', { d: `M${sx},${sy - 8 * sk} h${10 * sk} l${12 * sk},${-10 * sk} v${36 * sk} l${-12 * sk},${-10 * sk} h${-10 * sk} z`, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
const arcAt = (cx, cy, r, half) => `M${cx + r * Math.cos(-half)},${cy + r * Math.sin(-half)} A${r},${r} 0 0 1 ${cx + r * Math.cos(half)},${cy + r * Math.sin(half)}`;
const waves = [10, 19].map(r => path(gApp, arcAt(sx + 26 * sk, sy, r * sk, .8), C.cobalt, 3));
const level = Array.from({ length: LEVEL.n }, (_, i) => {
  const x = PCX + (i - (LEVEL.n - 1) / 2) * LEVEL.step, a = LEVEL.amp * (.45 + .55 * Math.abs(Math.sin(1.3 * i + .6)));
  return line(gApp, x, LEVEL.y - a, x, LEVEL.y + a, C.cobalt, 4, { 'stroke-linecap': 'round' });
});
line(gApp, PCX - STEPS.gap / 2, STEPS.y, PCX + STEPS.gap / 2, STEPS.y, C.rule, 2);
const steps = QUEST.map((_, k) => el(gApp, 'circle', { cx: PCX + (k - .5) * STEPS.gap, cy: STEPS.y, r: STEPS.r, fill: '#fff', stroke: C.rule, 'stroke-width': 2 }));
/* the spoken questions: the voice leaves the phone as arcs and each question arrives as a speech card */
const voice = VOICE.radii.map(r => path(gApp, arcAt(VOICE.x, VOICE.y, r, VOICE.half), C.cobalt, 2.5));
const cards = QUEST.map((q, k) => {
  const g = el(gApp, 'g', {}), x = CARD.x, y = cardY(k), w = CARD.w, h = CARD.h, r = 14, ty = k ? y + 28 : y + h - 28;
  const d = `M${x + r},${y} H${x + w - r} a${r},${r} 0 0 1 ${r},${r} V${y + h - r} a${r},${r} 0 0 1 ${-r},${r} H${x + r} a${r},${r} 0 0 1 ${-r},${-r} V${ty + 10} l${-CARD.tail},-10 l${CARD.tail},-10 V${y + r} a${r},${r} 0 0 1 ${r},${-r} z`;
  el(g, 'path', { d, fill: C.pale, transform: `translate(${SHADOW},${SHADOW})` });
  el(g, 'path', { d, fill: '#fff', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' });
  label(g, x + CARD.pad, y + h / 2 + 11, q, C.ink);
  return g;
});

/* the passage: a sheet with one line of drawn text above the line that is read */
const gSheet = group('pdas-sheet');
const sheetD = `M${SHEET.x},${SHEET.y} H${SHEET.x + SHEET.w - SHEET.fold} L${SHEET.x + SHEET.w},${SHEET.y + SHEET.fold} V${SHEET.y + SHEET.h} H${SHEET.x} z`;
el(gSheet, 'path', { d: sheetD, fill: C.pale, transform: `translate(${SHADOW},${SHADOW})` });
el(gSheet, 'path', { d: sheetD, fill: '#fff', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' });
el(gSheet, 'path', { d: `M${SHEET.x + SHEET.w - SHEET.fold},${SHEET.y} v${SHEET.fold} h${SHEET.fold}`, fill: C.pale, stroke: C.ink, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
line(gSheet, SHEET.x + SHEET.margin, SHEET.y + 12, SHEET.x + SHEET.margin, SHEET.y + SHEET.h - 12, C.rule, 1.5);
{ let x = wordX[0]; for (const n of [2, 4, 3]) { pill(gSheet, x, ROW.greek, n * WCH * .6, 14, C.rule); x += (n * .6 + 1) * WCH; } }
const textWords = TEXT.map((w, k) => label(gSheet, wordC(k), ROW.text, w, C.ink, 'middle', WFS));

/* the recording: a microphone, amplitude bars that are loud within each word, a playhead, and a bracket closing each word */
const gRec = group('pdas-rec');
const mic = el(gRec, 'rect', { x: ICON_X - 11, y: ROW.wave - 28, width: 22, height: 38, rx: 11, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
path(gRec, `M${ICON_X - 18},${ROW.wave - 6} v4 a18,18 0 0 0 36,0 v-4 M${ICON_X},${ROW.wave + 16} v12 M${ICON_X - 12},${ROW.wave + 28} h24`, C.ink);
const bars = [];
for (let x = wordX[0], i = 0; x <= PASS_END; x += WAVE.step, i++) {
  const spoken = wordX.some((w0, k) => x >= w0 && x <= w0 + wordW(k));
  const a = spoken ? .25 + .75 * Math.abs(Math.sin(i * 1.7) * .6 + Math.sin(i * .53) * .4) : .08;
  bars.push(line(gRec, x, ROW.wave - a * WAVE.amp, x, ROW.wave + a * WAVE.amp, C.rule, 2.5, { 'stroke-linecap': 'round' }));
}
const brackets = TEXT.map((_, k) => path(gRec, `M${wordX[k]},${ROW.wave + WAVE.bracket - 8} v8 H${wordX[k] + wordW(k)} v-8`, C.grey, 2, drawn));
const head = group('pdas-head');
line(head, wordX[0], ROW.wave - WAVE.head, wordX[0], ROW.wave + WAVE.head, C.cobalt, 2.5, { 'stroke-linecap': 'round' });
el(head, 'circle', { cx: wordX[0], cy: ROW.wave - WAVE.head, r: 5, fill: C.cobalt });

/* the transcript: a speech mark and the words as heard */
const gHeard = group('pdas-heard');
const hy = ROW.heard - 20;
el(gHeard, 'path', { d: `M${ICON_X - 24},${hy - 18} h48 v30 h-30 l-10,10 v-10 h-8 z`, fill: '#fff', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' });
path(gHeard, `M${ICON_X - 14},${hy - 8} h28 M${ICON_X - 14},${hy + 2} h18`, C.grey);
const heardWords = HEARD.map((w, k) => label(gHeard, wordC(k), ROW.heard, w, C.ink, 'middle', WFS));

/* the comparison, word by word: an equals sign and a tick where the words agree, an unequal sign and outlines where they differ */
const gCmp = group('pdas-compare');
const signs = TEXT.map((_, k) => path(gCmp, `M-10,-4 h20 M-10,4 h20${DIFF[k] ? ' M-6,11 L6,-11' : ''}`, DIFF[k] ? C.rose : C.teal, 2.5, { transform: `translate(${wordC(k)},${ROW.mark})` }));
const ticks = TEXT.map((_, k) => DIFF[k] ? null : path(gCmp, `M${wordC(k) - 18},${ROW.near - 20} l12,13 l24,-28`, C.teal, 4, drawn));
const boxes = TEXT.map((_, k) => DIFF[k] ? [ROW.text, ROW.near].map(y => el(gCmp, 'rect', { x: wordX[k] - BOX.pad, y: y - BOX.up, width: wordW(k) + 2 * BOX.pad, height: BOX.up + BOX.down, rx: 6, fill: C.rose, 'fill-opacity': .06, stroke: C.rose, 'stroke-width': 2 })) : []);
const tally = DIFF.filter(Boolean).map((_, n) => el(gCmp, 'rect', { x: TALLY.x + n * TALLY.step, y: ROW.count - 11 - TALLY.size / 2, width: TALLY.size, height: TALLY.size, rx: 4, fill: C.rose }));
const countOut = label(svg, wordX[0], ROW.count, 'differences = 0', C.orange);
countOut.id = 'pdas-count';

/* the eye-tracking screen: a monitor showing drawn lines of text, with the webcam on its top edge */
const gScreen = group('pdas-screen');
el(gScreen, 'rect', { x: SCX - 30, y: SCREEN.y + SCREEN.h, width: 60, height: SCREEN.neck, fill: C.pale, stroke: C.ink, 'stroke-width': 1.5 });
el(gScreen, 'rect', { x: SCX - 110, y: SCREEN.y + SCREEN.h + SCREEN.neck, width: 220, height: SCREEN.foot, rx: SCREEN.foot / 2, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gScreen, 'rect', { x: SCREEN.x, y: SCREEN.y, width: SCREEN.w, height: SCREEN.h, rx: 14, fill: C.pale, stroke: C.ink, 'stroke-width': 2 });
el(gScreen, 'rect', { x: SCREEN.x + SCREEN.bezel, y: SCREEN.y + SCREEN.bezel, width: SCREEN.w - 2 * SCREEN.bezel, height: SCREEN.h - 2 * SCREEN.bezel, rx: 4, fill: '#fff', stroke: C.ink, 'stroke-width': 1 });
const lineWords = LINES.map(ws => { let u = 0; return ws.map(n => { const w = { x: PAGE.x + u * PAGE.unit, w: n * PAGE.unit }; u += n + 1; return w; }); });
const lineY = l => PAGE.y + l * PAGE.pitch;
lineWords.forEach((ws, l) => ws.forEach(w => pill(gScreen, w.x, lineY(l), w.w, PAGE.bar, C.rule)));
const camTop = SCREEN.y - WEBCAM.clip - WEBCAM.h, camY = camTop + WEBCAM.h / 2;
el(gScreen, 'rect', { x: SCX - 15, y: SCREEN.y - WEBCAM.clip, width: 30, height: WEBCAM.clip, fill: C.ink });
el(gScreen, 'rect', { x: SCX - WEBCAM.w / 2, y: camTop, width: WEBCAM.w, height: WEBCAM.h, rx: 12, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gScreen, 'circle', { cx: SCX, cy: camY, r: 13, fill: C.pale, stroke: C.ink, 'stroke-width': 2 });
el(gScreen, 'circle', { cx: SCX, cy: camY, r: 6, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2 });
el(gScreen, 'circle', { cx: SCX + WEBCAM.w / 2 - 10, cy: camTop + 10, r: 3, fill: C.cobalt });
label(gScreen, SCX - WEBCAM.w / 2 - 16, SCREEN.y - 18, 'webcam', C.grey, 'end');

/* what the webcam sees: the eye, with the iris it tracks */
const gEye = group('pdas-eye');
path(gEye, `M${SCX + WEBCAM.w / 2},${camY} H${EYE.cx - 12} a12,12 0 0 1 12,12 V${EYE.y}`, C.cobalt, 1.5, { 'stroke-dasharray': '5 5' });
raised(gEye, EYE.x, EYE.y, EYE.w, EYE.h, 12, C.ink, 1.5);
for (const [qx, qy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) path(gEye, `M${EYE.cx + qx * 78},${EYE.cy + qy * 44} v${qy * 14} h${-qx * 14}`, C.cobalt, 1.5);
el(gEye, 'path', { d: `M${EYE.cx - EYE.half},${EYE.cy} Q${EYE.cx},${EYE.cy - EYE.lid} ${EYE.cx + EYE.half},${EYE.cy} Q${EYE.cx},${EYE.cy + EYE.lid} ${EYE.cx - EYE.half},${EYE.cy} z`, fill: '#fff', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' });
const iris = el(gEye, 'g', {});
el(iris, 'circle', { cx: EYE.cx, cy: EYE.cy, r: EYE.iris, fill: C.cobalt, 'fill-opacity': .14, stroke: C.cobalt, 'stroke-width': 2 });
el(iris, 'circle', { cx: EYE.cx, cy: EYE.cy, r: EYE.pupil, fill: C.ink });
el(iris, 'circle', { cx: EYE.cx - 3, cy: EYE.cy - 3, r: 2.5, fill: '#fff' });
for (const [qx, qy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) el(iris, 'circle', { cx: EYE.cx + qx * EYE.iris, cy: EYE.cy + qy * EYE.iris, r: 2.5, fill: C.cobalt });

/* the gaze path: a saccade to each fixation, a dot that grows while the gaze rests, and the live gaze point */
const gGaze = group('pdas-gaze');
const fixAt = GAZE.map(([l, k]) => [lineWords[l][k].x + .45 * lineWords[l][k].w, lineY(l)]);
const ray = line(gGaze, EYE.x, EYE.cy, fixAt[0][0], fixAt[0][1], C.cobalt, 1.5, { 'stroke-dasharray': '3 7', 'stroke-linecap': 'round', opacity: .5 });
const saccades = fixAt.slice(1).map(([x, y], i) => {
  const [x0, y0] = fixAt[i], back = y === y0 && x < x0;      // a look back arcs over the line it rereads
  return path(gGaze, back ? `M${x0},${y0} Q${(x0 + x) / 2},${y0 - 34} ${x},${y}` : `M${x0},${y0} L${x},${y}`, C.cobalt, 1.5, drawn);
});
const fixes = fixAt.map(([x, y], i) => el(gGaze, 'circle', { cx: x, cy: y, r: GAZE[i][2], fill: C.cobalt, 'fill-opacity': .18, stroke: C.cobalt, 'stroke-width': 2 }));
const cursor = el(gGaze, 'g', {});
el(cursor, 'circle', { r: 26, fill: C.cobalt, 'fill-opacity': .1 });
el(cursor, 'circle', { r: 16, fill: 'none', stroke: C.cobalt, 'stroke-width': 2.5 });

/* the dashboard: a browser window with the list of records and the open record's three results */
const gDash = group('pdas-dash');
label(gDash, DASH.x, DASH.y - 20, 'web dashboard', C.grey);
raised(gDash, DASH.x, DASH.y, DASH.w, DASH.h, 10);
const bodyY = DASH.y + DASH.bar;
el(gDash, 'path', { d: `M${DASH.x + 1},${bodyY} h${DASH.side - 1} v${DASH.h - DASH.bar - 1} h${-(DASH.side - 10)} a9,9 0 0 1 -9,-9 z`, fill: C.pale });
line(gDash, DASH.x, bodyY, DASH.x + DASH.w, bodyY, C.ink, 1.5);
line(gDash, DASH.x + DASH.side, bodyY, DASH.x + DASH.side, DASH.y + DASH.h, C.rule, 1.5);
for (let i = 0; i < 3; i++) el(gDash, 'circle', { cx: DASH.x + 24 + i * 18, cy: DASH.y + DASH.bar / 2, r: 5, fill: C.pale, stroke: C.grey, 'stroke-width': 1.5 });
pill(gDash, DASH.x + 100, DASH.y + DASH.bar / 2, DASH.w - 130, 22, C.pale);
pill(gDash, DASH.x + 116, DASH.y + DASH.bar / 2, 190, 8, C.rule);
el(gDash, 'rect', { x: DASH.x + 10, y: bodyY + 14, width: DASH.side - 20, height: 52, rx: 8, fill: '#fff', stroke: C.cobalt, 'stroke-width': 1.5 });
for (let i = 0; i < 4; i++) {
  const y = bodyY + 40 + i * 62;
  el(gDash, 'circle', { cx: DASH.x + 34, cy: y, r: 11, fill: i ? '#fff' : C.cobalt, 'fill-opacity': i ? 1 : .18, stroke: i ? C.rule : C.cobalt, 'stroke-width': 1.5 });
  pill(gDash, DASH.x + 56, y, 62 - (i % 2) * 14, 10, i ? C.rule : C.cobalt);
}
const rowTop = k => bodyY + DASH.pad + k * DASH.row;
const fields = [
  ['screening', (g, cy) => QUEST.forEach((q, k) => {
    el(g, 'circle', { cx: VALUE.x + 6, cy: cy + (k - .5) * 32, r: 6, fill: C.cobalt });
    pill(g, VALUE.x + 24, cy + (k - .5) * 32, q.length * 9, 12, C.rule);
  })],
  ['read-aloud', (g, cy) => {
    let x = VALUE.x;
    TEXT.forEach((w, k) => {
      const ww = w.length * 16;
      pill(g, x, cy, ww, 14, DIFF[k] ? C.rose : C.rule);
      if (DIFF[k]) el(g, 'rect', { x: x - 6, y: cy - 14, width: ww + 12, height: 28, rx: 5, fill: 'none', stroke: C.rose, 'stroke-width': 1.5 });
      x += ww + 22;
    });
    label(g, VALUE.end, cy + 11, String(DIFF.filter(Boolean).length), C.orange, 'end');
  }],
  ['eye tracking', (g, cy) => {
    const mid = (lineY(0) + lineY(LINES.length - 1)) / 2;
    const pts = fixAt.map(([x, y]) => [VALUE.x + 6 + (x - PAGE.x) * TRACE.sx, cy + (y - mid) * TRACE.sy]);
    el(g, 'polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: C.cobalt, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
    pts.forEach(([x, y]) => el(g, 'circle', { cx: x, cy: y, r: 3.5, fill: '#fff', stroke: C.cobalt, 'stroke-width': 1.5 }));
  }],
].map(([name, fill], k) => {
  const cy = rowTop(k) + DASH.row / 2;
  if (k) line(gDash, DASH.x + DASH.side + 20, rowTop(k), DASH.x + DASH.w - 20, rowTop(k), C.rule, 1.5);
  const g = el(gDash, 'g', {});
  label(g, DASH.x + DASH.side + 28, cy + 11, name, C.grey);
  fill(g, cy);
  return g;
});

/* the live state: the difference count, and the gaze point that moves the cursor, the tracked iris and the sight line */
const S = { diff: 0 };
const G = { x: fixAt[0][0], y: fixAt[0][1] };
function render() {
  countOut.textContent = `differences = ${Math.round(S.diff)}`;
  cursor.setAttribute('transform', `translate(${G.x},${G.y})`);
  ray.setAttribute('x2', G.x); ray.setAttribute('y2', G.y);
  const px = (G.x - SCX) / (SCREEN.w / 2) * EYE.dx, py = (G.y - SCREEN.y - SCREEN.h / 2) / (SCREEN.h / 2) * EYE.dy;
  iris.setAttribute('transform', `translate(${px},${py})`);
}

/* ---------- the shot ---------- */
const READING = ['#pdas-sheet', '#pdas-rec', '#pdas-head', '#pdas-heard', '#pdas-compare', '#pdas-count'];
const TRACKING = ['#pdas-screen', '#pdas-eye', '#pdas-gaze'];

function setup({ tl }) {
  tl.set([...READING, ...TRACKING, '#pdas-dash'], { opacity: 0 }, 0)
    .set('#pdas-app', { opacity: 1 }, 0)
    .set(cards, { opacity: 0, x: -24 }, 0)
    .set(voice, { opacity: 0 }, 0)
    .set(waves, { opacity: 1 }, 0)
    .set(level, { scaleY: .3, transformOrigin: '50% 50%' }, 0)
    .set(steps, { attr: { fill: '#fff', stroke: C.rule } }, 0)
    .set('#pdas-sheet', { y: 14 }, 0)
    .set([...textWords, ...heardWords], { opacity: 0, y: 12, attr: { fill: C.ink } }, 0)
    .set(bars, { attr: { stroke: C.rule } }, 0)
    .set(mic, { attr: { fill: '#fff' } }, 0)
    .set(head, { x: 0 }, 0)
    .set('#pdas-heard', { y: 0 }, 0)
    .set([...brackets, ...ticks.filter(Boolean), ...saccades], { attr: { 'stroke-dashoffset': 1 } }, 0)
    .set([...signs, ...boxes.flat()], { opacity: 0 }, 0)
    .set(tally, { scale: 0, transformOrigin: '50% 50%' }, 0)
    .set([...fixes, cursor, ray], { opacity: 0 }, 0)
    .set('#pdas-screen', { y: 14 }, 0)
    .set('#pdas-dash', { y: 14 }, 0)
    .set(fields, { opacity: 0, x: -16 }, 0)
    .set(S, { diff: 0, onUpdate: render }, 0)
    .set(G, { x: fixAt[0][0], y: fixAt[0][1], onUpdate: render }, 0);
}

function shots({ tl, beat, cam, enter, leave, draw, hold }) {
  const LEFT = .3;                                   // a leaving step is gone this long after it starts to fade

  beat('An app asks spoken screening questions about common signs of dyslexia.', t => {
    QUEST.forEach((_, k) => {
      const t0 = t + .5 + k * 1.9;
      tl.to(waves, { opacity: .15, duration: .3, ease: 'sine.inOut', yoyo: true, repeat: 3, stagger: .12 }, t0);
      tl.to(level, { scaleY: 1, duration: .16, ease: 'sine.inOut', yoyo: true, repeat: 5, stagger: { each: .05, from: 'center' } }, t0);
      tl.to(voice, { opacity: 1, duration: .25, ease: 'sine.out', stagger: .12 }, t0);
      tl.to(voice, { opacity: .3, duration: .5, ease: 'sine.inOut', stagger: .12 }, t0 + .6);
      tl.to(steps[k], { attr: { fill: C.cobalt, stroke: C.cobalt }, duration: .3 }, t0);
      enter(t0 + .45, cards[k], .8, { x: 0 });
    });
    return .5 + 1.9 + 1.3;
  });

  beat('In a read-aloud test, the child’s reading of a passage is transcribed.', t => {
    leave(t, '#pdas-app');
    cam(t, FRAMES.read, 1.4);
    enter(t + .8, '#pdas-sheet', .6, { y: 0 });
    tl.to(textWords, { opacity: 1, y: 0, duration: .6, ease: 'expo.out', stagger: .1 }, t + 1.0);
    enter(t + 1.9, ['#pdas-rec', '#pdas-head', '#pdas-heard'], .4);
    const sweep = 2.4, t0 = t + 2.3, span = PASS_END - wordX[0];
    tl.to(mic, { attr: { fill: C.cobalt }, duration: .3 }, t0);
    tl.to(head, { x: span, duration: sweep, ease: 'none' }, t0);
    tl.to(bars, { attr: { stroke: C.cobalt }, duration: .15, stagger: sweep / bars.length }, t0);
    heardWords.forEach((w, k) => {
      const tk = t0 + sweep * (wordX[k] + wordW(k) - wordX[0]) / span;
      draw(tk - .15, brackets[k], .3);
      tl.to(w, { opacity: 1, y: 0, duration: .45, ease: 'expo.out' }, tk);
    });
    tl.to(mic, { attr: { fill: '#fff' }, duration: .3 }, t0 + sweep);
    return 2.3 + sweep + .5;
  });

  hold();
  beat('The transcript is compared with the passage, and the differences are counted.', t => {
    leave(t, ['#pdas-rec', '#pdas-head']);
    tl.to('#pdas-heard', { y: ROW.near - ROW.heard, duration: .7, ease: 'expo.inOut' }, t + LEFT);
    tl.set('#pdas-compare', { opacity: 1 }, t + 1.0);
    let n = 0;
    TEXT.forEach((_, k) => {
      const tk = t + 1.1 + k * .75;
      enter(tk, signs[k], .3);
      if (DIFF[k]) {
        enter(tk + .15, boxes[k], .35);
        tl.to([textWords[k], heardWords[k]], { attr: { fill: C.rose }, duration: .3 }, tk + .15);
        tl.to(tally[n], { scale: 1, duration: .4, ease: 'back.out(2)' }, tk + .25);
        tl.to(S, { diff: ++n, duration: .01, onUpdate: render }, tk + .25);
      } else {
        leave(tk + .1, heardWords[k]);
        draw(tk + .1 + LEFT, ticks[k], .35);
      }
    });
    enter(t + 1.1 + .1 + LEFT, '#pdas-count', .4);   // the count joins once the first word has been checked
    return 1.1 + TEXT.length * .75 + .5;
  });

  beat('Webcam eye tracking follows the child’s gaze while reading.', t => {
    leave(t, ['#pdas-sheet', '#pdas-heard', '#pdas-compare', '#pdas-count']);
    cam(t, FRAMES.gaze, 1.4);
    enter(t + .8, '#pdas-screen', .6, { y: 0 });
    enter(t + 1.4, '#pdas-eye', .5);
    tl.set('#pdas-gaze', { opacity: 1 }, t + 1.8);
    enter(t + 1.8, cursor, .3);
    tl.to(ray, { opacity: .5, duration: .3 }, t + 1.8);
    let at = t + 2.1;
    fixes.forEach((f, i) => {
      if (i) {
        const d = GAZE[i][0] === GAZE[i - 1][0] ? PACE.saccade : PACE.sweep;
        draw(at, saccades[i - 1], d);
        tl.to(G, { x: fixAt[i][0], y: fixAt[i][1], duration: d, ease: 'power2.inOut', onUpdate: render }, at);
        at += d;
      }
      const rest = GAZE[i][2] * PACE.rest;
      tl.fromTo(f, { opacity: 0, attr: { r: 2 } }, { opacity: 1, attr: { r: GAZE[i][2] }, duration: rest, ease: 'power1.out', immediateRender: false }, at);
      at += rest;
    });
    return at - t + .5;
  });

  beat('The records are kept on a web dashboard.', t => {
    leave(t, TRACKING);
    cam(t, FRAMES.record, 1.4);
    enter(t + .8, '#pdas-dash', .6, { y: 0 });
    fields.forEach((g, k) => enter(t + 1.4 + k * .45, g, .6, { x: 0 }));
    return 1.4 + 2 * .45 + .6;
  });

  beat('', t => {
    leave(t, '#pdas-dash');
    cam(t + .2, FRAMES.app, 1.6);
    tl.set(cards, { opacity: 0, x: -24 }, t + LEFT + .1);
    tl.set(voice, { opacity: 0 }, t + LEFT + .1);
    tl.set(steps, { attr: { fill: '#fff', stroke: C.rule } }, t + LEFT + .1);
    enter(t + 1.2, '#pdas-app', .5);
    return 2.0;
  });
}

  render();
  return Film.run({ svg, sub, open: FRAMES.app, setup, shots });
}
