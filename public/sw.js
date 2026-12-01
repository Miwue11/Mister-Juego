// Service worker de La Liguilla: permite instalar la app y muestra los avisos (Firebase Cloud Messaging).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});

self.addEventListener("push", e => {
  let payload = {};
  try { payload = e.data ? e.data.json() : {}; } catch { payload = { data: { title: "La Liguilla", body: e.data?.text() || "" } }; }
  const m = payload.data || payload.notification || payload;
  e.waitUntil(self.registration.showNotification(m.title || "La Liguilla", {
    body: m.body || "",
    tag: m.tag || undefined,
    icon: "liguilla-oliva-192.png",
    badge: "liguilla-oliva-192.png",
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
