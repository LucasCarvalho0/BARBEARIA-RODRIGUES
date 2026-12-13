const CACHE_NAME = 'barbearia-rodrigues-v18';
const ASSETS_TO_CACHE = [
  '/',
  '/favicon.svg',
  '/icon-512.png',
  '/icon-192.png',
  '/apple-touch-icon.png',
  '/notification-badge.png',
  '/notification-badge.svg',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  // Never cache API data, mutations, or third-party responses.
  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin || requestUrl.pathname.startsWith('/api/')) {
    return;
  }

  // Always request the current page first so an old cached document cannot
  // keep users on a previous deployment when this hostname is updated.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedHome = await caches.match('/');
        if (cachedHome) return cachedHome;
        return new Response('Sem conexao. Verifique sua internet e tente novamente.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((response) => {
      if (response) return response;
      return fetch(request).catch(() => {
        return new Response('', { status: 503, statusText: 'Offline' });
      });
    })
  );
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : '' };
  }

  const title = typeof payload.title === 'string' ? payload.title : 'Barbearia Rodrigues';
  const url = typeof payload.url === 'string' ? payload.url : '/admin/agendamentos';
  const safeUrl = new URL(url, self.location.origin);
  const options = {
    body: typeof payload.body === 'string' ? payload.body : 'Há um novo aviso no painel administrativo.',
    // Resolve against the app origin so Android/Chrome always fetches the
    // installed app's brand icon instead of falling back to a letter avatar.
    icon: new URL('/icon-512.png', self.location.origin).href,
    badge: '/notification-badge.png',
    tag: typeof payload.notificationId === 'string' ? payload.notificationId : 'barbearia-notification',
    renotify: false,
    requireInteraction: true,
    data: { url: safeUrl.origin === self.location.origin ? safeUrl.pathname + safeUrl.search : '/admin/agendamentos' },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const requestedUrl = event.notification.data && typeof event.notification.data.url === 'string'
    ? event.notification.data.url
    : '/admin/agendamentos';
  const target = new URL(requestedUrl, self.location.origin);
  const targetUrl = target.origin === self.location.origin ? target.href : new URL('/admin/agendamentos', self.location.origin).href;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin !== self.location.origin) continue;
      const navigated = await client.navigate(targetUrl);
      return (navigated || client).focus();
    }
    return self.clients.openWindow(targetUrl);
  })());
});
