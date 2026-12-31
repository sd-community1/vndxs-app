import { randomUUID } from 'node:crypto';
export const ytId = u => String(u).match(/^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/)?.[1];
const text = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const list = v => [...new Set((Array.isArray(v) ? v : []).map(x => text(x, 40)).filter(Boolean))];
const image = v => { const s = text(v, 600); if (s && !s.startsWith('https://')) throw Error('Image links must start with https://'); return s; };
const status = v => v === 'published' ? 'published' : 'draft';

export function apply(db, action, p) {
  const i = db.series.findIndex(s => s.series_id === p.series_id);
  if (p.series_id && i < 0) throw Error('Series no longer exists');
  if (action === 'delete') { if (i < 0) throw Error('Missing series'); db.series.splice(i, 1); return db; }
  if (action !== 'save') throw Error('Unknown action');
  const title = text(p.title); if (!title) throw Error('Title is required');
  const old = db.series[i], id = old?.series_id || 'series_' + randomUUID(), today = new Date().toISOString().slice(0, 10);
  const seen = new Set();
  const episodes = (p.episodes || []).map((e, n) => {
    if (!ytId(e.youtube_url)) throw Error(`Episode ${n + 1}: not a YouTube video link`);
    let eid = old?.episodes.some(o => o.episode_id === e.episode_id) && !seen.has(e.episode_id) ? e.episode_id : 'episode_' + randomUUID();
    seen.add(eid);
    return { episode_id: eid, episode_number: n + 1, title: text(e.title) || `Episode ${n + 1}`, youtube_url: text(e.youtube_url, 300), status: status(e.status) };
  });
  const slug = old?.slug || (title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'series') + '-' + id.slice(-6);
  const s = { series_id: id, slug, title, original_title: text(p.original_title), description: text(p.description, 3000),
    poster_url: image(p.poster_url), backdrop_url: image(p.backdrop_url), country: text(p.country), original_language: text(p.original_language, 40),
    release_year: Number(p.release_year) || null, total_episodes: Math.max(Number(p.total_episodes) || 0, episodes.length),
    status: status(p.status), is_featured: !!p.is_featured, is_trending: !!p.is_trending,
    genres: list(p.genres), collections: list(p.collections), created_at: old?.created_at || today, updated_at: today, episodes };
  old ? db.series[i] = s : db.series.unshift(s);
  return db;
}
