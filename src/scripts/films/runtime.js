/* Shared runtime for the project films: an SVG world, a camera that frames content boxes,
   a caption line and a looping GSAP timeline. Each film supplies its layout and its shots. */
import { gsap } from 'gsap';

const NS = 'http://www.w3.org/2000/svg';
export const C = { ink: '#24303F', grey: '#8A97A6', rule: '#B9C3CE', pale: '#EEF1F4', bar: '#9AA4B0',
  cobalt: '#2B54C9', teal: '#0F8B8D', orange: '#E2711D', rose: '#C8336B', violet: '#7A4FB8' };
export const FS = 32;          // smallest label size in world units
const ASPECT = 1.6;            // every camera frame is 16:10, the shape of the SVG viewport

/* A label must render at LABEL_FLOOR_PX or more in the narrowest film the site shows: the side-by-side
   layout at its 760 px column minimum gives the film 11/20 of (760 - 32 gap) = 400 px. That bounds
   how wide a camera frame may be. */
const LABEL_FLOOR_PX = 13, NARROWEST_FILM_PX = 400;
export const MAX_FRAME_W = FS * NARROWEST_FILM_PX / LABEL_FLOOR_PX;

export const el = (p, tag, a, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in a) e.setAttribute(k, a[k]);
  if (text != null) e.textContent = text;
  p.appendChild(e);
  return e;
};

/* The smallest 16:10 box that holds a content rectangle with padding. `fs` is the smallest label size visible
   in the shot; a shot that shows only larger labels may be wider. */
export function frame(x0, y0, x1, y1, pad = 48, fs = FS) {
  let w = x1 - x0 + 2 * pad, h = y1 - y0 + 2 * pad;
  if (w / h < ASPECT) w = h * ASPECT; else h = w / ASPECT;
  const max = fs * NARROWEST_FILM_PX / LABEL_FLOOR_PX;
  if (w > max) throw new Error(`Camera frame ${Math.round(w)} wide exceeds ${Math.round(max)} for content box (${x0}, ${y0}) to (${x1}, ${y1})`);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
}

/* Arrow markers are shared by every film, so they are defined once per document. */
export function defineMarkers() {
  if (document.getElementById('film-markers')) return;
  const holder = el(document.body, 'svg', { id: 'film-markers', width: 0, height: 0, 'aria-hidden': 'true' });
  holder.style.position = 'absolute';
  const defs = el(holder, 'defs', {});
  for (const [id, fill] of Object.entries({ ah: C.ink, ahB: C.cobalt, ahV: C.violet, ahR: C.rose, ahT: C.teal, ahO: C.orange })) {
    const m = el(defs, 'marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
    el(m, 'path', { d: 'M0,0 L10,5 L0,10 z', fill });
  }
}

export function stage(svg) {
  return { group: id => el(svg, 'g', { id }) };
}

/* A caption stays up for the time it takes to read it while also glancing at the figure:
   about 190 words a minute after a 1.2 s settle. */
export const readTime = text => 0.9 + 0.26 * text.trim().split(/\s+/).length;
const BEAT_GAP = 0.4;          // pause between one beat ending and the next caption

/* Builds the looping timeline, paused; `shots(api)` adds the tweens. The frame shown without motion is
   `still`, or the beat marked with api.hold(). */
export function run({ svg, sub, open, setup, shots, still }) {
  const tl = gsap.timeline({ repeat: -1, paused: true });
  let cursor = 0, held = still, holdNext = false;
  const beats = [];               // when each beat starts and when its motion has settled
  const redraws = [];
  const api = {
    /* Drawing derived from tweened values runs on every render of the timeline, so a loop or a jump to any time
       draws from the values at that time. */
    redraw: fn => { redraws.push(fn); },
    /* One beat: its caption appears now; `motion(t)` adds the beat's tweens from t and returns how long
       they run. The next beat starts once both the motion and the reading time have passed. */
    beat: (text, motion) => {
      const t = cursor;
      if (text) api.say(t, text);
      const d = motion(t);
      if (typeof d !== 'number') throw new Error(`beat "${text}" did not return its motion's duration`);
      cursor = t + Math.max(d, text ? readTime(text) : 0) + BEAT_GAP;
      beats.push({ text, start: t, settled: cursor - BEAT_GAP });
      if (holdNext) { held = cursor - BEAT_GAP - 0.05; holdNext = false; }   // its motion done, its caption still up
      return t;
    },
    /* the next beat, once settled, is the frame shown without motion */
    hold: () => { holdNext = true; },
    tl,
    say: (at, text) => tl.call(() => { sub.textContent = text; }, null, at),
    cam: (at, box, dur = 1.0) => tl.to(svg, { attr: { viewBox: box }, duration: dur, ease: 'expo.inOut' }, at),
    enter: (at, targets, dur = .55, vars = {}) => tl.to(targets, Object.assign({ opacity: 1, duration: dur, ease: 'expo.out' }, vars), at),
    leave: (at, targets) => tl.to(targets, { opacity: 0, duration: .3, ease: 'power2.in' }, at),
    draw: (at, path, dur = .9) => tl.fromTo(path, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: dur, ease: 'power2.inOut', immediateRender: false }, at),
  };
  tl.set(svg, { attr: { viewBox: open } }, 0);
  setup(api);
  shots(api);
  tl.eventCallback('onUpdate', () => { for (const fn of redraws) fn(); });
  if (held === undefined) throw new Error('film has no still frame: pass `still` or call api.hold()');
  // a timeline holds one update callback, owned here; the page adds its own drawing through onRender
  return { tl, still: held, beats, onRender: api.redraw };
}
