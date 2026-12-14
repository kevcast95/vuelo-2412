/* Vuelo 24·12 · service worker
   Sube VERSION cada vez que publiques cambios para que el celular descargue la versión nueva. */
const VERSION = "v1";
const SHELL = `shell-${VERSION}`;
const RUNTIME = "runtime"; // fuentes de Google y Fontshare

const FILES = [
  "./", "index.html", "manifest.webmanifest",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  "vendor/gsap.min.js", "vendor/MotionPathPlugin.min.js", "vendor/SplitText.min.js",
  "vendor/ScrambleTextPlugin.min.js", "vendor/Draggable.min.js", "vendor/InertiaPlugin.min.js",
  "vendor/qrcode.js", "vendor/jsQR.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("shell-") && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // La página: primero la red (para recibir cambios), si no hay conexión, la copia guardada.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req)
      .then(res => { const copy = res.clone(); caches.open(SHELL).then(c => c.put("index.html", copy)); return res; })
      .catch(() => caches.match("index.html")));
    return;
  }

  // Archivos propios: primero la copia guardada.
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req)));
    return;
  }

  // Fuentes: se guardan la primera vez que se cargan.
  if (/fonts\.(googleapis|gstatic)\.com|fontshare\.com/.test(url.hostname)) {
    e.respondWith(caches.open(RUNTIME).then(c => c.match(req).then(hit => hit ||
      fetch(req).then(res => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }))));
  }
});
