// Copies the published series to the public app repo, where the app reads them.
import { readFileSync } from 'node:fs';
const { APP_REPO, RELEASE_TOKEN } = process.env;
if (!RELEASE_TOKEN) { console.log('RELEASE_TOKEN is not set, skipping'); process.exit(0); }
const db = JSON.parse(readFileSync('data/catalog.json'));
const series = db.series.filter(s => s.status === 'published')
  .map(s => ({ ...s, episodes: s.episodes.filter(e => e.status === 'published') }));
const content = Buffer.from(JSON.stringify({ series })).toString('base64');
const url = `https://api.github.com/repos/${APP_REPO}/contents/catalog.json`;
const headers = { Authorization: `Bearer ${RELEASE_TOKEN}`, Accept: 'application/vnd.github+json' };
for (let i = 1; i <= 3; i++) {
  const old = await fetch(url, { headers });
  if (!old.ok && old.status !== 404) throw Error('Cannot read the app repo: ' + old.status);
  const sha = old.ok ? (await old.json()).sha : undefined;
  const r = await fetch(url, { method: 'PUT', headers, body: JSON.stringify({ message: 'library update', content, sha }) });
  if (r.ok) { console.log(`Published ${series.length} series`); process.exit(0); }
  console.log('Attempt', i, 'failed:', r.status);
}
process.exit(1);
