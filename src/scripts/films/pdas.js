import * as Film from './runtime.js';

export default function mount(svg, sub) {
const { C, FS, el, frame } = Film;

/* ---------- layout: every position comes from these constants ---------- */
/* The app's screening questions sit above the passage. The passage block stacks the gaze track, the text, the
   recording and the transcript; the dashboard record sits east of it. The camera visits the app, the reading,
   the gaze and the record in turn. */
const CH = FS * 0.6;                                 // advance of one IBM Plex Mono character at FS
const APP = { x: 160, y: 160, w: 560, h: 280, pad: 24, head: 56, rule: 84, q0: 142, step: 54, out: 252, text: 64 };
const WFS = 44, WCH = WFS * 0.6;                    // passage words are drawn larger than labels
const LABEL_COL = 5 * CH + 30;                      // the row labels ('heard' is the longest) and their gap
const PASS = { x: APP.x, text: APP.y + APP.h + 260 };
PASS.words = PASS.x + LABEL_COL;
PASS.gaze = PASS.text - 100;                         // fixation track
PASS.wave = PASS.text + 75;                          // centre of the recording strip
PASS.heard = PASS.text + 150;
PASS.count = PASS.heard + 76;
const TEXT = ['the', 'dog', 'was', 'on', 'the', 'bed'];
const HEARD = ['the', 'bog', 'saw', 'on', 'the', 'bed'];    // an illustrative reading with two reversals
const WGAP = 1.2 * WCH;
const wordX = []; { let x = PASS.words; for (const w of TEXT) { wordX.push(x); x += w.length * WCH + WGAP; } }
const wordC = k => wordX[k] + TEXT[k].length * WCH / 2;
const PASS_END = wordX[TEXT.length - 1] + TEXT[TEXT.length - 1].length * WCH;
const WAVE = { step: 6, amp: 22 };
const BOXPAD = 6;
/* fixations: word, lane (1 is the regression lane above), offset within the word, radius */
const GAZE = [[0, 0, -.2, 9], [1, 0, .15, 12], [2, 0, 0, 10], [1, 1, -.25, 13], [3, 0, .1, 9], [4, 0, -.1, 11], [5, 0, .05, 10]];
const LANE = 40;
const GUIDE_END = PASS.text - .8 * WFS;              // guides stop above the tallest letters
const CAM = { x: PASS.x + 8, w: 76, h: 48 };
const DASH = { x: PASS_END + 220, y: PASS.gaze - 120, w: 520, pad: 24, head: 44, step: 40, rule: 20 };
const FIELDS = { screening: DASH.y + DASH.head + 14 };   // clears the inner outline as the dividers clear the other names
FIELDS.read = FIELDS.screening + 2 * DASH.step + DASH.rule + DASH.head + 20;
FIELDS.eye = FIELDS.read + DASH.step + DASH.rule + DASH.head + 20;
DASH.h = FIELDS.eye + DASH.step + 36 - DASH.y;
const TRACE_S = .4;                                // scale of the gaze trace kept in the record

const FRAMES = {
  app: frame(APP.x, APP.y - 20 - FS, APP.x + APP.w, APP.y + APP.h),
  read: frame(PASS.x, PASS.text - WFS - BOXPAD, PASS_END + BOXPAD, PASS.count + 12),
  gaze: frame(PASS.x, PASS.gaze - 76 - FS, PASS_END + BOXPAD, PASS.text + 14),
  record: frame(DASH.x, DASH.y - 20 - FS, DASH.x + DASH.w, DASH.y + DASH.h),
};

/* ---------- scene ---------- */
const { group } = Film.stage(svg);
const line = (p, x1, y1, x2, y2, stroke, w = 2, extra = {}) => el(p, 'line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': w }, extra));
const label = (p, x, y, text, fill, anchor = 'start', size = FS) => el(p, 'text', { x, y, 'font-size': size, fill, 'text-anchor': anchor }, text);
const doubleBox = (p, x, y, w, h, stroke, rx) => {
  el(p, 'rect', { x, y, width: w, height: h, rx, fill: '#fff', stroke, 'stroke-width': 2 });
  el(p, 'rect', { x: x + 7, y: y + 7, width: w - 14, height: h - 14, rx: Math.max(0, rx - 5), fill: 'none', stroke, 'stroke-width': 1 });
};

/* the app: a speaker that asks, the two questions and a live question count */
const gApp = group('pdas-app');
label(gApp, APP.x, APP.y - 20, 'screening app', C.grey);
doubleBox(gApp, APP.x, APP.y, APP.w, APP.h, C.ink, 16);
const sx = APP.x + APP.pad + 4, sy = APP.y + APP.head - 11;
el(gApp, 'path', { d: `M${sx},${sy - 8} h10 l12,-10 v36 l-12,-10 h-10 z`, fill: '#fff', stroke: C.cobalt, 'stroke-width': 2, 'stroke-linejoin': 'round' });
const waves = [10, 19].map(r => el(gApp, 'path', { d: `M${sx + 26 + r * Math.cos(-.8)},${sy + r * Math.sin(-.8)} A${r},${r} 0 0 1 ${sx + 26 + r * Math.cos(.8)},${sy + r * Math.sin(.8)}`, fill: 'none', stroke: C.cobalt, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
label(gApp, APP.x + APP.text + 20, APP.y + APP.head, 'screening questions', C.ink);
line(gApp, APP.x + APP.pad, APP.y + APP.rule, APP.x + APP.w - APP.pad, APP.y + APP.rule, C.rule, 1.5);
const QUEST = ['reversed letters', 'difficulty with spelling'];
const qRows = QUEST.map((q, k) => {
  const g = el(gApp, 'g', {}), y = APP.y + APP.q0 + k * APP.step;
  el(g, 'circle', { cx: APP.x + APP.pad + 14, cy: y - 10, r: 6, fill: C.cobalt });
  label(g, APP.x + APP.text, y, q, C.ink);
  return g;
});
const qOut = label(gApp, APP.x + APP.text, APP.y + APP.out, 'question 0 of 2', C.cobalt);

/* the passage and its row labels */
const gText = group('pdas-text');
label(gText, PASS.x, PASS.text, 'text', C.grey);
const textWords = TEXT.map((w, k) => label(gText, wordC(k), PASS.text, w, C.ink, 'middle', WFS));

/* the recording: a strip of amplitude bars under the passage, loud within each word and quiet between */
const gWave = group('pdas-wave');
const bars = [];
for (let x = PASS.words, i = 0; x <= PASS_END; x += WAVE.step, i++) {
  const k = wordX.findIndex((w0, j) => x >= w0 && x <= w0 + TEXT[j].length * WCH);
  const a = k < 0 ? .08 : .25 + .75 * Math.abs(Math.sin(i * 1.7) * .6 + Math.sin(i * .53) * .4);
  bars.push(line(gWave, x, PASS.wave - a * WAVE.amp, x, PASS.wave + a * WAVE.amp, C.rule, 2, { 'stroke-linecap': 'round' }));
}
const head = line(svg, PASS.words, PASS.wave - WAVE.amp - 8, PASS.words, PASS.wave + WAVE.amp + 8, C.cobalt, 2.5, { id: 'pdas-head' });

/* the transcript */
const gHeard = group('pdas-heard');
label(gHeard, PASS.x, PASS.heard, 'heard', C.grey);
const heardWords = HEARD.map((w, k) => label(gHeard, wordC(k), PASS.heard, w, C.ink, 'middle', WFS));

/* the comparison: a dotted link per word, teal where the words match, rose and boxed where they differ */
const DIFF = TEXT.map((w, k) => w !== HEARD[k]);
const gCmp = group('pdas-compare');
const links = TEXT.map((_, k) => line(gCmp, wordC(k), PASS.text + 18, wordC(k), PASS.heard - WFS + 4, DIFF[k] ? C.rose : C.teal, 2.5, { 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' }));
const boxes = TEXT.map((w, k) => DIFF[k] ? [PASS.text, PASS.heard].map(y => el(gCmp, 'rect', { x: wordX[k] - BOXPAD, y: y - .8 * WFS - BOXPAD, width: w.length * WCH + 2 * BOXPAD, height: WFS + 2 * BOXPAD, rx: 4, fill: 'none', stroke: C.rose, 'stroke-width': 2 })) : []);
const countOut = label(svg, PASS.words, PASS.count, 'differences = 0', C.orange);
countOut.id = 'pdas-count';

/* eye tracking: a webcam, the fixations as circles sized by how long the gaze rests, and the saccades between them */
const gCam = group('pdas-cam');
const camY = PASS.gaze - CAM.h / 2;
label(gCam, PASS.x, camY - 16, 'webcam', C.grey);
el(gCam, 'rect', { x: CAM.x, y: camY, width: CAM.w, height: CAM.h, rx: 8, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gCam, 'circle', { cx: CAM.x + CAM.w / 2, cy: PASS.gaze, r: 14, fill: '#fff', stroke: C.ink, 'stroke-width': 2 });
el(gCam, 'circle', { cx: CAM.x + CAM.w / 2, cy: PASS.gaze, r: 6, fill: 'none', stroke: C.cobalt, 'stroke-width': 2 });
el(gCam, 'circle', { cx: CAM.x + CAM.w - 10, cy: camY + 10, r: 3, fill: C.cobalt });
const gGaze = group('pdas-gaze');
const fixAt = GAZE.map(([k, lane, off]) => [wordC(k) + off * TEXT[k].length * WCH, PASS.gaze - lane * LANE]);
const guides = fixAt.map(([x, y], i) => line(gGaze, x, y + GAZE[i][3] + 4, x, GUIDE_END, C.rule, 2, { 'stroke-dasharray': '2 6', 'stroke-linecap': 'round' }));
const saccades = fixAt.slice(1).map((p, i) => line(gGaze, fixAt[i][0], fixAt[i][1], p[0], p[1], C.cobalt, 1.5));
const fixes = fixAt.map(([x, y], i) => el(gGaze, 'circle', { cx: x, cy: y, r: GAZE[i][3], fill: '#fff', stroke: C.cobalt, 'stroke-width': 2.5 }));
const fixOut = label(svg, PASS_END, PASS.gaze - 76, 'fixations = 0', C.cobalt, 'end');
fixOut.id = 'pdas-fixout';

/* the dashboard: one record with the three results */
const gDash = group('pdas-dash');
label(gDash, DASH.x, DASH.y - 20, 'web dashboard', C.grey);
doubleBox(gDash, DASH.x, DASH.y, DASH.w, DASH.h, C.ink, 8);
const VX = DASH.x + DASH.pad;
for (const y of [FIELDS.read, FIELDS.eye]) line(gDash, DASH.x + 7, y - DASH.head - 10, DASH.x + DASH.w - 7, y - DASH.head - 10, C.rule, 1.5);
const fields = [
  ['screening', FIELDS.screening, g => QUEST.forEach((q, k) => label(g, VX, FIELDS.screening + (k + 1) * DASH.step, q, C.ink))],
  ['read-aloud', FIELDS.read, g => label(g, VX, FIELDS.read + DASH.step, `differences = ${DIFF.filter(Boolean).length}`, C.orange)],
  ['eye tracking', FIELDS.eye, g => {
    const pts = fixAt.map(([x, y]) => [VX + 8 + (x - PASS.words) * TRACE_S, FIELDS.eye + DASH.step - 10 + (y - PASS.gaze) * TRACE_S]);
    el(g, 'polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: C.cobalt, 'stroke-width': 1.5 });
    pts.forEach(([x, y]) => el(g, 'circle', { cx: x, cy: y, r: 4, fill: '#fff', stroke: C.cobalt, 'stroke-width': 1.5 }));
  }],
].map(([name, y, fill]) => {
  label(gDash, VX, y, name, C.grey);
  const g = el(gDash, 'g', {});
  fill(g);
  return g;
});

/* the live counts */
const S = { q: 0, diff: 0, fix: 0 };
function render() {
  qOut.textContent = `question ${Math.round(S.q)} of 2`;
  countOut.textContent = `differences = ${Math.round(S.diff)}`;
  fixOut.textContent = `fixations = ${Math.round(S.fix)}`;
}

/* ---------- the shot ---------- */
const SHOT_ONLY = ['#pdas-text', '#pdas-wave', '#pdas-head', '#pdas-heard', '#pdas-compare', '#pdas-count', '#pdas-cam', '#pdas-gaze', '#pdas-fixout', '#pdas-dash'];

function setup({ tl }) {
  tl.set(SHOT_ONLY, { opacity: 0 }, 0)
    .set('#pdas-app', { opacity: 1 }, 0)
    .set(qRows, { opacity: 0, x: -24 }, 0)
    .set(waves, { opacity: 1 }, 0)
    .set([...textWords, ...heardWords], { opacity: 0, y: 12, attr: { fill: C.ink } }, 0)
    .set(bars, { attr: { stroke: C.rule } }, 0)
    .set(head, { attr: { transform: 'translate(0,0)' } }, 0)
    .set([...links, ...boxes.flat()], { opacity: 0 }, 0)
    .set([...fixes, ...saccades, ...guides], { opacity: 0 }, 0)
    .set(fields, { opacity: 0, x: -16 }, 0)
    .set(S, { q: 0, diff: 0, fix: 0, onUpdate: render }, 0);
}

function shots({ tl, beat, cam, enter, leave, hold }) {
  const speak = t => tl.to(waves, { opacity: .15, duration: .3, ease: 'sine.inOut', yoyo: true, repeat: 3, stagger: .12 }, t);

  beat('An app asks spoken screening questions about common signs of dyslexia.', t => {
    QUEST.forEach((_, k) => {
      const t0 = t + .6 + k * 2.0;
      speak(t0);
      tl.to(S, { q: k + 1, duration: .01, onUpdate: render }, t0);
      enter(t0 + .3, qRows[k], .9, { x: 0 });
    });
    return .6 + 2.0 + 1.2;
  });

  beat('In a read-aloud test the child reads a passage, and the reading is transcribed.', t => {
    leave(t, '#pdas-app');
    cam(t, FRAMES.read, 1.4);
    tl.set('#pdas-text', { opacity: 1 }, t + 1.2);
    tl.to(textWords, { opacity: 1, y: 0, duration: .7, ease: 'expo.out', stagger: .12 }, t + 1.2);
    enter(t + 2.2, ['#pdas-wave', '#pdas-head', '#pdas-heard'], .4);
    const sweep = 3.0, t0 = t + 2.6;
    tl.to(head, { attr: { transform: `translate(${PASS_END - PASS.words},0)` }, duration: sweep, ease: 'none' }, t0);
    tl.to(bars, { attr: { stroke: C.cobalt }, duration: .15, stagger: sweep / bars.length }, t0);
    tl.set(heardWords, { opacity: 0 }, t0);
    heardWords.forEach((w, k) => tl.to(w, { opacity: 1, y: 0, duration: .5, ease: 'expo.out' }, t0 + sweep * (wordX[k] + TEXT[k].length * WCH - PASS.words) / (PASS_END - PASS.words)));
    return 2.6 + sweep + .6;
  });

  hold();
  beat('The transcript is compared with the original text, and the differences are counted.', t => {
    leave(t, ['#pdas-wave', '#pdas-head']);
    tl.set('#pdas-compare', { opacity: 1 }, t + .4);
    enter(t + .4, '#pdas-count', .4);
    let n = 0;
    TEXT.forEach((_, k) => {
      const t0 = t + .8 + k * .5;
      enter(t0, links[k], .3);
      if (DIFF[k]) {
        enter(t0 + .15, boxes[k], .3);
        tl.to([textWords[k], heardWords[k]], { attr: { fill: C.rose }, duration: .3 }, t0 + .15);
        tl.to(S, { diff: ++n, duration: .01, onUpdate: render }, t0 + .15);
      }
    });
    return .8 + 6 * .5 + .4;
  });

  beat('Webcam eye tracking follows the child’s gaze while reading.', t => {
    leave(t, ['#pdas-heard', '#pdas-compare', '#pdas-count']);
    tl.to(DIFF.flatMap((d, k) => d ? [textWords[k]] : []), { attr: { fill: C.ink }, duration: .3 }, t);
    cam(t, FRAMES.gaze, 1.4);
    enter(t + 1.2, '#pdas-cam', .5);
    tl.set('#pdas-gaze', { opacity: 1 }, t + 1.6);
    enter(t + 1.6, '#pdas-fixout', .4);
    fixes.forEach((f, i) => {
      const t0 = t + 2.0 + i * .55;
      if (i) tl.to(saccades[i - 1], { opacity: 1, duration: .2 }, t0 - .1);
      tl.fromTo(f, { opacity: 0, attr: { r: 2 } }, { opacity: 1, attr: { r: GAZE[i][3] }, duration: .5, ease: 'expo.out', immediateRender: false }, t0);
      tl.to(guides[i], { opacity: 1, duration: .3 }, t0 + .1);
      tl.to(S, { fix: i + 1, duration: .01, onUpdate: render }, t0);
    });
    return 2.0 + 6 * .55 + .6;
  });

  beat('The records are kept on a web dashboard.', t => {
    cam(t, FRAMES.record, 1.4);
    enter(t + 1.1, '#pdas-dash', .5);
    fields.forEach((g, k) => enter(t + 1.6 + k * .5, g, .6, { x: 0 }));
    return 1.6 + 2 * .5 + .6;
  });

  beat('', t => {
    leave(t, ['#pdas-text', '#pdas-cam', '#pdas-gaze', '#pdas-fixout', '#pdas-dash']);
    cam(t + .2, FRAMES.app, 1.6);
    tl.set(qRows, { opacity: 0, x: -24 }, t + .4);
    tl.to(S, { q: 0, duration: .01, onUpdate: render }, t + .4);
    enter(t + 1.2, '#pdas-app', .5);
    return 2.0;
  });
}

  render();
  return Film.run({ svg, sub, open: FRAMES.app, setup, shots });
}
