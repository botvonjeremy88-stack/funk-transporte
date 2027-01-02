// Zeigt Benachrichtigungen an, auch wenn die App zu ist. Speichert keine Seiten, damit immer der neueste Stand kommt.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response('<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Kein Netz</title><body style="font:1.1rem/1.5 sans-serif;display:grid;place-content:center;min-height:90vh;text-align:center;padding:1rem"><h1>Kein Internet</h1><p>Sobald du wieder Netz hast, geht es weiter.</p><p><button onclick="location.reload()" style="font:inherit;padding:.7rem 1.4rem">Noch einmal versuchen</button></p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.titel || 'Funk Transporte', { body: d.text || '', icon: 'icon-192.png', badge: 'abzeichen.png', lang: 'de', timestamp: d.zeit, data: { art: d.art } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const art = e.notification.data?.art, ziel = art === 'treffen' ? 'treffen' : art === 'probe' ? 'meldungen' : 'live';
  e.waitUntil((async () => {
    const offen = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => new URL(c.url).pathname.startsWith('/app/'));
    if (offen) { offen.postMessage({ zeige: ziel }); return offen.focus(); }
    return self.clients.openWindow('/app/?zeige=' + ziel);
  })());
});
