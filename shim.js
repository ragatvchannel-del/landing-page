/* Connects the Studio to Supabase (database, login, file storage). */
(function () {
  var C = window.APP_CONFIG || {}, MODE = window.MODE || 'public';
  var URL_ = (C.SUPABASE_URL || '').replace(/\/$/, ''), KEY = C.SUPABASE_ANON_KEY || '';
  var configured = URL_ && KEY && !/YOUR_/.test(URL_ + KEY);
  var sb = null, session = null, SUB = null, readyRes;
  var ready = new Promise(function (r) { readyRes = r; });
  if (MODE === 'admin') { try { window.PUBLIC_BASE = new URL('../', location.href).href.split('#')[0].split('?')[0]; } catch (e) {} }

  function hdr() { var h = { apikey: KEY, 'Content-Type': 'application/json' }; if (session && session.access_token) h.Authorization = 'Bearer ' + session.access_token; return h; }
  function rest(p, o) { o = o || {}; return fetch(URL_ + '/rest/v1/' + p, Object.assign({}, o, { headers: Object.assign(hdr(), o.headers || {}) })); }
  async function fail(r) { var m = ''; try { m = await r.text(); } catch (e) {} throw { code: (r.status === 401 || r.status === 403) ? 'not_granted' : 'unavailable', message: m || ('HTTP ' + r.status) }; }

  async function run() {
    if (!SUB) return;
    try {
      var rows;
      if (MODE === 'admin') {
        var r = await rest('pages?select=slug,data,expires_at,license_type&order=updated_at.desc'); if (!r.ok) await fail(r); rows = await r.json();
      } else {
        var s = decodeURIComponent(location.hash.slice(1));
        if (!s) { SUB.next({ docs: [] }); return; }
        var r2 = await fetch(URL_ + '/rest/v1/pages?slug=eq.' + encodeURIComponent(s) + '&select=slug,data', { headers: { apikey: KEY } });
        if (!r2.ok) await fail(r2); rows = await r2.json();
      }
      SUB.next({ docs: rows.map(function (x) { var d = Object.assign({}, x.data, (MODE === 'admin') ? { licExpires: x.expires_at, licType: x.license_type } : {}); return { id: x.slug, data: function () { return d; } }; }) });
    } catch (e) { if (SUB && SUB.err) SUB.err(e); }
  }

  function docApi(id) {
    return {
      async set(d) {
        d = Object.assign({}, d); delete d.licExpires; delete d.licType;
        var r = await rest('pages?on_conflict=slug', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ slug: id, data: d, updated_at: new Date().toISOString() }) });
        if (!r.ok) await fail(r); run();
      },
      async update(p) {
        var r = await rest('pages?slug=eq.' + encodeURIComponent(id) + '&select=data'); if (!r.ok) await fail(r);
        var a = await r.json(); var cur = (a[0] && a[0].data) || {}; delete cur.licExpires; delete cur.licType;
        await this.set(Object.assign({}, cur, p));
      },
      async delete() {
        var r = await rest('pages?slug=eq.' + encodeURIComponent(id), { method: 'DELETE' }); if (!r.ok) await fail(r); run();
      }
    };
  }

  var EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'video/mp4': 'mp4', 'video/webm': 'webm' };
  var assetApi = {
    async upload(blob) {
      var ext = EXT[blob.type] || 'bin';
      var path = (self.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)) + '.' + ext;
      var res = await sb.storage.from('media').upload(path, blob, { contentType: blob.type || 'application/octet-stream', upsert: false });
      if (res.error) throw { code: /size|large|exceed|payload/i.test(res.error.message || '') ? 'too_large' : 'upload_error', message: res.error.message };
      var u = sb.storage.from('media').getPublicUrl(path);
      return { id: path, url: u.data.publicUrl, sizeBytes: blob.size, contentType: blob.type };
    }
  };

  window.waHit = function (slug) {
    if (MODE !== 'public' || !slug || !configured) return;
    try { var k = 'wa_' + slug; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {}
    try {
      fetch(URL_ + '/rest/v1/rpc/inc_wa', { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: slug }) }).catch(function () {});
    } catch (e) {}
  };

  function overlay(html) {
    var o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;background:#0f1218;color:#fff;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif';
    o.innerHTML = '<div style="width:100%;max-width:360px">' + html + '</div>';
    document.body.appendChild(o); return o;
  }
  var IN = 'width:100%;padding:11px;margin:6px 0;border-radius:8px;border:1px solid #444;background:#1b2029;color:#fff;font-size:15px;box-sizing:border-box';
  var BT = 'width:100%;padding:12px;margin-top:8px;border:0;border-radius:8px;background:#0f766e;color:#fff;font-size:15px;cursor:pointer';

  function addLogout() {
    var b = document.createElement('button'); b.textContent = 'Logout';
    b.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:90;padding:6px 12px;border-radius:8px;border:1px solid #888;background:#fff;color:#111;font-size:12px;cursor:pointer';
    b.onclick = async function () { await sb.auth.signOut(); location.reload(); };
    document.body.appendChild(b);
  }

  function showLogin() {
    var o = overlay('<h2 style="margin:0 0 8px">Studio login</h2><input id="lgE" type="email" placeholder="Email" style="' + IN + '"><input id="lgP" type="password" placeholder="Password" style="' + IN + '"><button id="lgB" style="' + BT + '">Login</button><div id="lgM" style="color:#f5a3a3;margin-top:8px;font-size:13px"></div>');
    var go = async function () {
      var m = o.querySelector('#lgM'); m.textContent = 'Signing in…';
      var res = await sb.auth.signInWithPassword({ email: o.querySelector('#lgE').value.trim(), password: o.querySelector('#lgP').value });
      if (res.error) { m.textContent = res.error.message; return; }
      session = res.data.session; o.remove(); addLogout(); await checkOwner(); readyRes();
    };
    o.querySelector('#lgB').onclick = go;
    o.querySelector('#lgP').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }

  async function checkOwner() {
    try { var r = await rest('rpc/is_owner', { method: 'POST', body: '{}' }); window.IS_OWNER = r.ok && (await r.json()) === true; } catch (e) { window.IS_OWNER = false; }
  }
  window.licApi = {
    async activate(slug, key) { var r = await rest('rpc/activate_key', { method: 'POST', body: JSON.stringify({ p_slug: slug, p_key: String(key).trim().toUpperCase() }) }); if (!r.ok) await fail(r); var j = await r.json(); run(); return j; },
    async generate(type, count, note) { var r = await rest('rpc/generate_keys', { method: 'POST', body: JSON.stringify({ p_type: type, p_count: count, p_note: note || '' }) }); if (!r.ok) await fail(r); return r.json(); },
    async list() { var r = await rest('license_keys?select=*&order=created_at.desc&limit=300'); if (!r.ok) await fail(r); return r.json(); },
    async remove(key) { var r = await rest('license_keys?key=eq.' + encodeURIComponent(key) + '&status=eq.unused', { method: 'DELETE' }); if (!r.ok) await fail(r); }
  };

  async function boot() {
    if (!configured) {
      overlay('<h2>Setup needed</h2><div>Open <b>config.js</b> and paste your Supabase URL and anon key, then upload the website again.</div>');
      return; // never resolves: app stays idle
    }
    if (MODE === 'admin') {
      if (!window.supabase) { overlay('<h2>Could not load</h2><div>Check your internet connection and reload.</div>'); return; }
      sb = window.supabase.createClient(URL_, KEY);
      var g = await sb.auth.getSession();
      if (g.data && g.data.session) { session = g.data.session; addLogout(); await checkOwner(); readyRes(); }
      else showLogin();
      sb.auth.onAuthStateChange(function (ev, s) { if (s) session = s; });
    } else { readyRes(); }
  }

  window.claude = {
    use: async function (n) {
      await ready;
      if (n === 'user') return { canEdit: async function () { return MODE === 'admin' && !!session; }, isOwner: async function () { return MODE === 'admin' && !!session; } };
      if (n === 'db') return { collection: function () { return { doc: docApi, onSnapshot: function (next, err) {
        SUB = { next: next, err: err }; run();
        if (MODE === 'admin') setInterval(function () { var ae = document.activeElement; if (!location.hash && !(ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) run(); }, 30000);
        else addEventListener('hashchange', run);
        return function () {};
      } }; } };
      if (n === 'assets') return (MODE === 'admin' && session) ? assetApi : null;
      if (n === 'downloads') return { save: async function (o) {
        var b = (o.data instanceof Blob) ? o.data : new Blob([o.data], { type: 'text/html' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = o.filename;
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        return { status: 'saved' };
      } };
      return null; // AI (sample) is not available in this version
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
