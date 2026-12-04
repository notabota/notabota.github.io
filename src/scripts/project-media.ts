/* Project page media: each exhibit is drawn in once it scrolls into view, videos play only while on screen,
   and an image opens enlarged in a dialog. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const exhibits = document.querySelectorAll<HTMLElement>('[data-reveal]');
if (reduce) {
  exhibits.forEach((exhibit) => exhibit.classList.add('drawn'));
} else {
  document.documentElement.classList.add('reveal-ready');
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('drawn');
        reveal.unobserve(entry.target);
      }
    },
    { threshold: 0.2 },
  );
  exhibits.forEach((exhibit) => reveal.observe(exhibit));
}

const videos = document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]');
if (!reduce) {
  const playback = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (!entry.isIntersecting) { video.pause(); continue; }
        // a browser may refuse autoplay (data saver, power saving); the video then waits for its own play control
        video.play().catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'NotAllowedError') return;
          throw new Error(`Video ${video.currentSrc} did not play`, { cause: error });
        });
      }
    },
    { threshold: 0.5 },
  );
  videos.forEach((video) => playback.observe(video));
}

/* A deck is a horizontal scroll-snap track, so swiping and the scrollbar work natively; the buttons, arrow keys,
   thumbnails and counter read and set the same scroll position. */
for (const deck of document.querySelectorAll<HTMLElement>('[data-deck]')) {
  const track = deck.querySelector<HTMLElement>('.deck-track');
  const count = deck.querySelector<HTMLElement>('.deck-count');
  const prev = deck.querySelector<HTMLButtonElement>('.deck-prev');
  const next = deck.querySelector<HTMLButtonElement>('.deck-next');
  const rail = deck.querySelector<HTMLElement>('.deck-thumbs');
  const toggle = deck.querySelector<HTMLButtonElement>('.deck-toggle');
  if (!track || !count || !prev || !next || !rail || !toggle) throw new Error('A slide deck is missing its track, counter, buttons or thumbnails');
  const thumbs = [...rail.querySelectorAll<HTMLButtonElement>('.deck-thumb')];
  const total = track.children.length;
  if (thumbs.length !== total) throw new Error(`A slide deck has ${total} slides but ${thumbs.length} thumbnails`);
  const motion: ScrollBehavior = reduce ? 'instant' : 'smooth';
  const current = () => Math.round(track.scrollLeft / track.clientWidth);
  const go = (index: number) =>
    track.scrollTo({ left: Math.min(Math.max(index, 0), total - 1) * track.clientWidth, behavior: motion });
  let shown = -1;
  const show = () => {
    const at = current();
    if (at === shown) return;
    shown = at;
    count.textContent = `${at + 1} / ${total}`;
    prev.disabled = at === 0;
    next.disabled = at === total - 1;
    thumbs.forEach((thumb, k) => thumb.toggleAttribute('aria-current', k === at));
    // the rail scrolls itself, not the page, to keep the current thumbnail in view
    const thumb = thumbs[at];
    if (rail.scrollHeight > rail.clientHeight) {
      rail.scrollTo({ top: thumb.offsetTop - (rail.clientHeight - thumb.offsetHeight) / 2, behavior: motion });
    } else {
      rail.scrollTo({ left: thumb.offsetLeft - (rail.clientWidth - thumb.offsetWidth) / 2, behavior: motion });
    }
  };
  prev.addEventListener('click', () => go(current() - 1));
  next.addEventListener('click', () => go(current() + 1));
  thumbs.forEach((thumb, k) => thumb.addEventListener('click', () => go(k)));
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    rail.hidden = !open;
  });
  // a change of slide width (the rail opening or closing, a window resize) keeps the same slide in view
  let held = 0;
  track.addEventListener('scrollend', () => { held = current(); });
  new ResizeObserver(() => track.scrollTo({ left: held * track.clientWidth, behavior: 'instant' })).observe(track);
  track.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); go(current() + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(current() - 1); }
  });
  track.addEventListener('scroll', show, { passive: true });
  show();
}

const dialog = document.querySelector<HTMLDialogElement>('dialog.zoom');
if (dialog) {
  const image = dialog.querySelector('img');
  if (!image) throw new Error('The zoom dialog has no image element');
  for (const button of document.querySelectorAll<HTMLButtonElement>('.zoom-open')) {
    button.addEventListener('click', () => {
      const { full, alt } = button.dataset;
      if (!full || !alt) throw new Error('An enlargeable figure is missing data-full or data-alt');
      image.src = full;
      image.alt = alt;
      dialog.showModal();
    });
  }
  // a click on the backdrop or the close button closes; a click on the image itself does not
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || (event.target as HTMLElement).classList.contains('zoom-close')) dialog.close();
  });
}
