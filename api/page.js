// /p/<page name>: the customer page with its own title, text and image for WhatsApp / Facebook link previews.
const { items, read, findPage, shareImage, ver } = require('./_lib');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const one = s => String(s || '').replace(/\s+/g, ' ').trim();

module.exports = async (req, res) => {
  const slug = String([].concat(req.query.slug || '')[0]);
  console.log('open', slug, '|', req.headers['user-agent'] || ''); // Vercel > Logs shows here when WhatsApp / Facebook read the link
  let pg = null, failed = false;
  try { pg = await findPage(slug); } catch (e) { failed = true; console.error(e); }
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || ''), site = 'https://' + host;
  let tags = '', app = '\n<base href="/"><script>window.PAGE_SLUG=' + JSON.stringify(pg ? pg.slug : slug).replace(/</g, '\\u003c') + '</script>', title = 'Landing Page';
  if (pg) {
    const d = pg.data || {}, names = [...new Set(items(d).map(x => one(x.name)).filter(Boolean))], img = shareImage(d), url = site + '/p/' + encodeURIComponent(pg.slug);
    const brand = one(d.brand) || pg.slug; const sub = one(d.tagline) || names[0]; title = sub ? brand + ' – ' + sub : brand;
    const text = names.join(' · ') || one(d.tagline);
    const desc = [...text].length > 160 ? [...text].slice(0, 157).join('') + '…' : text;
    const m = (k, v, a = 'property') => v ? `\n<meta ${a}="${k}" content="${esc(v)}">` : '';
    tags += m('description', desc, 'name') + m('og:type', 'website') + m('og:site_name', brand) + m('og:title', title) + m('og:description', desc) + m('og:url', url);
    if (img) {
      const i = site + '/share/' + ver(img) + '/' + encodeURIComponent(pg.slug) + '.jpg';
      tags += m('og:image', i) + m('og:image:secure_url', i) + m('og:image:type', 'image/jpeg') + m('og:image:width', '1200') + m('og:image:height', '630') + m('og:image:alt', title)
        + m('twitter:card', 'summary_large_image', 'name') + m('twitter:image', i, 'name');
    }
  }
  const html = read('index.html').replace('<title>Landing Page</title>', () => `<title>${esc(title)}</title>${tags}${app}`);
  res.statusCode = pg || failed ? 200 : 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', pg ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400' : 'no-store');
  res.end(html);
};
