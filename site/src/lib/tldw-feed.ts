// TL;DW! feeds (RSS, Really Simple Syndication), added 2026-12-06. Built from the same data as the pages,
// so a feed updates whenever the site is published; no extra step per meeting.
// Quiet on purpose (Gerry, 12-06): no link on any page except the hidden <link rel="alternate"> in the
// page head. The feeds exist mainly so an email service can send alerts from them later (Phase 2).
// Each entry carries the headline and one-line blurb only, never the full summary: reader apps keep old
// copies, so a corrected summary should never live on in someone's feed.
import meetings from '../data/tldw-meetings.json';

const SITE = 'https://westbrookcurrents.com';

// Feed for each board. The City Council meets as Regular, Special and Committee of the Whole meetings.
export const BOARDS: Record<string, { name: string; categories: string[]; previewBoard?: string }> = {
  'city-council': { name: 'City Council', categories: ['Regular Meeting', 'Special Meeting', 'Committee of the Whole'], previewBoard: 'City Council' },
  'school-committee': { name: 'School Committee', categories: ['School Committee'], previewBoard: 'School Committee' },
  'planning-board': { name: 'Planning Board', categories: ['Planning Board'], previewBoard: 'Planning Board' },
  'zoning-board-of-appeals': { name: 'Zoning Board of Appeals', categories: ['Zoning Board of Appeals'], previewBoard: 'Zoning Board of Appeals' },
};

type Entry = { title: string; link: string; description: string; date: Date; category: string };

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Meeting dates are calendar days; noon Eastern keeps them on the right day in every reader.
const day = (iso: string) => new Date(`${iso}T12:00:00-05:00`);

function todayNY() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
}

// "December 4, 2026 at 5:21 PM" -> Date (Eastern). Falls back to null if the wording ever changes.
function parsePosted(s: string | undefined): Date | null {
  const m = s?.match(/^([A-Za-z]+) (\d{1,2}), (\d{4}) at (\d{1,2}):(\d{2}) (AM|PM)$/);
  if (!m) return null;
  const mon = ['January','February','March','April','May','June','July','August','September','October','November','December'].indexOf(m[1]);
  if (mon < 0) return null;
  let h = Number(m[4]) % 12;
  if (m[6] === 'PM') h += 12;
  const p = (n: number) => String(n).padStart(2, '0');
  return new Date(`${m[3]}-${p(mon + 1)}-${p(Number(m[2]))}T${p(h)}:${m[5]}:00-05:00`);
}

function summaryEntries(): Entry[] {
  const files = import.meta.glob('../data/tldw-summaries/*.json', { eager: true }) as Record<string, any>;
  const drafts = new Set(Object.values(files).map((f: any) => f.default).filter((d: any) => d.draft).map((d: any) => d.slug));
  return (meetings as any[])
    .filter((m) => !drafts.has(m.slug))
    .map((m) => ({
      title: `${m.dateLabel} ${m.category}: ${m.title}`,
      link: `${SITE}/tldw/${m.slug}`,
      description: m.blurb || '',
      date: day(m.date),
      category: m.category,
    }));
}

// Coming up previews stay in the feed only until their meeting day, the same rule as the site's band.
function previewEntries(): Entry[] {
  const files = import.meta.glob('../data/coming-up/*.json', { eager: true }) as Record<string, any>;
  const today = todayNY();
  return Object.values(files)
    .map((f: any) => f.default)
    .filter((d: any) => d.date >= today)
    .map((d: any) => ({
      title: `Coming up: ${d.board}, ${d.date_long}`,
      link: `${SITE}/tldw/coming-up/${d.slug}`,
      description: `A heads-up of what the ${d.board} plans to discuss, from the agenda the City posted. The agenda is subject to change by the City.`,
      date: parsePosted(d.posted) || day(d.date),
      category: `Coming up: ${d.board}`,
    }));
}

export function feedXml(boardKey?: string) {
  const board = boardKey ? BOARDS[boardKey] : undefined;
  let entries = [...summaryEntries(), ...previewEntries()];
  if (board) {
    entries = entries.filter((e) => board.categories.includes(e.category) || e.category === `Coming up: ${board.previewBoard}`);
  }
  entries.sort((a, b) => b.date.getTime() - a.date.getTime());
  entries = entries.slice(0, 30);
  const self = board ? `${SITE}/tldw/feed/${boardKey}.xml` : `${SITE}/tldw/feed.xml`;
  const title = board ? `Westbrook Currents TL;DW!: ${board.name}` : 'Westbrook Currents TL;DW! meeting summaries';
  const desc = board
    ? `Plain-English summaries of Westbrook ${board.name} meetings, and previews of what is coming up.`
    : 'Plain-English summaries of Westbrook public meetings, and previews of what is coming up.';
  const items = entries
    .map(
      (e) => `    <item>
      <title>${esc(e.title)}</title>
      <link>${esc(e.link)}</link>
      <guid isPermaLink="true">${esc(e.link)}</guid>
      <pubDate>${e.date.toUTCString()}</pubDate>
      <category>${esc(e.category)}</category>
      <description>${esc(e.description)}</description>
    </item>`,
    )
    .join('\n');
  const latest = entries[0]?.date ?? new Date();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(title)}</title>
    <link>${SITE}/tldw</link>
    <atom:link href="${self}" rel="self" type="application/rss+xml" />
    <description>${esc(desc)}</description>
    <language>en-us</language>
    <lastBuildDate>${latest.toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}

export function feedResponse(xml: string) {
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
