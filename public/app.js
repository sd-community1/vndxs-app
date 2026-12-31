const $ = s => document.querySelector(s), app = $('#app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const vid = u => u.match(/(?:v=|be\/|shorts\/|embed\/)([\w-]{11})/)[1];
let all = [], player, timer, run = 0;
const card = s => `<a href="#/s/${s.slug}"><img class="poster" loading="lazy" src="${esc(s.poster_url)}" alt=""><div dir="auto">${esc(s.title)}</div></a>`;
const row = (name, a, cls = 'row') => a.length ? `<h2 dir="auto">${esc(name)}</h2><div class="${cls}">${a.map(card).join('')}</div>` : '';
const uniq = k => [...new Set(all.flatMap(s => s[k]))];
const chips = () => `<div class="eps">${uniq('genres').map(g => `<a class="btn" href="#/g/${encodeURIComponent(g)}">${esc(g)}</a>`).join('')}</div>`;

function home() {
  const h = all.find(s => s.is_featured) || all[0];
  if (!h) return app.innerHTML = '<h1>No series published yet</h1>';
  app.innerHTML = `<section class="hero" style="--bd:url('${esc(encodeURI(h.backdrop_url || h.poster_url).replace(/'/g, '%27'))}')">${/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(h.original_title) ? `<div class="cn">${esc(h.original_title)}</div>` : ''}<div><h1 dir="auto">${esc(h.title)}</h1><a class="btn main" href="#/s/${h.slug}">View series</a></div></section>`
    + row('Featured', all.filter(s => s.is_featured)) + row('Trending', all.filter(s => s.is_trending))
    + row('Recently added', [...all].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 12))
    + uniq('collections').map(c => row(c, all.filter(s => s.collections.includes(c)))).join('') + '<h2>Genres</h2>' + chips();
}
function detail(s) {
  app.innerHTML = `<div class="detail"><img class="poster" src="${esc(s.poster_url)}" alt=""><div><h1 dir="auto">${esc(s.title)}</h1><p dir="auto">${esc(s.original_title)}</p>
  <p class="muted">${[s.country, s.release_year, s.total_episodes + ' episodes', ...s.genres].filter(Boolean).map(x => `<bdi>${esc(x)}</bdi>`).join(', ')}</p><p dir="auto">${esc(s.description)}</p>
  ${s.episodes.length ? `<a class="btn main" href="#/w/${s.slug}/${s.episodes[0].episode_number}">Watch now</a>` : ''}<h2>Episodes</h2>${eps(s)}</div></div>`;
}
const eps = (s, cur) => `<div class="eps">${s.episodes.map(e => `<a class="btn ${e === cur ? 'on' : ''}" title="${esc(e.title)}" href="#/w/${s.slug}/${e.episode_number}">${e.episode_number}</a>`).join('')}</div>`;

const api = new Promise(done => { window.onYouTubeIframeAPIReady = done; const t = document.createElement('script'); t.src = 'https://www.youtube.com/iframe_api'; document.head.append(t); });
const paths = { play: 'M8 5v14l11-7z', pause: 'M7 5h4v14H7zM13 5h4v14h-4z', prev: 'M6 5h2v14H6zM19 5v14l-10-7z', next: 'M16 5h2v14h-2zM5 5l10 7-10 7z', sound: 'M4 9h4l5-4v14l-5-4H4zM16 8a5 5 0 010 8v-2a3 3 0 000-4z', muted: 'M4 9h4l5-4v14l-5-4H4zM15 10l1-1 2 2 2-2 1 1-2 2 2 2-1 1-2-2-2 2-1-1 2-2z', full: 'M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z' };
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg>`;
const time = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

async function watch(s, n) {
  const i = s.episodes.findIndex(e => e.episode_number == n), e = s.episodes[i], me = run;
  if (!e) return detail(s);
  const link = (x, label) => x ? `<a class="btn" href="#/w/${s.slug}/${x.episode_number}">${label}</a>` : '';
  const nav = (x, name, label) => x ? `<a class="ic" href="#/w/${s.slug}/${x.episode_number}" aria-label="${label}">${icon(name)}</a>` : `<span class="ic off">${icon(name)}</span>`;
  app.innerHTML = `<div class="watch"><div class="now"><a dir="auto" href="#/s/${s.slug}">${esc(s.title)}</a><h2 dir="auto">${esc(e.title)}</h2></div>
  <div id="stage"><div id="screen"><div id="yt"></div></div><div class="deck">
  <input id="seek" type="range" min="0" max="1000" value="0" aria-label="Seek">
  <div class="times"><span id="cur">0:00</span><span id="msg" role="status">Loading…</span><span id="dur">0:00</span></div>
  <div class="keys">${nav(s.episodes[i - 1], 'prev', 'Previous episode')}<button class="ic" id="back" aria-label="Back 10 seconds">−10</button><button class="ic big" id="play" aria-label="Play or pause">${icon('play')}</button><button class="ic" id="fwd" aria-label="Forward 10 seconds">+10</button>${nav(s.episodes[i + 1], 'next', 'Next episode')}</div>
  <div class="keys small"><button class="ic" id="mute" aria-label="Mute">${icon('sound')}</button><button class="ic" id="rate" aria-label="Speed">1×</button><button class="ic" id="full" aria-label="Fullscreen">${icon('full')}</button></div>
  </div></div><h2>Episodes</h2>${eps(s, e)}</div>`;
  await api; if (me !== run) return;
  player = new YT.Player('yt', { videoId: vid(e.youtube_url), playerVars: { controls: 0, playsinline: 1, rel: 0, cc_load_policy: 1 }, events: {
    onReady: () => {
      $('#msg').textContent = '';
      const seek = d => player.seekTo(player.getCurrentTime() + d, true);
      $('#play').onclick = () => { const on = [1, 3].includes(player.getPlayerState()); $('#play').innerHTML = icon(on ? 'play' : 'pause'); on ? player.pauseVideo() : player.playVideo(); };
      $('#back').onclick = () => seek(-10); $('#fwd').onclick = () => seek(10);
      let drag = false;
      const paint = (c, d) => { $('#seek').style.setProperty('--p', c / d * 100 + '%'); $('#cur').textContent = time(c); };
      $('#seek').oninput = x => { drag = true; const d = player.getDuration(), c = x.target.value / 1000 * d; paint(c, d); player.seekTo(c, false); };
      $('#seek').onchange = x => { player.seekTo(x.target.value / 1000 * player.getDuration(), true); drag = false; };
      $('#mute').onclick = () => { const m = player.isMuted(); m ? player.unMute() : player.mute(); $('#mute').innerHTML = icon(m ? 'sound' : 'muted'); };
      const speeds = [1, 1.25, 1.5, 2, .75]; let k = 0;
      $('#rate').onclick = () => { k = (k + 1) % speeds.length; player.setPlaybackRate(speeds[k]); $('#rate').textContent = speeds[k] + '×'; };
      const full = on => { $('#stage')?.classList.toggle('full', on); if (on) $('#stage').requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); };
      $('#full').onclick = () => full(!$('#stage').classList.contains('full'));
      document.onfullscreenchange = () => { if (!document.fullscreenElement) $('#stage')?.classList.remove('full'); };
      timer = setInterval(() => { const c = player.getCurrentTime(), d = player.getDuration(); if (!d || drag) return; $('#seek').value = c / d * 1000; paint(c, d); $('#dur').textContent = time(d); }, 250);
    },
    onStateChange: x => { $('#play').innerHTML = icon(x.data === 1 ? 'pause' : 'play'); $('#msg').textContent = x.data === 3 ? 'Buffering…' : ''; const nx = s.episodes[i + 1]; if (x.data === 0 && nx) location.hash = `#/w/${s.slug}/${nx.episode_number}`; },
    onError: x => { $('#msg').textContent = [101, 150].includes(x.data) ? 'The uploader doesn’t allow this video to play on other sites.' : x.data === 100 ? 'This video was removed or is private.' : 'Playback failed. Reload the page to try again.'; }
  } });
}
function route() {
  run++; clearInterval(timer); player?.destroy(); player = null;
  const [, page, a, b] = location.hash.split('/'), s = all.find(x => x.slug === a);
  if (page === 'g') app.innerHTML = chips() + row(decodeURIComponent(a), all.filter(x => x.genres.includes(decodeURIComponent(a))), 'grid');
  else if (s) page === 'w' ? watch(s, b) : detail(s);
  else home();
  scrollTo(0, 0);
}
$('#q').oninput = x => {
  const q = x.target.value.trim().toLowerCase();
  if (!q) return route();
  run++; clearInterval(timer); player?.destroy(); player = null;
  const found = all.filter(s => (s.title + ' ' + s.original_title).toLowerCase().includes(q));
  app.innerHTML = found.length ? row('Results', found, 'grid') : '<p>No titles match. Try fewer letters.</p>';
};
fetch('/api/catalog').then(r => r.ok ? r.json() : Promise.reject()).then(d => { all = d.series; addEventListener('hashchange', route); route(); })
  .catch(() => app.textContent = 'The catalog didn’t load. Reload to try again.');
