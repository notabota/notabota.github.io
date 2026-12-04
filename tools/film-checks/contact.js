/* Defines window.sheet(name): a full-screen overlay holding a static copy of the film's frame at each beat's
   settled moment, with the beat's caption, so every beat can be read in one screenshot. window.sheet() removes it. */
async () => {
  window.sheet = (name) => {
    document.getElementById('contact-sheet')?.remove();
    if (!name) return 'removed';
    const fig = document.querySelector(`figure[data-film="${name}"]`);
    const tl = fig.timeline, svg = fig.querySelector('svg');
    const box = document.createElement('div');
    box.id = 'contact-sheet';
    Object.assign(box.style, { position: 'fixed', inset: '0', zIndex: 9999, background: '#fff', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', padding: '6px', overflow: 'hidden', alignContent: 'start' });
    for (const [k, beat] of fig.beats.entries()) {
      if (!beat.text && k === fig.beats.length - 1) continue;
      tl.pause(); tl.seek(0, true); tl.seek(beat.settled - 0.05, false);
      const cell = document.createElement('div');
      Object.assign(cell.style, { border: '1px solid #ccc', font: '11px/1.3 monospace' });
      const copy = svg.cloneNode(true);
      copy.style.width = '100%'; copy.style.height = 'auto'; copy.style.display = 'block';
      cell.append(copy);
      const cap = document.createElement('div');
      cap.textContent = `${k + 1}. ${beat.text}`;
      cap.style.padding = '2px 4px';
      cell.append(cap);
      box.append(cell);
    }
    document.body.append(box);
    return `${name}: ${fig.beats.length} beats`;
  };
  return 'sheet ready';
}
