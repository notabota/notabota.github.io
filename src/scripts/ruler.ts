/* The ruler between the sidebar and the main column carries a marker at the reader's position in the page. */
const ruler = document.querySelector<HTMLElement>('.ruler');
if (!ruler) throw new Error('The page ruler element is missing');

let pending = false;
function place(): void {
  pending = false;
  const range = document.documentElement.scrollHeight - window.innerHeight;
  const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
  ruler!.style.setProperty('--progress', progress.toFixed(4));
}
function schedule(): void {
  if (!pending) {
    pending = true;
    requestAnimationFrame(place);
  }
}

window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', schedule);
place();
