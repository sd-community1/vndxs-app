// App only: read the library from GitHub and keep the last copy for offline use.
const webFetch = window.fetch.bind(window);
window.fetch = async (url, opts) => {
  if (url !== '/api/catalog') return webFetch(url, opts);
  try {
    const r = await webFetch(CATALOG_URL, { cache: 'no-store' });
    if (!r.ok) throw Error(r.status);
    const text = await r.text(); JSON.parse(text);
    localStorage.setItem('catalog', text);
    return new Response(text);
  } catch (e) {
    const saved = localStorage.getItem('catalog');
    if (saved) return new Response(saved);
    throw e;
  }
};
