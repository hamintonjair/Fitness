const CACHE_NAME = 'fitness-cache-v4';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/pwa-icon.png',
  '/pwa-screenshot-narrow.png',
  '/pwa-screenshot-wide.png',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Solo interceptar peticiones GET
  if (event.request.method !== 'GET') {
    return;
  }

  const requestUrl = event.request.url;
  
  // Detectar si es un asset local o una imagen de ejercicios en Supabase Storage
  const isSupabaseImage = requestUrl.includes('supabase.co/storage/v1/object/public/Ejercicios/');
  const isOwnOrigin = requestUrl.startsWith(self.location.origin);
  
  if (isOwnOrigin || isSupabaseImage) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        
        return fetch(event.request).then((response) => {
          // Guardar en caché si es una petición exitosa o una respuesta opaca de CORS exitosa
          if (!response || (response.status !== 200 && response.status !== 0)) {
            return response;
          }
          
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          
          return response;
        }).catch((err) => {
          // Si falla la red y es una imagen, devolvemos un marcador de posición SVG bien diseñado
          if (isSupabaseImage || requestUrl.match(/\.(jpg|jpeg|png|gif|svg)$/i)) {
            return new Response(
              `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%" height="100%">
                <rect width="100%" height="100%" fill="#121214"/>
                <rect x="8" y="8" width="384" height="284" rx="16" fill="#18181b" stroke="#27272a" stroke-width="2"/>
                
                <!-- Icono de pesa offline minimalista -->
                <g transform="translate(140, 95)" stroke="#a1a1aa" stroke-width="8" stroke-linecap="round" fill="none">
                  <!-- Mancuerna -->
                  <path d="M10 25 H110" />
                  <path d="M25 5 V45" />
                  <path d="M35 15 V35" />
                  <path d="M95 5 V45" />
                  <path d="M85 15 V35" stroke-width="8" />
                </g>
                
                <!-- Circulito naranja de modo offline -->
                <circle cx="200" cy="155" r="4" fill="#f59e0b" class="animate-pulse" />
                
                <text x="50%" y="200" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="14" fill="#a1a1aa" letter-spacing="1">MODO OFFLINE</text>
                <text x="50%" y="225" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="500" font-size="11" fill="#71717a">Imagen no cargada previamente</text>
                <text x="50%" y="242" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#f59e0b" opacity="0.8">Se mostrará al recuperar internet</text>
              </svg>`,
              { headers: { 'Content-Type': 'image/svg+xml' } }
            );
          }
          throw err;
        });
      })
    );
  }
});
