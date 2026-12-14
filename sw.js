/**
 * 《橡木街角的魔药铺》轻量静态资源离线缓存 Service Worker
 *
 * 策略：
 * - 美术切片与字体（/assets/kit/、/assets/fonts/）：Cache-First，后台静默预热后长期驻留本地磁盘，二次打开秒出图。
 * - HTML / JS / CSS：不拦截（走浏览器默认网络策略），确保每次发版更新即时生效、永不卡旧代码。
 */

const CACHE_NAME = 'oak-apothecary-assets-v2';

function isCacheableStaticAsset(url) {
  return (
    url.pathname.includes('/assets/kit/') ||
    url.pathname.includes('/assets/fonts/')
  );
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('oak-apothecary-assets-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!isCacheableStaticAsset(url)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;

      const resp = await fetch(req, { cache: 'no-cache' });
      if (resp && resp.ok) {
        cache.put(req, resp.clone()).catch(() => {
          /* ignore quota errors */
        });
      }
      return resp;
    }),
  );
});
