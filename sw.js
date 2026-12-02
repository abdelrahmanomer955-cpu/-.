/* مصحف الحفظ والمراجعة — service worker
   النص والتطبيق: محفوظان كاملان (يعملان بلا نت). الصوت: cache-first بعد تحميله. */
var SHELL = 'mh-shell-v2';
var AUDIO = 'mh-audio';
var SHELL_FILES = ['./', 'index.html', 'app.js', 'quran-data.js', 'timings.js', 'manifest.webmanifest',
                   'icon-192.png', 'icon-512.png', 'maskable-512.png'];

self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(SHELL).then(function (c) { return c.addAll(SHELL_FILES); })
        .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) {
            if (k !== SHELL && k !== AUDIO) return caches.delete(k);
        }));
    }).then(function () { return self.clients.claim(); }));
});
function rangeFromCache(req, hit) {
    var h = req.headers.get('range');
    if (!h) return Promise.resolve(hit);
    var m = /bytes=(\d*)-(\d*)/.exec(h);
    if (!m) return Promise.resolve(hit);
    return hit.blob().then(function (b) {
        var size = b.size, s = m[1] === '' ? 0 : +m[1], e = m[2] === '' ? size - 1 : Math.min(+m[2], size - 1);
        return new Response(b.slice(s, e + 1), { status: 206, statusText: 'Partial Content', headers: {
            'Content-Type': 'audio/mpeg', 'Content-Range': 'bytes ' + s + '-' + e + '/' + size, 'Content-Length': String(e - s + 1) } });
    });
}
self.addEventListener('fetch', function (e) {
    var url = new URL(e.request.url);
    if (url.hostname === 'everyayah.com') {
        e.respondWith(
            caches.open(AUDIO).then(function (c) {
                return c.match(e.request.url).then(function (hit) {
                    if (hit) return hit;
                    // fresh GET without the media stack's Range header -> full 200 we can cache
                    return fetch(e.request.url).then(function (resp) {
                        if (resp && resp.status === 200) c.put(e.request.url, resp.clone());
                        return resp;
                    });
                });
            })
        );
        return;
    }
    if (url.hostname === 'cdn.mp3quran.net') {
        // ملفات سور كاملة كبيرة: من الكاش لو محمّلة، غير كده من النت مباشرة (بدون تحميلها كلها)
        e.respondWith(
            caches.open(AUDIO).then(function (c) {
                return c.match(e.request.url).then(function (hit) {
                    return hit ? rangeFromCache(e.request, hit) : fetch(e.request);
                });
            })
        );
        return;
    }
    if (url.origin === self.location.origin) {
        e.respondWith(
            fetch(e.request).then(function (resp) {
                if (resp && resp.ok && e.request.method === 'GET') {
                    var copy = resp.clone();
                    caches.open(SHELL).then(function (c) { c.put(e.request, copy); });
                }
                return resp;
            }).catch(function () { return caches.match(e.request); })
        );
    }
});
