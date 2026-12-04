const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('nav a[data-section]'));
const sections = links.map((link) => {
  const section = document.getElementById(link.dataset.section ?? '');
  if (!section) throw new Error(`Section "${link.dataset.section}" referenced by the navigation does not exist`);
  return section;
});
const pageEnd = document.getElementById('page-end');
if (!pageEnd) throw new Error('The page-end sentinel element is missing');

// The last section is too short to reach the reading line, so it is activated when the page end is in view.
const crossing = new Set<Element>();
let atEnd = false;

function activate(): void {
  const active = atEnd ? sections[sections.length - 1] : sections.find((section) => crossing.has(section));
  if (!active) return;
  links.forEach((link, index) => {
    const on = sections[index] === active;
    link.classList.toggle('on', on);
    sections[index].classList.toggle('current', on);
    if (on) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

const sectionObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) crossing.add(entry.target);
      else crossing.delete(entry.target);
    }
    activate();
  },
  { rootMargin: '-30% 0px -65% 0px' },
);
sections.forEach((section) => sectionObserver.observe(section));

new IntersectionObserver((entries) => {
  atEnd = entries.some((entry) => entry.isIntersecting);
  activate();
}).observe(pageEnd);
