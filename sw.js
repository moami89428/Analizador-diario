const CACHE_NAME = 'retail-share-cache-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['./', './index.html', './manifest.json']))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Captura cualquier envío POST hacia el origen de la app (evita error 405 en GitHub Pages)
  if (event.request.method === 'POST' && url.origin === self.location.origin) {
    event.respondWith((async () => {
      try {
        const formData = await event.request.formData();
        const file = formData.get('archivo_excel');
        if (file) {
          const cache = await caches.open(CACHE_NAME);
          const headers = new Headers({
            'Content-Type': file.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'X-File-Name': encodeURIComponent(file.name || 'archivo_compartido.xlsx')
          });
          await cache.put('/shared-excel-pending', new Response(file, { headers }));
        }
      } catch (err) {
        console.error('Error procesando POST en SW Retail:', err);
      }
      return Response.redirect('./index.html?shared=1', 303);
    })());
    return;
  }

  // Estrategia primero red con respaldo en caché para asegurar actualizaciones al subir a GitHub
  if (event.request.method === 'GET' && (url.pathname.endsWith('index.html') || url.pathname.endsWith('/'))) {
    event.respondWith(
      fetch(event.request)
        .then((networkRes) => {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
          return networkRes;
        })
        .catch(() => caches.match('./index.html'))
    );
  }
});
