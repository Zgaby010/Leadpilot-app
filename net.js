// LeadPilot – poistky spojenia pre stránky zákazníkov (appka, chat, účet).
// 1) každá požiadavka má časový limit, takže sa stránka nikdy „nezasekne“ v nekonečnom čakaní
// 2) čítanie údajov (nie rezervácia ani zmena) sa pri výpadku zopakuje ešte 2×
// 3) pri strate internetu sa ukáže pás „Bez internetu“ a po pripojení zmizne
(function () {
  if (window.__lpNet) return; window.__lpNet = true;
  var orig = window.fetch.bind(window);
  // len čítacie volania – bezpečné zopakovať
  var READ = /\/rpc\/(lp_public_info|lp_public_busy|lp_public_can_book|lp_rest_public_info|lp_rest_slots|lp_rest_tables_free|lp_rest_guest)(\?|$)/;
  var SLOW = /n8n\.cloud|\/webhook\//; // AI odpoveď môže chvíľu trvať
  function once(u, o, ms) {
    o = o || {};
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms);
    if (o.signal) o.signal.addEventListener('abort', function () { c.abort(); });
    return orig(u, Object.assign({}, o, { signal: c.signal })).finally(function () { clearTimeout(t); });
  }
  window.fetch = function (u, o) {
    var url = String(u && u.url || u), ms = SLOW.test(url) ? 60000 : 15000, tries = READ.test(url) ? 3 : 1;
    var i = 0;
    function go() {
      return once(u, o, ms).then(function (r) {
        if (r.status >= 500 && ++i < tries) return wait(i).then(go);
        return r;
      }, function (e) {
        if (++i < tries) return wait(i).then(go);
        throw e;
      });
    }
    return go();
  };
  function wait(i) { return new Promise(function (r) { setTimeout(r, 800 * i); }); }

  function bar(show) {
    var el = document.getElementById('lp-net');
    if (!el) {
      if (!show) return;
      el = document.createElement('div'); el.id = 'lp-net'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483646;background:#b42318;color:#fff;padding:9px 14px;border-radius:12px;font:700 14px/1.3 system-ui,sans-serif;box-shadow:0 8px 24px -10px rgba(0,0,0,.4);max-width:calc(100vw - 24px)';
      document.body.appendChild(el);
    }
    if (show) { el.style.background = '#b42318'; el.textContent = 'Bez internetu – po pripojení to bude fungovať ďalej'; el.hidden = false; }
    else { el.style.background = '#1f7a4d'; el.textContent = 'Pripojené ✓'; setTimeout(function () { el.hidden = true; }, 1500); }
  }
  addEventListener('offline', function () { bar(true); });
  addEventListener('online', function () { bar(false); });
})();
