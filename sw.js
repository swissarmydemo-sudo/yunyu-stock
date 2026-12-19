/* 语之策略 service worker — 网络优先(保证每日数据新鲜) + 缓存兜底(断网可看最后一天)
   v1 2026-12-19: json 也走网络优先 —— 页面里 fetch(...,{cache:'no-store'}) 的数据每日更新,
   若按静态资源缓存优先会把昨天的研判/推荐顶给用户。只有图片走缓存优先。 */
const CACHE = "yunyu-stock-v1";
const CORE = ["./", "manifest.json", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.endsWith("sw.js")) return;
  const isImg = /\.(png|ico|jpg|jpeg|webp|svg)$/.test(url.pathname);
  if (isImg) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
      const cp = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return resp;
    })));
  } else {
    e.respondWith(fetch(e.request, {cache: "no-store"}).then(resp => {
      const cp = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return resp;
    }).catch(() => caches.match(e.request).then(r => r || Response.error())));
  }
});
