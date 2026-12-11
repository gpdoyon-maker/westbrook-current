// The homepage "Coming up" list: the next three upcoming events.
// Used twice: once when the site is built (so the list is in the page from the first
// moment and nothing jumps when it appears), and again in the visitor's browser, which
// re-checks against the real "now" and swaps in the right events if any have passed.

export interface ComingEvent {
  title: string;
  date: string;
  startTime?: string;
  status?: string;
}

export interface ComingUp<T extends ComingEvent> {
  // Each shown event with its position in events.json (the Events page opens it by that number).
  upcoming: { event: T; index: number }[];
  // True when every shown event is today's: the list is titled "Today in Westbrook" and rows drop the date.
  allToday: boolean;
  // How many more of today's events didn't fit (only counted when allToday).
  moreToday: number;
}

export const COMING_UP_LIMIT = 3;

const toMinutes = (value: unknown) => {
  if (typeof value !== 'string') return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
};

// today is YYYY-MM-DD; nowMinutes is minutes since midnight.
export function pickComingUp<T extends ComingEvent>(events: T[], today: string, nowMinutes: number): ComingUp<T> {
  const upcomingAll = events
    .map((event, index) => ({ event, index, start: toMinutes(event.startTime) }))
    .filter(({ event }) => typeof event.title === 'string' && event.title.trim() && /^\d{4}-\d{2}-\d{2}$/.test(String(event.date)))
    .filter(({ event }) => String(event.status ?? '').trim().toLowerCase() !== 'cancelled')
    .filter(({ event, start }) => event.date > today || (event.date === today && (start === null || start >= nowMinutes)))
    .sort((a, b) => a.event.date.localeCompare(b.event.date) || (a.start ?? 24 * 60) - (b.start ?? 24 * 60) || a.event.title.localeCompare(b.event.title));
  const upcoming = upcomingAll.slice(0, COMING_UP_LIMIT).map(({ event, index }) => ({ event, index }));
  // "Today in Westbrook" framing only applies when every shown event is actually today --
  // not just the first one -- so a tomorrow event never gets displayed as if it were today.
  const allToday = upcoming.length > 0 && upcoming.every(({ event }) => event.date === today);
  const moreToday = allToday ? upcomingAll.filter(({ event }) => event.date === today).length - upcoming.length : 0;
  return { upcoming, allToday, moreToday };
}

export function formatComingDay(date: string) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}
