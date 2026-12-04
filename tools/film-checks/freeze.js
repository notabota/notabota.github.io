/* Run on a dev-server page that shows films. Stops every film and defines window.shoot(name, t), which shows
   film `name` at time t, with the caption and state the timeline's callbacks draw on the way there. */
async () => {
  await document.fonts.ready;
  await new Promise(r => setTimeout(r, 1200));
  document.querySelectorAll('figure[data-film]').forEach(g => {
    if (g.timeline) { g.timeline.pause(); g.timeline.play = () => g.timeline; }
  });
  /* seeks forward only: into the next loop cycle, so calls at 0 reset the text first */
  window.shoot = async (name, t) => {
    const f = document.querySelector(`figure[data-film=${name}]`);
    const tl = f.timeline, d = tl.duration();
    f.scrollIntoView({ block: 'center' });
    tl.totalTime((Math.floor(tl.totalTime() / d + 1e-9) + 1) * d + t, false);
    await new Promise(r => setTimeout(r, 150));
    return f.querySelector('figcaption').textContent;
  };
  return [...document.querySelectorAll('figure[data-film]')].map(f => f.dataset.film + ':' + !!f.timeline).join(' ');
}
