// Service worker de La Liguilla: permite instalar la app, la abre sin red (guarda la carcasa) y muestra
// los avisos (Firebase Cloud Messaging).
const CACHE = "liguilla-carcasa-1";
const MAX_ARCHIVOS = 80;   // archivos guardados como mucho (los de versiones viejas se van quitando)

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

// Quita los archivos más antiguos si hay demasiados (el orden de keys() es el de guardado).
async function recortar(cache) {
  const claves = await cache.keys();
  for (const c of claves.slice(0, Math.max(0, claves.length - MAX_ARCHIVOS))) await cache.delete(c);
}

// Página (index.html): primero la red, para tener siempre la última versión; sin red, la guardada.
async function pagina(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put("./", res.clone());
    return res;
  } catch (err) {
    return (await cache.match("./")) || Promise.reject(err);
  }
}

// Archivos de la build (assets/ llevan el hash en el nombre, nunca cambian): primero lo guardado.
async function archivo(req) {
  const cache = await caches.open(CACHE);
  const guardado = await cache.match(req);
  if (guardado) return guardado;
  const res = await fetch(req);
  if (res.ok) { await cache.put(req, res.clone()); recortar(cache); }
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;              // Firebase y demás van directos
  if (req.mode === "navigate") e.respondWith(pagina(req));
  else if (url.pathname.includes("/assets/")) e.respondWith(archivo(req));
});

self.addEventListener("push", e => {
  let payload = {};
  try { payload = e.data ? e.data.json() : {}; } catch { payload = { data: { title: "La Liguilla", body: e.data?.text() || "" } }; }
  const m = payload.data || payload.notification || payload;
  e.waitUntil(self.registration.showNotification(m.title || "La Liguilla", {
    body: m.body || "",
    tag: m.tag || undefined,
    icon: "liguilla-v4-192.png",
    badge: "liguilla-v4-192.png",
    data: { url: m.url || "" }
  }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = e.notification.data?.url || new URL("./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.startsWith(self.registration.scope)) return c.navigate(url).then(w => (w || c).focus());
    return self.clients.openWindow(url);
  }));
});
