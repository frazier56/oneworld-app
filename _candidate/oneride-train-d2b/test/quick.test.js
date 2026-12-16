// Hostile tests for OwQuick (Max D2a hold items 2,3,4). Usage: node quick.test.js old|new
const H = require("./harness");
const which = process.argv[2] || "new";
let code;
if (which === "old") {
  const s = H.fs.readFileSync("/tmp/d2bwork/Ride.orig.js", "utf8");
  const i = s.indexOf("const OWQ_T="), j = s.indexOf("\nfunction et({");
  code = s.slice(i, j);
} else {
  const s = H.fs.readFileSync("/tmp/d2bwork/src/ride_live.js", "utf8");
  code = s.slice(0, s.indexOf("/* ---- D2b: geolocation"));
}
let pass = 0, fail = 0; const failed = [];
function ok(name, cond) { if (cond) pass++; else { fail++; failed.push(name); } }

const ME = "rider-1", DRV = "driver-1", RIDE = "ride-1", PAIR = "conv-pair", OTHER = "conv-other";
const T0 = 1_800_000_000_000;
const row = (id, conv, ts, text, sender = DRV, ride = RIDE) => ({ id, conversation_id: conv, sender_id: sender, created_at: new Date(ts).toISOString(), content: text, metadata: { ride_request_id: ride }, deleted_at: null });

async function scenario(name, fn, { isRider = true, lang = "en", ride = {}, noPair = false } = {}) {
  const dom = H.setup();
  const clk = H.clock(); const un = H.installClock(clk);
  const defer = {}; const hist = new Promise((r) => (defer.resolve = r));
  const mode = { hist: false };
  const sup = H.fakeSupabase((table) => {
    if (table === "conversations") return noPair ? { data: [] } : { data: [{ id: PAIR, participant_ids: [ME, DRV], last_message_at: "2026-12-16T10:00:00Z" }, { id: OTHER, participant_ids: [ME, DRV, "x"], last_message_at: "2026-12-16T11:00:00Z" }] };
    if (table === "messages") return mode.hist ? hist : { data: [] };
    return { data: [] };
  });
  const sent = []; let vib = 0, changed = 0;
  dom.window.navigator.vibrate = () => { vib++; return true; };
  const env = { a: H.jsx, m: H.React, t: H.t, c: H.c, OWS: sup.OWS, OWSEND: async (c0, me, text, o) => { sent.push([c0, me, text, o]); return {}; }, ae: (p) => H.React.createElement("a", { href: p.to, className: p.className }, p.children), oe: (app, p) => "/" + app + p };
  const { OwQuick } = H.load(code, ["OwQuick"], env);
  const base = { id: RIDE, rider_id: ME, booked_driver_id: DRV, status: "booked", driver_on_way_at: new Date(T0 - 3 * 60000).toISOString(), driver_arrived_at: null, pickup: { label: "x" }, ...ride };
  const props = { ride: base, isRider, other: isRider ? "Diego" : "Ana", lang, onChanged: () => { changed++; } };
  const mt = H.mount(OwQuick, props);
  const ctx = { dom, clk, sup, mt, defer, mode, sent, get vib() { return vib; }, get changed() { return changed; }, base, props, text: () => document.getElementById("root").textContent, q: (s) => document.querySelector(s) };
  try { await fn(ctx); } catch (e) { fail++; failed.push(name + " THREW " + e.message); }
  try { await mt.unmount(); } catch {}
  un();
}
const deliver = async (ctx, n) => { await H.act(async () => { ctx.sup.channels.forEach((ch) => ch.handlers.forEach((h) => h({ new: n }))); }); await H.act(async () => {}); };
const btns = () => [...document.querySelectorAll("button")];

(async () => {
  await scenario("driver wording EN", async (x) => { await x.mt.render(); const l = x.q("[data-ow=ride-left-line]"); ok("driver line shows", !!l); ok("driver line says You left", !!l && /You left 3 min ago/.test(l.textContent)); ok("driver line never names the rider", !!l && !/Ana|Diego/.test(l.textContent)); }, { isRider: !1 });
  await scenario("driver wording ES", async (x) => { await x.mt.render(); const l = x.q("[data-ow=ride-left-line]"); ok("ES driver line", !!l && /Usted salió hace 3 min/.test(l.textContent)); }, { isRider: !1, lang: "co" });
  await scenario("rider wording EN", async (x) => { await x.mt.render(); const l = x.q("[data-ow=ride-left-line]"); ok("rider line names driver", !!l && /Diego left 3 min ago/.test(l.textContent)); });
  await scenario("rider wording ES", async (x) => { await x.mt.render(); const l = x.q("[data-ow=ride-left-line]"); ok("ES rider line", !!l && /Diego salió hace 3 min/.test(l.textContent)); }, { lang: "co" });
  for (const role of [true, false]) await scenario("arrived clears " + role, async (x) => { await x.mt.render(); ok("line before arrive", !!x.q("[data-ow=ride-left-line]")); await x.mt.render({ ...x.props, ride: { ...x.base, driver_arrived_at: new Date(Date.now()).toISOString() } }); ok("arrived clears line (rider=" + role + ")", !x.q("[data-ow=ride-left-line]")); }, { isRider: role });

  await scenario("sequential sent", async (x) => {
    await x.mt.render(); await x.clk.advance(50);
    const chips = () => btns().filter((b) => /right there|waiting on you|can't see|Sent/.test(b.textContent));
    await H.act(async () => { chips()[0].click(); }); await x.clk.advance(100);
    ok("A sent", /Sent ✓/.test(chips()[0].textContent));
    await x.clk.advance(1600);
    await H.act(async () => { chips()[1].click(); }); await x.clk.advance(100);
    ok("B sent shows", /Sent ✓/.test(chips()[1].textContent));
    await x.clk.advance(2700);
    ok("B still shows Sent 2.8s after its own send", /Sent ✓/.test(chips()[1].textContent));
    await x.clk.advance(1300);
    ok("B cleared after ~4s", !/Sent ✓/.test(chips()[1].textContent));
    ok("both messages posted to pair thread", x.sent.length === 2 && x.sent.every((s) => s[0] === PAIR));
  });

  await scenario("delayed history must not replace newer alert", async (x) => {
    x.mode.hist = true; await x.mt.render(); await x.clk.advance(10);
    await deliver(x, row("m2", PAIR, T0 - 1000, "Newer live\nlink"));
    ok("live alert shown", /Diego: Newer live/.test(x.text()));
    x.defer.resolve({ data: [row("m1", PAIR, T0 - 90000, "Older history\nlink")] }); await x.clk.advance(50);
    ok("older delayed history did not replace", /Diego: Newer live/.test(x.text()) && !/Older history/.test(x.text()));
  });
  await scenario("duplicate row once", async (x) => {
    await x.mt.render(); await x.clk.advance(10);
    const r1 = row("m9", PAIR, T0 - 500, "Hello\nlink");
    await deliver(x, r1); await deliver(x, { ...r1 });
    ok("vibrate once", x.vib === 1); ok("refresh once", x.changed === 1);
  });
  await scenario("other conversation ignored", async (x) => {
    await x.mt.render(); await x.clk.advance(10);
    await deliver(x, row("m1", PAIR, T0 - 2000, "Pair msg\nlink"));
    const v0 = x.vib, c0 = x.changed;
    await deliver(x, row("m2", OTHER, T0 - 100, "Other thread\nlink"));
    ok("other thread did not replace alert", /Pair msg/.test(x.text()) && !/Other thread/.test(x.text()));
    ok("other thread no vibrate/refresh", x.vib === v0 && x.changed === c0);
    const a = x.q("a[href*=messages]"); ok("Open messages stays on pair", !!a && a.getAttribute("href").endsWith("/messages/" + PAIR));
  });
  await scenario("older row ignored", async (x) => {
    await x.mt.render(); await x.clk.advance(10);
    await deliver(x, row("m5", PAIR, T0 - 500, "Newest\nl"));
    await deliver(x, row("m4", PAIR, T0 - 60000, "Stale\nl"));
    ok("older not shown", /Newest/.test(x.text()) && !/Stale/.test(x.text()) && x.vib === 1);
  });
  await scenario("wrong sender ignored", async (x) => {
    await x.mt.render(); await x.clk.advance(10);
    await deliver(x, row("m6", PAIR, T0 - 500, "Spoof\nl", "someone-else"));
    ok("non-driver sender ignored", !/Spoof/.test(x.text()) && x.vib === 0);
  });
  await scenario("other ride ignored", async (x) => {
    await x.mt.render(); await x.clk.advance(10);
    await deliver(x, row("m7", PAIR, T0 - 500, "Other ride\nl", DRV, "ride-2"));
    ok("other ride ignored", !/Other ride/.test(x.text()) && x.vib === 0);
  });
  await scenario("row before pair resolved still validated", async (x) => {
    await x.mt.render();
    await deliver(x, row("m8", OTHER, T0 - 100, "Early other\nl"));
    ok("early other-thread ignored", !/Early other/.test(x.text()) && x.vib === 0);
  });
  await scenario("no pair thread", async (x) => {
    await x.mt.render(); await x.clk.advance(10);
    await deliver(x, row("m3", OTHER, T0 - 100, "Anything\nl"));
    ok("no pair => ignore", !/Anything/.test(x.text()) && x.vib === 0);
    const a = x.q("a[href*=messages]"); ok("link falls back to /messages", !!a && a.getAttribute("href").endsWith("/messages"));
  }, { noPair: true });

  console.log(which.toUpperCase(), "pass", pass, "fail", fail);
  if (failed.length) console.log("FAILED:\n - " + failed.join("\n - "));
  process.exit(fail && which === "new" ? 1 : 0);
})();
