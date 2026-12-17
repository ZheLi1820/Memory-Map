"use strict";

// The cache contains only the public application files. Journal entries stay in IndexedDB.
const prefix = "memory-map:" + self.registration.scope + ":";
const cacheName = prefix + "8";
const icons = [
  "audio",
  "back",
  "calendar",
  "check",
  "chevron",
  "close",
  "collapse",
  "collection",
  "delete",
  "edit",
  "emotion",
  "expand",
  "filter",
  "inspiration",
  "location",
  "lock",
  "map",
  "minus",
  "more",
  "mute",
  "pause",
  "people",
  "photo",
  "play",
  "plus",
  "profile",
  "search",
  "sound",
  "timeline",
  "undo",
  "video",
];
const files = [
  "./",
  "index.html",
  "style.css",
  "assets/masks.css",
  "journal.js",
  "atlas.js",
  "script.js",
  "views.js",
  "social.js",
  "keepsakes.js",
  ...["countries", "cities", "boroughs", "streets", "metroLand", "hudsonStreets", "eastRiverStreets", "nycDetails", "sample"].map(
    (n) => "assets/" + n + ".js",
  ),
  ...icons.map((n) => "assets/icons/" + n + ".png"),
  ...["01", "02", "03"].map((n) => "assets/masks/watercolor-mask-" + n + ".png"),
  "assets/masks/soft-halo.png",
  "assets/masks/milestone-glint.png",
  "assets/textures/paper-grain-dark.png",
  "assets/textures/ink-grain-light.png",
  "assets/fonts/SourceSans3-Regular.woff2",
  "assets/fonts/SourceSans3-Bold.woff2",
];
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(file => new Request(new URL(file, self.registration.scope), { cache: "reload" })));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
 // Only application assets enter this cache. User data stays in IndexedDB.
const publicFiles = new Set(files.map(file => new URL(file, self.registration.scope).href));
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  url.search = "";
  if (event.request.method !== "GET" || !publicFiles.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    let response;
    try {
      response = await fetch(event.request, { cache: "no-cache" });
    } catch (error) {
      const saved = await cache.match(url.href);
      if (saved) return saved;
      throw error;
    }
    if (response.ok && response.status === 200) await cache.put(url.href, response.clone());
    return response;
  })());
});
