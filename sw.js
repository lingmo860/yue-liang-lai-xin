/* 月亮来信 PWA · Service Worker
   策略：
   - 应用外壳（HTML/CSS/JS/图标/manifest）install 时预缓存，离线可打开抽牌
   - HTML 用 network-first，保证能拿到新版本；离线时回退缓存
   - 牌面图运行时缓存（抽到的牌缓存后离线可见），不在 install 时预缓存全部 78 张
   - 升级时改 VERSION，激活时清理旧缓存 */
const VERSION = "v1";
const SHELL_CACHE = "yueliang-shell-" + VERSION;
const CARD_CACHE = "yueliang-cards-" + VERSION;
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./cards.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== SHELL_CACHE && k !== CARD_CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 牌面图：cache-first，运行时缓存
  if (url.pathname.includes("/assets/cards/")) {
    event.respondWith(
      caches.open(CARD_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // 页面导航：network-first，离线回退外壳
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // 其余静态资源：stale-while-revalidate
  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      const network = fetch(req).then((res) => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => hit);
      return hit || network;
    })
  );
});
