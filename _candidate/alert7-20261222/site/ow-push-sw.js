/* One World alerts service worker (alert1; alert7, 22 Dec 2026). Shows alerts sent to this browser and opens the right page on tap.
   alert7: while One World is open and on screen, the page's own card shows the alert, so no second notification.
   Respects the member's mute and vibration choices. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = {}; }
  var ua = self.navigator.userAgent || "", apple = /iPhone|iPad|Macintosh/.test(ua) && !/Chrome|Firefox|Edg/.test(ua);
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    var open = list.filter(function (c) { return c.visibilityState === "visible"; })[0];
    /* Safari stops delivering to a site that receives an alert without showing it, so there it is always shown. */
    if (open && !apple && d.kind) { open.postMessage({ owAlertIn: d }); return; }
    var o = { body: d.body || "", tag: d.tag || "oneworld", renotify: true, icon: "/mark-oneworld.png", badge: "/mark-oneworld.png", data: { url: d.url || "/" } };
    if (d.silent) o.silent = true; else if (d.vibrate !== false) o.vibrate = [450, 180, 450];
    return self.registration.showNotification(d.title || "One World", o);
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if ("focus" in c) { try { c.postMessage({ owAlertOpen: url }); } catch (x) {} return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
