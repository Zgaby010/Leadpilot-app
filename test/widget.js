/* LeadPilot – rezervačná bublina na web klienta.
   Vloženie (jeden riadok pred </body>):
   <script src="https://zgaby010.github.io/Leadpilot-app/test/widget.js" data-b="ID_FIRMY" async></script>
   Voliteľné: data-text="Objednať sa", data-position="left", data-color="#c8a24a", data-hint="0" (bez bublinky s textom) */
(function () {
  if (window.__lpWidget) return; window.__lpWidget = 1;
  var s = document.currentScript || document.querySelector('script[src*="widget.js"][data-b]');
  if (!s) return;
  var BIZ = parseInt(s.getAttribute('data-b') || '', 10); if (!BIZ) return;
  var BASE = new URL('.', s.src).href;
  var SB = 'https://dwthyhgwpcqrsyrshini.supabase.co', KEY = 'sb_publishable_t9AN0UpH2InYXzwVEu0jmw_9C14DZm4';
  var LEFT = s.getAttribute('data-position') === 'left';
  var color = s.getAttribute('data-color') || '#c8a24a';
  var label = s.getAttribute('data-text') || 'Rezervovať termín';
  var hintOn = s.getAttribute('data-hint') !== '0';
  var info = null;

  var host = document.createElement('div');
  host.style.cssText = 'position:fixed;z-index:2147483000;inset:auto;';
  var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
  var side = LEFT ? 'left' : 'right';
  root.innerHTML = '<style>' +
    ':host{all:initial}' +
    '*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.fab{position:fixed;' + side + ':20px;bottom:20px;display:flex;align-items:center;gap:10px;border:0;border-radius:999px;padding:14px 20px 14px 16px;background:var(--c);color:var(--ci);font-size:16px;font-weight:700;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.28),0 2px 6px rgba(0,0,0,.18);transition:transform .2s,opacity .2s;-webkit-tap-highlight-color:transparent}' +
    '.fab:hover{transform:translateY(-2px)}.fab svg{width:22px;height:22px;flex:none}' +
    '.fab .x{display:none}.open .fab .x{display:block}.open .fab .i,.open .fab .t{display:none}.open .fab{padding:14px}' +
    '.hint{position:fixed;' + side + ':20px;bottom:84px;max-width:240px;background:#fff;color:#1a1a1a;border-radius:16px;padding:12px 34px 12px 14px;font-size:14px;line-height:1.35;box-shadow:0 10px 30px rgba(0,0,0,.2);opacity:0;transform:translateY(8px);transition:.3s;pointer-events:none}' +
    '.hint.on{opacity:1;transform:none;pointer-events:auto;cursor:pointer}.hint b{display:block;margin-bottom:2px}' +
    '.hint button{position:absolute;top:6px;right:6px;border:0;background:none;font-size:16px;color:#888;cursor:pointer;padding:4px 8px}' +
    '.panel{position:fixed;' + side + ':20px;bottom:88px;width:400px;height:min(680px,calc(100vh - 120px));border-radius:22px;overflow:hidden;background:#0f0e0c;box-shadow:0 24px 70px rgba(0,0,0,.4);opacity:0;transform:translateY(16px) scale(.98);transform-origin:bottom ' + side + ';transition:.25s;pointer-events:none;visibility:hidden}' +
    '.open .panel{opacity:1;transform:none;pointer-events:auto;visibility:visible}' +
    '.panel iframe{width:100%;height:100%;border:0;display:block}' +
    '@media (max-width:600px){.panel{inset:0;width:100%;height:100%;border-radius:0}.open .fab{display:none}.hint{' + side + ':16px;bottom:80px}.fab{' + side + ':16px;bottom:16px}}' +
    '</style>' +
    '<div class="w"><div class="hint" role="button"><button aria-label="Zavrieť">×</button><b class="h1"></b><span class="h2"></span></div>' +
    '<div class="panel" role="dialog" aria-label="Rezervácia"></div>' +
    '<button class="fab" type="button" aria-label="' + label + '">' +
    '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18M8 15l2.5 2.5L16 13"/></svg>' +
    '<span class="t">' + label + '</span>' +
    '<svg class="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';

  var $ = function (q) { return root.querySelector(q); };
  var w = $('.w'), panel = $('.panel'), fab = $('.fab'), hint = $('.hint'), frame = null, overflow = '';
  function ink(hex) { var m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || ''); if (!m) return '#111'; var l = (parseInt(m[1], 16) * 299 + parseInt(m[2], 16) * 587 + parseInt(m[3], 16) * 114) / 1000; return l > 150 ? '#16130e' : '#fff'; }
  function paint() { w.style.setProperty('--c', color); w.style.setProperty('--ci', ink(color)); }
  paint();

  function open() {
    hideHint(true);
    if (!frame) { frame = document.createElement('iframe'); frame.src = BASE + 'chat.html?b=' + BIZ + '&embed=1'; frame.title = 'Rezervácia'; frame.allow = 'clipboard-write'; panel.appendChild(frame); }
    w.classList.add('open');
    if (window.matchMedia('(max-width:600px)').matches) { overflow = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; }
  }
  function close() { w.classList.remove('open'); document.documentElement.style.overflow = overflow; }
  fab.addEventListener('click', function () { w.classList.contains('open') ? close() : open(); });
  window.addEventListener('message', function (e) { if (frame && e.source === frame.contentWindow && e.data && e.data.lp === 'close') close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  var HK = 'lp-widget-hint-' + BIZ;
  function hideHint(remember) { hint.classList.remove('on'); if (remember) try { sessionStorage.setItem(HK, '1'); } catch (e) {} }
  hint.querySelector('button').addEventListener('click', function (e) { e.stopPropagation(); hideHint(true); });
  hint.addEventListener('click', open);

  function boot() {
    document.body.appendChild(host);
    fetch(SB + '/rest/v1/rpc/lp_public_info', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_business: BIZ }) })
      .then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.name) return; info = d;
        if (!s.getAttribute('data-color') && d.brand_color) { color = d.brand_color; paint(); }
        var det = d.business_type === 'detailing', ty = /tyk/i.test(d.tone || '');
        if (!s.getAttribute('data-text')) { label = det ? 'Objednať auto' : 'Rezervovať termín'; $('.t').textContent = label; fab.setAttribute('aria-label', label); }
        $('.h1').textContent = (det ? '🚗 ' : '💈 ') + (ty ? 'Voľný termín? Rezervuj si ho online' : 'Rezervujte si termín online');
        $('.h2').textContent = (ty ? 'Za pár ťuknutí, aj v noci.' : 'Za pár ťuknutí, kedykoľvek – aj v noci.');
        var seen = false; try { seen = !!sessionStorage.getItem(HK); } catch (e) {}
        if (hintOn && !seen) setTimeout(function () { if (!w.classList.contains('open')) hint.classList.add('on'); }, 4000);
      }).catch(function () {});
  }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
  window.LeadPilot = { open: open, close: close };
})();
