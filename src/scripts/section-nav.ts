const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('nav a[data-section]'));
const sections = links.map((link) => {
  const section = document.getElementById(link.dataset.section ?? '');
  if (!section) throw new Error(`Section "${link.dataset.section}" referenced by the navigation does not exist`);
  return section;
});

// The current section is the last one whose top has passed the reading line. At the bottom of the page the last
// section is current, since a short final section may never reach the line.
const READING_LINE = 0.5;

function activate(): void {
  const root = document.scrollingElement ?? document.documentElement;
  const atEnd = root.scrollTop + root.clientHeight >= root.scrollHeight - 2;
  const line = innerHeight * READING_LINE;
  const passed = sections.filter((section) => section.getBoundingClientRect().top <= line);
  const active = atEnd ? sections[sections.length - 1] : passed[passed.length - 1] ?? sections[0];
  links.forEach((link, index) => {
    const on = sections[index] === active;
    link.classList.toggle('on', on);
    sections[index].classList.toggle('current', on);
    if (on) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

addEventListener('scroll', activate, { passive: true });
addEventListener('resize', activate);
activate();
