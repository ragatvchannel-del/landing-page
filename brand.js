/* RAGA TV branded login screen, shared by Super Admin, Reseller and Admin panels. */
(function () {
  var base = (document.currentScript && document.currentScript.src) || location.href;
  var LOGO = new URL('assets/ragatv-logo.jpg', base).href;
  var WORDS = ['Digital Marketing', 'Branding', 'Bulk Message', 'Website Development'];
  var CSS = '.bl{position:fixed;inset:0;z-index:9999;background:#000;color:#fff;overflow:auto;display:flex;flex-direction:column;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}'
    + '.bl *{box-sizing:border-box}.bl img{max-width:100%}'
    + '.bl-in{width:100%;max-width:min(1400px,92vw);margin:auto;padding:clamp(16px,3vh,40px) clamp(14px,2.5vw,32px)}'
    + '.bl-logo{display:block;width:100%;max-height:min(46vh,760px);object-fit:contain;object-position:left center;border-radius:18px}'
    + '.bl-top{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(20px,4vw,56px);align-items:center}'
    + '.bl-form{width:100%;max-width:clamp(340px,26vw,520px);margin:clamp(22px,4vh,48px) auto 0;background:#0b0f14;border:2px solid #17bfd3;border-radius:16px;padding:20px}'
    + '.bl-form h2{margin:0 0 10px;font-size:20px;color:#fff}'
    + '.bl-form input{display:block;width:100%;margin:8px 0;padding:12px;border-radius:10px;border:1px solid #2a3340;background:#11161d;color:#fff;font:inherit;font-size:15px}'
    + '.bl-form input:focus{outline:none;border-color:#17bfd3}'
    + '.bl-form button{display:block;width:100%;margin-top:10px;padding:12px;border:0;border-radius:10px;background:#ffde00;color:#000;font:inherit;font-size:16px;font-weight:700;cursor:pointer}'
    + '.bl-form button.g{background:transparent;color:#fff;border:1px solid #3a4452;font-weight:400}'
    + '.bl-msg{color:#f5a3a3;margin-top:8px;font-size:13px;min-height:18px}'
    + '.bl-side{text-align:left}'
    + '.bl-name{font-size:clamp(46px,6.5vw,128px);font-weight:900;line-height:1;letter-spacing:2px;margin:0}'
    + '.bl-name .bl-y{color:#ffde00}.bl-name .bl-c{color:#17bfd3;margin-left:.18em}'
    + '.bl-brand{margin-top:12px;font-size:clamp(20px,2.2vw,40px);font-weight:800;color:#7dc900}'
    + '.bl-type{margin-top:14px;font-size:clamp(17px,1.2vw,24px);font-weight:800;letter-spacing:.6px;min-height:26px;text-shadow:0 0 14px rgba(23,191,211,.35)}'
    + '.bl-type i{display:inline-block;width:1.35em;height:1.35em;margin-right:8px;vertical-align:-.3em;filter:drop-shadow(0 0 6px rgba(23,191,211,.45))}.bl-type i svg{display:block;width:100%;height:100%}.bl-play{animation:blp 1.6s ease-in-out infinite}@keyframes blp{50%{opacity:.35}}'
    + '.bl-type span{background:linear-gradient(90deg,#ffde00,#7dc900 55%,#17bfd3);-webkit-background-clip:text;background-clip:text;color:transparent}'
    + '.bl-type b{display:inline-block;width:2px;height:1.1em;background:#17bfd3;margin-left:2px;vertical-align:-3px;animation:blc 1s steps(1) infinite}'
    + '@keyframes blc{50%{opacity:0}}'
    + '@media(max-width:760px){.bl-top{grid-template-columns:1fr;gap:16px}.bl-logo{object-position:center}.bl-side{text-align:center}.bl-form{margin-top:22px}}';
  var timer = null;
  function css() {
    if (document.getElementById('bl-css')) return;
    var s = document.createElement('style'); s.id = 'bl-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function type(el) {
    clearTimeout(timer);
    var w = 0, i = 0, del = false;
    (function step() {
      if (!document.body.contains(el)) return;
      var t = WORDS[w];
      i += del ? -1 : 1;
      el.firstChild.nodeValue = t.slice(0, i);
      var d = del ? 35 : 75;
      if (!del && i >= t.length) { del = true; d = 1600; }
      else if (del && i <= 0) { del = false; w = (w + 1) % WORDS.length; d = 300; }
      timer = setTimeout(step, d);
    })();
  }
  // Puts the branded login screen into `host` (an element; created fixed full-screen) with `formHtml` inside the login box.
  window.brandScreen = function (host, title, formHtml) {
    css();
    host.innerHTML = '<div class="bl"><div class="bl-in"><div class="bl-top"><img class="bl-logo" src="' + LOGO + '" alt="RAGA TV — Your brand, our screen, infinite reach">'
      + '<div class="bl-side"><h1 class="bl-name"><span class="bl-y">RAGA</span><span class="bl-c">TV</span></h1>'
      + '<div class="bl-brand">Digital Marketing</div>'
      + '<div class="bl-type"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2.5 12 7l4.5-4" fill="none" stroke="#17bfd3" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="2.5" r="1.4" fill="#17bfd3"/><circle cx="16.5" cy="3" r="1.4" fill="#17bfd3"/><rect x="2" y="7" width="20" height="14" rx="4" fill="#7dc900"/><rect x="4.6" y="9.6" width="14.8" height="8.8" rx="2" fill="#ffde00"/><path class="bl-play" d="M10.4 11.6v4.8l4.2-2.4z" fill="#17bfd3"/></svg></i><span> </span><b></b></div></div></div>'
      + '<div class="bl-form"><h2>' + title + '</h2>' + formHtml + '</div></div></div>';
    type(host.querySelector('.bl-type span'));
    return host;
  };
})();
