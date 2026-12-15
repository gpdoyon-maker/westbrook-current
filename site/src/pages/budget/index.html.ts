// Westbrook's Budget, in Plain English (Budget Explorer).
// UNLISTED for review (Dec 2026): not in any menu, kept out of the sitemap (astro.config.mjs),
// and the page carries robots noindex. Add a menu link only on Gerry's word.
// The page is self-contained (its own rail layout). Source of truth lives outside the repo in
// "Westbrook Currents/Budget Explorer/" (export_budget_json.py checks every figure; sync_to_site.py copies here).
import type { APIRoute } from 'astro';
import template from '../../data/budget/page-template.html?raw';
import budget from '../../data/budget/budget.json';
import reasons from '../../data/budget/reasons.json';
import categories from '../../data/budget/categories.json';
import timeline from '../../data/budget/timeline_notes.json';
import taxSplit from '../../data/budget/tax_split.json';

// JSON inside <script type="application/json">: escape "<" so no "</script>" can end the block early.
const safe = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c');

export const GET: APIRoute = () => {
  let html = template;
  for (const [token, data] of [
    ['/*DATA*/', budget], ['/*REASONS*/', reasons], ['/*CATS*/', categories], ['/*TL*/', timeline], ['/*SPLIT*/', taxSplit],
  ] as const) {
    if (!html.includes(token)) throw new Error(`Budget page template is missing ${token}`);
    html = html.replace(token, () => safe(data));
  }
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};
