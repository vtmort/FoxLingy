// FoxLingy service worker.
// ВАЖНО: при каждом новом патче меняй номер версии ниже (например, 1.3 -> 1.3.1),
// иначе у Мэй останется старая версия.
const VER = 'foxlingy-1.3.1';
const FILES = ['./', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  // Каждый файл кэшируем отдельно: если один не нашёлся, остальные всё равно сохранятся.
  e.waitUntil(caches.open(VER).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  // Аудио не трогаем: на iPhone кэш и аудио плохо дружат. Браузер сам разберётся.
  if (u.pathname.includes('/audio/')) return;

  // Шрифт Inter: сохраняем при первом заходе, дальше работает без интернета.
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(VER).then(c => c.match(r).then(hit =>
        hit || fetch(r).then(res => { c.put(r, res.clone()); return res; }).catch(() => hit)
      ))
    );
    return;
  }
  if (u.origin !== location.origin) return;

  // Страница и файлы приложения: сначала сеть (чтобы приходили обновления), если нет сети, берём из кэша.
  e.respondWith(
    fetch(r).then(res => {
      const copy = res.clone();
      caches.open(VER).then(c => c.put(r, copy));
      return res;
    }).catch(() => caches.match(r).then(hit => hit || caches.match('./index.html')))
  );
});
