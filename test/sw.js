// LeadPilot – service worker len pre push notifikácie (nič necacheuje, aby sa appka vždy načítala čerstvá)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: 'LeadPilot', body: e.data ? e.data.text() : '' }; }
  // otvorené appky sa hneď obnovia (nová rezervácia sa ukáže bez čakania)
  self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => all.forEach(c => c.postMessage('refresh'))).catch(() => {});
  e.waitUntil(self.registration.showNotification(d.title || 'LeadPilot', {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.tag,
    renotify: true,
    silent: false,
    data: { url: d.url || './' },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './', self.registration.scope).href;
  // otvor správnu appku: šéf/tím (./) alebo zákazník (ucet.html?t=…)
  const path = u => { const p = new URL(u).pathname; return p.endsWith('/index.html') ? p.slice(0, -10) : p; };
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (path(c.url) === path(url)) {
        await c.focus();
        if (c.url !== url && 'navigate' in c) { try { await c.navigate(url); return; } catch (err) {} }
        c.postMessage('refresh'); return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
