// Builds a 1200x630 social share image (Facebook link preview) for one "Coming up" agenda preview
// (2026-12-05), in the same style as the TL;DW! share images, with the amber "Coming up" badge.
//
// Usage (from site/):  node scripts/make-comingup-share-image.mjs 2026-12-07-city-council
//
// Reads src/data/coming-up/<slug>.json:
//   board, date      -> eyebrow line and headline
//   shareItems       -> up to 4 short lines for the "On the agenda" panel (checked against the packet by coming_up.py)
// Writes public/og-comingup-<slug>.png. Set "shareImage": "/og-comingup-<slug>.png" in the same JSON (in the meeting
// folder, then publish again) so the page uses it as og:image. The image comes down with the page (archive PR).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node scripts/make-comingup-share-image.mjs <slug>');
  process.exit(1);
}
const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const d = JSON.parse(readFileSync(path.join(siteDir, 'src/data/coming-up', `${slug}.json`), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const day = new Date(`${d.date}T12:00:00`);
const wk = day.toLocaleDateString('en-US', { weekday: 'long' });
const mon = day.toLocaleDateString('en-US', { month: 'short' });
const dateText = `${mon}${mon.length > 3 || mon === 'May' ? '' : '.'} ${day.getDate()}`.replace('Sep.', 'Sept.');
const items = (d.shareItems || []).slice(0, 4);

const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,600;9..40,700;9..40,800&display=block" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1200px; height: 630px; font-family: 'DM Sans', sans-serif; color: #fff;
    background: radial-gradient(circle at 100% 100%, #17496e 0%, #00243d 55%); overflow: hidden; }
  .wrap { position: absolute; inset: 0; padding: 56px 64px; display: flex; gap: 48px; }
  .left { flex: 1 1 auto; display: flex; flex-direction: column; min-width: 0; }
  .brand { font-size: 28px; font-weight: 800; letter-spacing: -0.3px; }
  .brand span { color: #42bfe8; }
  .eyebrow { margin-top: 64px; font-size: 20px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #fbbf5a; }
  .badge { display: inline-block; background: #b45309; color: #fff; border-radius: 6px; padding: 2px 10px; margin-right: 10px; letter-spacing: 1px; }
  h1 { margin-top: 18px; font-size: 54px; line-height: 1.08; font-weight: 800; letter-spacing: -0.8px; }
  .foot { margin-top: auto; font-size: 19px; line-height: 1.45; font-weight: 600; color: #b9cdda; }
  .foot b { color: #fff; font-weight: 700; }
  .right { flex: 0 0 420px; align-self: center; background: rgba(255,255,255,0.07);
    border: 1px solid rgba(251,191,90,0.55); border-radius: 14px; padding: 28px 30px; }
  .right h2 { font-size: 18px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #fbbf5a; margin-bottom: 14px; }
  .right li { list-style: none; position: relative; padding-left: 26px; font-size: 23px; line-height: 1.25; margin-top: 14px; }
  .right li::before { content: ''; position: absolute; left: 2px; top: 11px; width: 10px; height: 10px; border-radius: 50%; background: #fbbf5a; }
</style></head><body><div class="wrap">
  <div class="left">
    <div class="brand">Westbrook <span>Currents</span></div>
    <div class="eyebrow"><span class="badge">Coming up</span>${esc(d.board)} · ${esc(wk)}, ${esc(dateText)}</div>
    <h1 id="h">What the ${esc(d.board)} plans to take up ${esc(wk)}</h1>
    <div class="foot"><b>westbrookcurrents.com</b><br>Independent preview from the City's posted agenda · the agenda can change</div>
  </div>
  ${items.length ? `<div class="right"><h2>On the agenda</h2><ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>` : ''}
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.evaluate(() => {
  const h = document.getElementById('h');
  const foot = document.querySelector('.foot');
  let size = 54;
  while (size > 34 && h.getBoundingClientRect().bottom > foot.getBoundingClientRect().top - 24) {
    size -= 2;
    h.style.fontSize = `${size}px`;
  }
});
const out = path.join(siteDir, 'public', `og-comingup-${slug}.png`);
await page.screenshot({ path: out });
await browser.close();
console.log(out);
