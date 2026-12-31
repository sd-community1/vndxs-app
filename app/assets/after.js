// App only: replace the website player with a button that opens the YouTube page.
watch = (s, n) => {
  const e = s.episodes.find(x => x.episode_number == n);
  if (!e) return detail(s);
  app.innerHTML = `<div class="watch"><div class="now"><a dir="auto" href="#/s/${s.slug}">${esc(s.title)}</a><h2 dir="auto">${esc(e.title)}</h2></div>
  <p><a class="btn main" href="https://m.youtube.com/watch?v=${vid(e.youtube_url)}">▶ تشغيل</a></p>
  <img class="poster" src="${esc(s.poster_url)}" alt=""><h2>Episodes</h2>${eps(s, e)}</div>`;
};
