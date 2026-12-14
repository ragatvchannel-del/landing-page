// Shared by page.js and og.js: reads one landing page from Supabase (same public access as the website).
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const cfg = read('config.js');
const val = k => (cfg.match(new RegExp(k + '\\s*:\\s*"([^"]*)"')) || [])[1] || '';
const BASE = val('SUPABASE_URL').replace(/\/$/, ''), KEY = val('SUPABASE_ANON_KEY');

async function get(q) {
  const r = await fetch(BASE + '/rest/v1/pages?' + q + '&select=slug,data&limit=1', { headers: { apikey: KEY }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('Supabase ' + r.status);
  return (await r.json())[0];
}
async function findPage(slug) {
  if (!slug || slug.length > 200) return null;
  // the second search finds a renamed page by its old link
  return await get('slug=eq.' + encodeURIComponent(slug)) || await get('data->oldSlugs=cs.' + encodeURIComponent(JSON.stringify([slug]))) || null;
}
const items = d => [...(d.featured || []), ...(d.diseases || []), ...(d.products || [])].filter(Boolean);
// the image for the link preview: first package image (highlight, condition, product), then hero image, then logo (only files uploaded in the panel)
function shareImage(d) {
  const ok = u => typeof u === 'string' && u.startsWith(BASE + '/storage/v1/object/public/');
  return [...items(d).map(x => x.image), d.herobg, d.logo].find(ok) || '';
}
const ver = u => crypto.createHash('sha1').update(u).digest('hex').slice(0, 10);
module.exports = { items, read, findPage, shareImage, ver };
