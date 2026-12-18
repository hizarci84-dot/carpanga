const CACHE_NAME = 'carpanga-shell-v20261218';

const PRECACHE_URLS = [
    './',
    './index.html',
    './css/style.css',
    './js/firebase-config.js',
    './js/i18n.js',
    './js/sound.js',
    './js/game-engine.js',
    './js/tutorial.js',
    './js/db.js',
    './js/keyboard.js',
    './js/app.js',
    './assets/images/carpanga-logo.png',
    './assets/images/carpanga-icon.png',
    './assets/fonts/Roboto-Regular.ttf',
    './assets/fonts/Austral-Sans_Stamp-Regular.ttf'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((k) => k.startsWith('carpanga-shell-') && k !== CACHE_NAME)
                    .map((k) => caches.delete(k))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    let url;
    try {
        url = new URL(req.url);
    } catch (_) {
        return;
    }

    if (url.origin !== self.location.origin) return;
    if (url.pathname.endsWith('/sw.js') || url.pathname === '/sw.js') return;

    if (url.pathname.includes('/assets/')) {
        event.respondWith(
            caches.open(CACHE_NAME).then(async (cache) => {
                const cached = await cache.match(req);
                if (cached) return cached;
                const networkRes = await fetch(req);
                if (networkRes && networkRes.ok && networkRes.type === 'basic') {
                    cache.put(req, networkRes.clone());
                }
                return networkRes;
            })
        );
        return;
    }

    if (req.mode === 'navigate') {
        event.respondWith(
            caches.open(CACHE_NAME).then(async (cache) => {
                const cached = await cache.match('./index.html');
                const networkPromise = fetch('./index.html', { cache: 'no-cache' })
                    .then((networkRes) => {
                        if (networkRes && networkRes.ok && networkRes.type === 'basic') {
                            cache.put('./index.html', networkRes.clone());
                        }
                        return networkRes;
                    })
                    .catch(() => null);

                if (cached) {
                    event.waitUntil(networkPromise);
                    return cached;
                }
                const live = await networkPromise;
                return live || fetch(req);
            })
        );
        return;
    }

    event.respondWith(
        caches.open(CACHE_NAME).then(async (cache) => {
            const cached = await cache.match(req);
            const networkPromise = fetch(req)
                .then((networkRes) => {
                    if (networkRes && networkRes.ok && networkRes.type === 'basic') {
                        cache.put(req, networkRes.clone());
                    }
                    return networkRes;
                })
                .catch(() => null);

            if (cached) {
                event.waitUntil(networkPromise);
                return cached;
            }
            const live = await networkPromise;
            return live || fetch(req);
        })
    );
});
