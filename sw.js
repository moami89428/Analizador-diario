const CACHE_NAME = 'retail-share-cache-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Intercepta el envío POST cuando se comparte un archivo desde Android
  if (event.request.method === 'POST' && (url.pathname.endsWith('index.html') || url.pathname.endsWith('/'))) {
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
        console.error('Error procesando archivo compartido en SW:', err);
      }
      return Response.redirect('./index.html?shared=1', 303);
    })());
    return;
  }
});
