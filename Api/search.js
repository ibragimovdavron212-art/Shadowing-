module.exports = async function handler(req, res) {
  const key = process.env.YOUTUBE_API_KEY;
  const { q, lang = 'en' } = req.query;
  if (!key) return res.status(500).json({ error: 'Search is not set up yet.' });
  if (!q) return res.status(400).json({ error: 'Type a word first.' });
  const api = async (path, params) => {
    const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({ ...params, key })}`);
    const d = await r.json();
    if (!r.ok) throw Error(d.error?.errors?.[0]?.reason || 'error');
    return d;
  };
  try {
    const d = await api('search', { part: 'snippet', type: 'video', videoCaption: 'closedCaption', videoEmbeddable: 'true', relevanceLanguage: lang, maxResults: 50, q });
    let items = d.items || [];
    if (items.length) {
      const more = await api('videos', { part: 'snippet', id: items.map(x => x.id.videoId).join() });
      const audio = Object.fromEntries(more.items.map(v => [v.id, (v.snippet.defaultAudioLanguage || '').split('-')[0]]));
      items = items.filter(x => !audio[x.id.videoId] || audio[x.id.videoId] === lang)
        .sort((a, b) => (audio[b.id.videoId] === lang) - (audio[a.id.videoId] === lang));
    }
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.json({ items: items.map(x => ({ id: x.id.videoId, t: x.snippet.title })) });
  } catch (e) {
    res.status(502).json({ error: /quota|rateLimit/i.test(e.message) ? 'Daily search limit reached. Try tomorrow.' : 'Search failed. Please try again.' });
  }
}
