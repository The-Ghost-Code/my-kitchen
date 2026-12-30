const prefix = "kitchen-shelf-" + self.registration.scope + "-",
  version = prefix + "12";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) =>
        c.addAll([
          "./",
          "index.html",
          "style.css",
          "app.js",
          "ideas.png",
          "cookbook.js",
          "ideas.js",
          "discovery.js",
          "library.js",
          "planner.js",
          "portions.js",
          "shopping.js",
          "trips.js",
          "list-schedule.js",
          "guide.js",
          "desserts.png",
          "data.js",
          "import.js",
          "icons.svg",
          "192.png",
          "512.png",
          "meals.png",
          "manifest.webmanifest",
        ]),
      ),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== version)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    e.request.url.startsWith(self.registration.scope)
  )
    e.respondWith(
      caches
        .open(version)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
});
