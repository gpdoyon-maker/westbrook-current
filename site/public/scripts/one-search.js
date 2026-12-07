// ONE search on a meeting LIST page with a Digest (Gerry, 2026-12-06: "one search to rule them all"). Runs before the
// shared Digest script. Master: Town Meetings/_Shared Tools/One Search/one-search.js. Copy it unchanged into
// Well-Informed Town (assets/one-search.js) and Westbrook Currents (site/public/scripts/one-search.js).
// The page supplies the Digest ids (#ds-q, #ds-list, #ds-count) and #browse (the meeting list, for browsing).
// - The meeting list (#browse) shows while the box is empty and no "Items to come back" list is open; otherwise the
//   Digest's agenda-item cards show in its place.
// - A search sent as ?q=words (from a home page or an old link) becomes the Digest's own #q=words.
(() => {
  const q = document.getElementById('ds-q'), list = document.getElementById('ds-list'), browse = document.getElementById('browse');
  if (!q || !list || !browse) return;
  const start = new URLSearchParams(location.search).get('q');
  if (start && !location.hash) history.replaceState(null, '', location.pathname + '#q=' + encodeURIComponent(start));
  const sync = () => { browse.hidden = !!(q.value.trim() || list.children.length); };
  // Watch the results AND the count line: after a search that found nothing, Clear empties no list, but the count changes.
  const watch = new MutationObserver(sync);
  watch.observe(list, { childList: true });
  watch.observe(document.getElementById('ds-count'), { childList: true, characterData: true, subtree: true });
  q.addEventListener('input', sync);
  sync();
})();
