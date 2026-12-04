export interface SiteEvent {
  /** year and month, YYYY-MM */
  month: `${number}-${number}`;
  text: string;
}

const events: SiteEvent[] = [
  { month: '2026-12', text: 'Presenting DIAL at NeurIPS 2026, Sydney.' },
  { month: '2026-10', text: 'Presented S2S at the UOW SCIT TechExpo, Wollongong.' },
  { month: '2026-07', text: 'Presented VerAct at CITA 2026, Ha Long Bay.' },
  { month: '2025-09', text: 'Joined the Decision Systems Lab, University of Wollongong, as a Research Scientist.' },
];

const monthName = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).toLowerCase();

/** events newest first, each with its display label; the first is the latest */
export const sortedEvents =
  [...events].sort((a, b) => b.month.localeCompare(a.month))
  .map((event) => ({ ...event, label: monthName(event.month) }));
