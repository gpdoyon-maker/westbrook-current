// Story headlines (Gerry, 2026-12-27). From the December 21, 2026 meeting on, a TL;DW! page opens with what happened
// (the meeting's "title" in tldw-meetings.json) instead of the board and date, which move to the lines around it.
// Older pages keep their original headings. The newest meeting also shows on the homepage ("Latest City meeting").
import meetings from '../data/tldw-meetings.json';
import { BOARDS } from './tldw-feed';

export const STORY_HEADLINES_FROM = '2026-12-21';

export const hasStoryHeadline = (m: any) => !!m?.title && m.date >= STORY_HEADLINES_FROM;

// "City Council" for Regular, Special and Committee of the Whole meetings; otherwise the board's own name.
export const boardOf = (category: string) =>
  Object.values(BOARDS).find((b) => b.categories.includes(category))?.name || category;

// The headline no longer sits in the Quick read box, so "also" there would point at nothing.
export function withoutAlso(blurb: string) {
  const s = blurb.replace(/^Also:\s*/, '').replace(/^(The \w+(?: \w+)?) also /, '$1 ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// First sentence, without stopping at abbreviations like "Dec." or "St."
export function firstSentence(text: string) {
  const abbr = /(?:\b(?:Dr|Mr|Mrs|Ms|St|Jr|Sr|Sen|Rep|Gov|No|vs|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|Dept)|\b[A-Z]|\.[A-Z])\.$/;
  const pieces = text.split(/(?<=[.!?])\s+/);
  let first = pieces[0] || '';
  for (let i = 1; i < pieces.length && abbr.test(first); i++) first += ' ' + pieces[i];
  return first;
}

// The newest meeting whose page is published (a summary still marked "draft" has no public page).
export function newestMeeting(): any | undefined {
  const files = import.meta.glob('../data/tldw-summaries/*.json', { eager: true }) as Record<string, any>;
  const drafts = new Set(Object.values(files).map((f: any) => f.default).filter((d: any) => d.draft).map((d: any) => d.slug));
  return (meetings as any[]).filter((m) => m.title && !drafts.has(m.slug)).sort((a, b) => b.date.localeCompare(a.date))[0];
}
