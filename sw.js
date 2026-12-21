/* La ciudad · Caja — trabajador sin conexión.
   Con internet siempre carga la versión más nueva; sin internet usa la última guardada.
   Los datos NO están aquí: viven en el navegador (localStorage) y este archivo no los toca. */
var CACHE = "caja-v1";
var FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(new Promise(function (resolve) {
    var done = false;
    function fromCache() {
      return caches.match(r, { ignoreSearch: true }).then(function (c) {
        return c || (r.mode === "navigate" ? caches.match("./index.html") : null);
      });
    }
    /* si la red tarda más de 4 s, se usa la copia guardada */
    var timer = setTimeout(function () {
      fromCache().then(function (c) { if (c && !done) { done = true; resolve(c); } });
    }, 4000);
    fetch(r).then(function (n) {
      clearTimeout(timer);
      if (n && n.ok) { var cp = n.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); }); }
      if (!done) { done = true; resolve(n); }
    }).catch(function () {
      clearTimeout(timer);
      fromCache().then(function (c) { if (!done) { done = true; resolve(c || Response.error()); } });
    });
  }));
});
