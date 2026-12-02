const CACHE_NAME = 'retail-share-cache-v3';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['./', './index.html']))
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

  if (event.request.method === 'POST' && (url.pathname.endsWith('index.html') || url.pathname.endsWith('/'))) {
    event.respondWith((async () => {
      try {
        const formData = await event.request.formData();
        let file = formData.get('archivo_excel');
        if (!file) {
          for (const [, value] of formData.entries()) {
            if (value instanceof File) {
              file = value;
              break;
            }
          }
        }
        if (file) {
          const cache = await caches.open(CACHE_NAME);
          const buffer = await file.arrayBuffer();
          const headers = new Headers({
            'Content-Type': file.type || 'application/vnd.ms-excel',
            'X-File-Name': encodeURIComponent(file.name || 'reporte_outlook.xls')
          });
          await cache.put('/shared-excel-pending', new Response(buffer, { headers }));
        }
      } catch (err) {
        console.error('Error en SW POST:', err);
      }
      return Response.redirect('./index.html?shared=1', 303);
    })());
    return;
  }

  if (event.request.method === 'GET' && (url.pathname.endsWith('index.html') || url.pathname.endsWith('/'))) {
    event.respondWith(
      caches.match('./index.html').then((cached) => cached || fetch(event.request))
    );
  }
});
