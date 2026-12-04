/* Mounts every project film on the page; each plays only while it is on screen and not paused by the reader,
   and has a pause button and a step ruler under its caption that shows progress and jumps to a step. */
import { defineMarkers } from './films/runtime.js';

const modules = import.meta.glob('./films/*.js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Text set by timeline callbacks is not undone by seeking backwards, so a jump replays from the start. */
function jump(tl, time) {
  tl.pause();
  tl.seek(0, true);
  tl.seek(time, false);
}

function stepRuler(figure, tl, beats, film, onRender) {
  const bar = figure.querySelector('.steps');
  if (!bar) throw new Error(`Film "${figure.dataset.film}" has no step ruler element`);
  const steps = beats.filter((b) => b.text);
  const duration = tl.duration();
  const fill = document.createElement('span');
  fill.className = 'steps-fill';
  bar.append(fill);
  const buttons = steps.map((beat, k) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'step';
    button.style.left = `${(beat.start / duration) * 100}%`;
    button.setAttribute('aria-label', `Step ${k + 1} of ${steps.length}: ${beat.text}`);
    button.title = beat.text;
    button.addEventListener('click', () => {
      // a film that is not moving shows a step at the moment its motion has settled
      jump(tl, film.still() ? beat.settled - 0.05 : beat.start + 0.01);
      film.resume();
      show();
    });
    bar.append(button);
    return button;
  });
  bar.addEventListener('click', (event) => {
    if (event.target.closest('.step')) return;
    const box = bar.getBoundingClientRect();
    const at = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1) * duration;
    const beat = beats.filter((b) => b.start <= at).pop();
    jump(tl, film.still() ? beat.settled - 0.05 : at);
    film.resume();
    show();
  });
  function show() {
    const t = tl.time();
    fill.style.transform = `scaleX(${t / duration})`;
    let current = -1;
    steps.forEach((beat, k) => { if (beat.start <= t + 0.02) current = k; });
    buttons.forEach((button, k) => button.classList.toggle('on', k === current));
  }
  onRender(show);
  return show;
}

async function mount(figure) {
  const name = figure.dataset.film;
  const load = modules[`./films/${name}.js`];
  if (!load) throw new Error(`No film module for "${name}"`);
  const { default: build } = await load();
  const { tl, still, beats, onRender } = build(figure.querySelector('svg'), figure.querySelector('figcaption'));
  if (import.meta.env.DEV) Object.assign(figure, { timeline: tl, beats, still });   // read by the film checks in the browser
  const toggle = figure.querySelector('.film-toggle');
  if (!toggle) throw new Error(`Film "${name}" has no pause button`);
  const film = {
    inView: false,
    paused: reduce,   // the reader's choice; reduced motion starts paused
    still: () => film.paused,
    resume: () => { if (!film.paused && film.inView) tl.play(); },
  };
  const show = stepRuler(figure, tl, beats, film, onRender);
  const label = () => { toggle.textContent = film.paused ? 'play' : 'pause'; toggle.setAttribute('aria-pressed', String(film.paused)); };
  toggle.addEventListener('click', () => {
    film.paused = !film.paused;
    label();
    if (film.paused) tl.pause(); else film.resume();
  });
  label();
  // callbacks must run on the way to the still frame: they draw state such as dial readouts and captions
  if (reduce) tl.seek(still, false); else tl.render(0, true, true);   // a paused timeline applies its opening state only once rendered
  show();
  new IntersectionObserver(([entry]) => {
    film.inView = entry.isIntersecting;
    if (film.inView) film.resume(); else tl.pause();
  }, { threshold: .25 }).observe(figure);
}

const figures = document.querySelectorAll('figure[data-film]');
if (figures.length) {
  defineMarkers();
  document.fonts.ready.then(() => {
    for (const figure of figures) {
      mount(figure).catch((error) => { throw new Error(`Film "${figure.dataset.film}" failed to mount: ${error.message}`, { cause: error }); });
    }
  });
}
