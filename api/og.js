// Link preview picture: the page's own image, complete (not cropped), as a small 1200 x 630 JPEG.
const sharp = require('sharp');
const { findPage, shareImage } = require('./_lib');

module.exports = async (req, res) => {
  try {
    const pg = await findPage(String([].concat(req.query.slug || '')[0])), src = pg && shareImage(pg.data || {});
    if (!src) { res.statusCode = 404; res.setHeader('Cache-Control', 'no-store'); return res.end('No image'); }
    const r = await fetch(src, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('Image ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer()), W = 1200, H = 630;
    const front = await sharp(buf).rotate().resize(W, H, { fit: 'inside' }).png().toBuffer();
    // a soft blurred copy fills the empty sides
    const out = await sharp(buf).rotate().flatten({ background: '#ffffff' }).resize(W, H, { fit: 'cover' }).blur(30).composite([{ input: front, gravity: 'centre' }]).jpeg({ quality: 78 }).toBuffer();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=2592000');
    res.end(out);
  } catch (e) { console.error(e); res.statusCode = 502; res.setHeader('Cache-Control', 'no-store'); res.end('Image not available'); }
};
