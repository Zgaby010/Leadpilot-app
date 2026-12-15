// Automatická aktualizácia appiek (appka šéfa, appka zákazníka, Vedúci).
// Pri otvorení a pri návrate appky na obrazovku sa pozrie do version.json.
// Ak vyšla nová verzia, appka sa sama obnoví – len keď sa práve nepíše do formulára.
(function () {
  var meta = document.querySelector('meta[name="lp-version"]');
  var mine = meta ? meta.content : '';
  var src = document.currentScript ? document.currentScript.src : location.href;
  var url = new URL('version.json', src).href;
  var busy = false;
  function typing() {
    var a = document.activeElement;
    return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'button' && a.type !== 'submit';
  }
  function check() {
    if (busy || !mine || document.visibilityState !== 'visible') return;
    busy = true;
    fetch(url + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      busy = false;
      if (!j || !j.v || j.v === mine || typing()) return;
      var key = 'lp-upd-' + j.v;
      try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (e) {}
      var u = new URL(location.href);
      u.searchParams.set('_v', j.v);
      location.replace(u.href);
    }).catch(function () { busy = false; });
  }
  document.addEventListener('visibilitychange', check);
  addEventListener('pageshow', check);
  setTimeout(check, 3000);
  setInterval(check, 15 * 60 * 1000);
})();
