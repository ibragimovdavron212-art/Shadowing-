module.exports = async function handler(req, res) {
  const key = process.env.SUPADATA_API_KEY;
  const { id = '', lang = 'en' } = req.query;
  if (!key) return res.status(500).json({ error: 'Subtitles are not set up yet.' });
  if (!/^[\w-]{11}$/.test(id)) return res.status(400).json({ error: 'Invalid video.' });
  try {
    const params = new URLSearchParams({ url: 'https://youtu.be/' + id, lang, mode: 'native' });
    const r = await fetch('https://api.supadata.ai/v1/transcript?' + params, { headers: { 'x-api-key': key } });
    const d = await r.json();
    if (r.status !== 200 || !Array.isArray(d.content)) return res.status(404).json({ error: r.status === 429 ? 'Subtitle limit reached.' : 'No subtitles for this video.' });
    res.setHeader('Cache-Control', 's-maxage=604800');
    res.json({ lang: d.lang, lines: d.content.map(c => ({ s: c.offset / 1000, t: c.text })) });
  } catch {
    res.status(502).json({ error: 'Could not load subtitles.' });
  }
}
