/* まなびのもり Service Worker（cache-first・一度ひらけば電波がなくても動く）
 * 中身を変えたら CACHE の番号を上げる（v1 → v2）。端末の中身が新しい版に入れ替わる。
 * キャラ画像は すうじアプリと共用（../assets/img/）。 */
var CACHE = 'manabi-v3';
var ASSETS = [
  './',
  'index.html',
  'app.css',
  'app.js',
  'manifest.webmanifest',
  'data/common.js',
  'data/math.js',
  'data/english.js',
  'data/kanji.js',
  'data/kokugo.js',
  'img/apple-touch-icon.png',
  'img/favicon-32.png',
  'img/icon-192.png',
  'img/icon-512.png',
  '../assets/img/ch-zou.png',
  '../assets/img/ch-usagi.png',
  '../assets/img/ch-kapibara.png',
  '../assets/img/ch-kirin.png',
  '../assets/img/ch-panda.png',
  '../assets/img/ch-beaver.png',
  '../assets/img/ch-kozou.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        // 自分（manabi-）の古い版だけ消す。すうじアプリのキャッシュ（suuji-）には触らない
        return Promise.all(keys.filter(function (k) { return k.indexOf('manabi-') === 0 && k !== CACHE; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

// キャッシュに無いものは取りに行き、取れたら入れておく。
// （すうじアプリの Service Worker が更新されると、同じサイトのキャッシュがまとめて消えることがあるため、
//   次に電波があるときに自動で入れ直せるようにしている）
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (r) {
      if (r) return r;
      return fetch(e.request).then(function (res) {
        if (res && res.ok && new URL(e.request.url).origin === self.location.origin) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      });
    })
  );
});
