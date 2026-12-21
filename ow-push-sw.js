/* OneRide alerts service worker (alert1). Shows ride alerts sent to this phone and opens the ride on tap. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = {}; }
  var title = d.title || "OneRide";
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || "", tag: d.tag || "oneride", renotify: true,
    icon: "/mark-oneworld.png", badge: "/mark-oneworld.png", vibrate: [200, 100, 200],
    data: { url: d.url || "/rides" }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "/rides";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if ("focus" in c) { try { c.postMessage({ owAlertOpen: url }); } catch (x) {} return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
