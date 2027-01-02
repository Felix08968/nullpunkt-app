// Push im Service Worker (SPEC 8.1), über workbox.importScripts in den erzeugten Service Worker geladen.
// Nachrichten kommen aus worker/push.mjs als JSON {title, body, url}. url ist relativ zum Scope der App,
// etwa „wissen/blatt/<id>“. Ein Tipp öffnet die App genau dort, ein offenes Fenster wird wiederverwendet.
/* global self, URL */
self.addEventListener('push', (event) => {
  let data;
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = typeof data.title === 'string' && data.title ? data.title : 'Nullpunkt';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === 'string' ? data.body : '',
      icon: 'icons/icon-192.png',
      lang: 'de',
      tag: typeof data.url === 'string' && data.url ? data.url : undefined,
      data: { url: typeof data.url === 'string' ? data.url : '' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const scope = self.registration.scope;
  let target = scope;
  try {
    const url = new URL((event.notification.data && event.notification.data.url) || '', scope);
    // Nur Ziele innerhalb der App öffnen
    if (url.href.startsWith(scope)) target = url.href;
  } catch {
    target = scope;
  }
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if (client.url.startsWith(scope)) {
          await client.focus();
          if ('navigate' in client) await client.navigate(target);
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
