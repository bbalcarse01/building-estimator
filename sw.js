/* Building Estimator service worker: works offline after the first visit.
   App files are precached per version; the export libraries (cdnjs) are precached too; anything else (fonts) is cached
   the first time it loads. Project data is never touched here: it lives in the browser's own storage. */
const VERSION = "2.57.2-1d8a0391", APP = "est-app-" + VERSION, RUNTIME = "est-runtime";
const ASSETS = ["./", "index.html", "manifest.webmanifest", "terms.html", "privacy.html", "icons/icon-192.png", "icons/icon-512.png"], CDN = ["https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js", "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js", "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js", "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js", "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"];
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(APP);
    await c.addAll(ASSETS.map(u => new Request(u, {cache:"reload"})));   // skip the browser's HTTP cache so a new version gets the new files
    await Promise.all(CDN.map(u => fetch(u, {mode:"cors"}).then(r => r.ok && c.put(u, r)).catch(() => {})));
  })());
});
self.addEventListener("message", e => { if(e.data === "skip") self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for(const k of await caches.keys()) if(k.startsWith("est-app-") && k !== APP) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  const req = e.request; if(req.method !== "GET") return;
  if(new URL(req.url).pathname.endsWith("/version.json")) return;   // update checks always ask the server
  e.respondWith((async () => {
    const hit = await caches.match(req, {ignoreSearch: req.mode === "navigate"});
    if(hit) return hit;
    try {
      const res = await fetch(req);
      if(res && (res.ok || res.type === "opaque")){ const c = await caches.open(RUNTIME); c.put(req, res.clone()); }
      return res;
    } catch(err){
      if(req.mode === "navigate") return caches.match("index.html");
      throw err;
    }
  })());
});
