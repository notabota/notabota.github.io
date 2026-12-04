// Every scrolling region marked data-scroll="x", "y" or "auto" (whichever direction overflows) gets a drawn track in
// place of the browser's scrollbar: a hairline with a marker, like the page ruler. The region scrolls natively; the track mirrors its position, and dragging or
// clicking the track scrolls it. The region also carries at-start and at-end classes for edge fades.
const GAP = 4;       // space between the region's edge and the track
const MIN_THUMB = 24;

for (const region of document.querySelectorAll<HTMLElement>('[data-scroll]')) {
  const axis = region.dataset.scroll;
  if (axis !== 'x' && axis !== 'y' && axis !== 'auto') throw new Error(`data-scroll must be "x", "y" or "auto", got "${axis}"`);
  const host = region.parentElement;
  if (!host) throw new Error('A scrolling region has no parent to hold its track');
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

  const track = document.createElement('div');
  track.className = 'scroll-track';
  track.setAttribute('aria-hidden', 'true');
  const thumb = document.createElement('span');
  thumb.className = 'scroll-thumb';
  track.append(thumb);
  region.after(track);

  let y = axis === 'y';
  const metrics = () => y
    ? { pos: region.scrollTop, total: region.scrollHeight, view: region.clientHeight }
    : { pos: region.scrollLeft, total: region.scrollWidth, view: region.clientWidth };

  const update = () => {
    if (axis === 'auto') y = region.scrollHeight > region.clientHeight + 1;
    track.classList.toggle('scroll-track-y', y);
    track.classList.toggle('scroll-track-x', !y);
    track.removeAttribute('style');
    const { pos, total, view } = metrics();
    const scrollable = total > view + 1;
    track.hidden = !scrollable;
    region.classList.toggle('at-start', pos <= 1);
    region.classList.toggle('at-end', !scrollable || pos + view >= total - 1);
    if (!scrollable) return;
    // the track runs along the region's far edge, outside its content
    if (y) Object.assign(track.style, { top: `${region.offsetTop}px`, height: `${region.offsetHeight}px`, left: `${region.offsetLeft + region.offsetWidth + GAP}px` });
    else Object.assign(track.style, { left: `${region.offsetLeft}px`, width: `${region.offsetWidth}px`, top: `${region.offsetTop + region.offsetHeight + GAP}px` });
    const length = y ? track.clientHeight : track.clientWidth;
    const size = Math.max(MIN_THUMB, (length * view) / total);
    const offset = ((length - size) * pos) / (total - view);
    thumb.style[y ? 'height' : 'width'] = `${size}px`;
    thumb.style.transform = y ? `translateY(${offset}px)` : `translateX(${offset}px)`;
  };
  region.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(region);
  new ResizeObserver(update).observe(host);

  // a pointer position on the track maps to the scroll position that puts the marker's centre there
  const scrollTo = (event: PointerEvent) => {
    const r = track.getBoundingClientRect();
    const size = y ? thumb.offsetHeight : thumb.offsetWidth;
    const length = y ? r.height : r.width;
    const at = (y ? event.clientY - r.top : event.clientX - r.left) - size / 2;
    const f = Math.min(1, Math.max(0, at / (length - size)));
    const { total, view } = metrics();
    region[y ? 'scrollTop' : 'scrollLeft'] = f * (total - view);
  };
  track.addEventListener('pointerdown', (event) => {
    track.setPointerCapture(event.pointerId);
    track.classList.add('dragging');
    scrollTo(event);
  });
  track.addEventListener('pointermove', (event) => {
    if (track.hasPointerCapture(event.pointerId)) scrollTo(event);
  });
  track.addEventListener('pointerup', () => track.classList.remove('dragging'));
  update();
}
