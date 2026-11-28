// Refreshes lib/sermon-archive.json with every video on the church YouTube channel.
// Usage: node scripts/update-sermon-archive.mjs
// (The site also reads the channel's RSS feed live, so new uploads show up on their
//  own; run this occasionally to fold them into the permanent archive.)
import { writeFileSync } from 'node:fs';

const CHANNEL_ID = 'UC2KbwC7Y3UTHxjg6UIpFdSw'; // @samuelkharrat5499
const CONTEXT = { client: { clientName: 'WEB', clientVersion: '2.20251120.01.00', hl: 'ar', gl: 'LB' } };
const API = 'https://www.youtube.com/youtubei/v1';

async function post(path, body) {
  const res = await fetch(`${API}/${path}?prettyPrint=false`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ context: CONTEXT, ...body }),
  });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json();
}

function collect(items, out) {
  let next = null;
  for (const it of items ?? []) {
    const l = it.richItemRenderer?.content?.lockupViewModel;
    if (l?.contentId) {
      const s = JSON.stringify(l.contentImage ?? {});
      const d = s.match(/"text":"(\d{1,2}:\d{2}(?::\d{2})?)"/);
      out.push({ id: l.contentId, title: l.metadata?.lockupMetadataViewModel?.title?.content ?? '', length: d ? d[1] : '' });
    }
    const v = it.richItemRenderer?.content?.videoRenderer;
    if (v?.videoId) out.push({ id: v.videoId, title: v.title?.runs?.map(r => r.text).join('') ?? '', length: v.lengthText?.simpleText ?? '' });
    const c = it.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
    if (c) next = c;
  }
  return next;
}

const first = await post('browse', { browseId: CHANNEL_ID, params: 'EgZ2aWRlb3PyBgQKAjoA' });
const tab = first.contents.twoColumnBrowseResultsRenderer.tabs.find(t => t.tabRenderer?.selected);
const videos = [];
let token = collect(tab.tabRenderer.content.richGridRenderer.contents, videos);
while (token) {
  const r = await post('browse', { continuation: token });
  const items = (r.onResponseReceivedActions ?? []).flatMap(a => a.appendContinuationItemsAction?.continuationItems ?? []);
  token = collect(items, videos);
}

// Exact upload dates, one request at a time (YouTube throttles parallel lookups).
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (const v of videos) {
  for (let attempt = 0; attempt < 4 && !v.date; attempt++) {
    const p = await post('player', { videoId: v.id }).catch(() => null);
    const m = p?.microformat?.playerMicroformatRenderer;
    v.date = (m?.publishDate ?? m?.uploadDate ?? '').slice(0, 10);
    if (!v.date) await sleep(1500 * (attempt + 1));
  }
  await sleep(150);
}

const seen = new Set();
const unique = videos.filter(v => !seen.has(v.id) && seen.add(v.id));
writeFileSync(new URL('../lib/sermon-archive.json', import.meta.url), JSON.stringify(unique, null, 1) + '\n');
console.log(`Saved ${unique.length} videos (${unique.at(-1)?.date} → ${unique[0]?.date})`);
