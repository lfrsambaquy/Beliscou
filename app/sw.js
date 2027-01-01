// Newest files when the signal is good; the saved copy after 4 seconds or offline. Only this app's own files.
const CACHE = "pesca-rs", FILES = ["./", "app.js", "lib.js", "learn.js", "log.js", "cloud.js", "stage3d.js", "fish3d.js", "bait3d.js", "map.js", "guide.js", "knots.js", "knot3d.js", "work.js", "work3d.js", "rate.js", "hours.js", "hourcard.js", "identify.js", "care.js", "photos.js", "measure.js", "style.css", "ponds.json", "spots.json", "waters.json", "dams.json", "species.json", "baits.json", "rules.json", "weather.json",
  "manifest.json", "icon.png", "vendor/leaflet.js", "vendor/leaflet.css", "vendor/suncalc.js"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("message", e => e.waitUntil(photos()));   // sent by the page once it has loaded
async function photos() {
  const c = await caches.open(CACHE), here = path => new URL(path, self.registration.scope), list = async name => (await c.match(here(name))).json();
  const all = [...(await list("species.json")).map(s => `fish/${s.id}.jpg`), ...(await list("baits.json")).map(b => `bait/${b.id}.webp`)];
  await Promise.allSettled(all.map(async path => { if (!await c.match(here(path))) await c.add(here(path)); }));
}
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  if (/\/(fish|bait)\//.test(e.request.url)) return e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));   // photos do not change
  const net = fetch(e.request).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => caches.match(e.request));
  e.respondWith(Promise.race([net, slow]).then(r => r || net).catch(async err => {
    const hit = await caches.match(e.request);
    if (hit) return hit;
    throw err;
  }));
});
