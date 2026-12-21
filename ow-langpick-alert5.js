/* alert5 (21 Dec 2026): ride alerts are stored with both languages, "English · Spanish". The OneRide inbox already
   shows only the reader's language (alert4). The other apps' inboxes (OneEvent, OneJob, OneHome, OnePay, One Business
   and the rest) call window.owLP(text, row) so they do the same. Only rows that point at a ride (/rides...) or have a
   ride_ type are changed; every other alert is shown exactly as stored. */
(function () {
  if (window.owLP) return;
  var P = [["Ride request", "Solicitud de viaje"], ["Return ride request", "Solicitud de viaje de regreso"], ["As soon as possible", "Lo antes posible"]];
  function es() { var l = (document.documentElement.lang || navigator.language || "en").toLowerCase(); return l.indexOf("es") === 0; }
  function isRide(r) {
    if (!r) return false;
    var u = r.action_url, t = r.type;
    return (typeof u === "string" && u.indexOf("/rides") === 0) || (typeof t === "string" && t.indexOf("ride_") === 0);
  }
  function body(v, sp) {
    return v.split(" \u00b7 ").map(function (x) {
      for (var i = 0; i < P.length; i++) if (x === P[i][0] || x === P[i][1]) return sp ? P[i][1] : P[i][0];
      var m = /^(\d+) (stops|paradas)$/.exec(x); if (m) return m[1] + (sp ? " paradas" : " stops");
      m = /^(Round trip total|Total ida y vuelta) (.*)$/.exec(x); if (m) return (sp ? "Total ida y vuelta " : "Round trip total ") + m[2];
      return x;
    }).join(" \u00b7 ");
  }
  window.owLP = function (v, r) {
    if (v == null || v === "" || !isRide(r)) return v;
    var s = String(v), parts = s.split(" \u00b7 "), sp = es();
    if (parts.length === 2) return sp ? parts[1] : parts[0];
    return body(s, sp);
  };
})();
