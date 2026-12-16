// Shared jsdom + React harness for D2b hostile tests
const { JSDOM } = require("/tmp/tools/node_modules/jsdom");
const React = require("/tmp/tools/node_modules/react");
const jsx = require("/tmp/tools/node_modules/react/jsx-runtime");
const RDC = require("/tmp/tools/node_modules/react-dom/client");
const RD = require("/tmp/tools/node_modules/react-dom");
const { act } = require("/tmp/tools/node_modules/react-dom/test-utils");
const fs = require("fs");

function setup() {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: "https://app.oneworldlabs.ai/rides/r/x", pretendToBeVisual: true });
  const w = dom.window;
  global.window = w; global.document = w.document; Object.defineProperty(global,"navigator",{value:w.navigator,configurable:true,writable:true});
  global.localStorage = w.localStorage; global.sessionStorage = w.sessionStorage;
  global.HTMLElement = w.HTMLElement; global.Node = w.Node; global.Event = w.Event;
  global.IS_REACT_ACT_ENVIRONMENT = true; w.IS_REACT_ACT_ENVIRONMENT = true;
  return dom;
}

// Fake clock
function clock() {
  let now = 1_800_000_000_000; let id = 1; const timers = new Map();
  const c = {
    now: () => now,
    setTimeout: (f, ms) => { const i = id++; timers.set(i, { f, at: now + (ms || 0), every: null }); return i; },
    setInterval: (f, ms) => { const i = id++; timers.set(i, { f, at: now + ms, every: ms }); return i; },
    clear: (i) => { timers.delete(i); },
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        let nx = null;
        for (const [i, t] of timers) if (t.at <= end && (!nx || t.at < nx.t.at)) nx = { i, t };
        if (!nx) break;
        now = Math.max(now, nx.t.at);
        if (nx.t.every) nx.t.at += nx.t.every; else timers.delete(nx.i);
        await act(async () => { nx.t.f(); });
      }
      now = end;
      await act(async () => {});
    },
  };
  return c;
}
function installClock(c) {
  const real = { st: global.setTimeout, si: global.setInterval, ct: global.clearTimeout, ci: global.clearInterval, dn: Date.now };
  global.setTimeout = c.setTimeout; global.setInterval = c.setInterval; global.clearTimeout = c.clear; global.clearInterval = c.clear;
  /* D2j: Date.now is the (possibly skewed: c.skew) wall clock; performance.now is the MONOTONIC clock and never skews */
  const realPerf = Object.getOwnPropertyDescriptor(globalThis, "performance");
  Date.now = () => c.now() + (c.skew || 0);
  Object.defineProperty(globalThis, "performance", { value: { now: () => c.now() }, configurable: true, writable: true });
  return () => { if (realPerf) Object.defineProperty(globalThis, "performance", realPerf); else delete globalThis.performance; global.setTimeout = real.st; global.setInterval = real.si; global.clearTimeout = real.ct; global.clearInterval = real.ci; Date.now = real.dn; };
}

const t = (l, en, es) => (l === "en" ? en : es);
const c = (l, en, es, args = []) => (l === "en" ? en : es).replace(/\{(\d+)\}/g, (_, i) => args[+i]);

function load(code, names, env) {
  const keys = Object.keys(env);
  const fn = new Function(...keys, code + "\n;return {" + names.join(",") + "};");
  return fn(...keys.map((k) => env[k]));
}

// Fake supabase client; script(table, ops) decides responses
function fakeSupabase(script) {
  const channels = [];
  const calls = [];
  function chain(table) {
    const ops = [];
    const p = new Proxy({}, {
      get(_, k) {
        if (k === "then") return (res, rej) => Promise.resolve(script(table, ops)).then(res, rej);
        return (...args) => { ops.push([k, ...args]); return p; };
      },
    });
    return p;
  }
  const OWS = {
    from: (t_) => chain(t_),
    rpc: (n, a) => { calls.push(["rpc", n, a]); return Promise.resolve(script("rpc:" + n, [[n, a]])); },
    channel: (name) => {
      const ch = { name, handlers: [], on(type, f, cb) { ch.handlers.push(cb); return ch; }, subscribe() { return ch; } };
      channels.push(ch); return ch;
    },
    removeChannel: (ch) => { ch.removed = true; },
  };
  return { OWS, channels, calls };
}

function mount(Comp, props) {
  const root = RDC.createRoot(document.getElementById("root"));
  return { root, render: (p) => act(async () => { root.render(React.createElement(Comp, p || props)); }), unmount: () => act(async () => root.unmount()) };
}

module.exports = { setup, clock, installClock, t, c, load, fakeSupabase, mount, React, jsx, RD, act, fs };
