// Lot M gate — consent semantics in a DOM. The SDK is browser-first;
// these tests install minimal window/document/storage globals BEFORE
// importing the modules (isBrowser is computed at module load), then
// exercise the real init/flush/destroy paths.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

function memStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    _map: m,
  };
}

const localStorage = memStorage();
const sessionStorage = memStorage();
const listeners: Record<string, Function[]> = {};

const g = globalThis as Record<string, unknown>;
g.window = {
  localStorage, sessionStorage,
  addEventListener: (n: string, f: Function) => {
    (listeners[n] ??= []).push(f);
  },
  removeEventListener: () => {},
  doNotTrack: undefined,
};
g.document = {
  addEventListener: (n: string, f: Function) => {
    (listeners["doc:" + n] ??= []).push(f);
  },
  removeEventListener: () => {},
  referrer: "", visibilityState: "visible",
};
Object.defineProperty(g, "navigator", {
  value: { userAgent: "lotm-test", doNotTrack: undefined },
  configurable: true, writable: true,
});
g.location = {
  pathname: "/pricing", search: "?utm_source=newsletter",
  origin: "http://site.test", href: "http://site.test/pricing",
};
g.history = { pushState: () => {}, replaceState: () => {} };

const { init, destroy, track } = await import("../src/index.js");
const { state } = await import("../src/config.js");
const { _resetTransport } = await import("../src/transport.js");

let calls: { url: string; init: RequestInit }[] = [];
const realFetch = globalThis.fetch;

beforeEach(() => {
  calls = [];
  localStorage.clear();
  sessionStorage.clear();
  _resetTransport();
  globalThis.fetch = (async (url: string, initReq: RequestInit) => {
    calls.push({ url, init: initReq });
    return new Response("{}", { status: 202 });
  }) as typeof fetch;
});
afterEach(async () => {
  await destroy();
  state.cfg = null;
  globalThis.fetch = realFetch;
});

const sentAnonIds = () =>
  calls.flatMap((c) => JSON.parse(c.init.body as string).events)
    .map((e: { anon_id: string }) => e.anon_id);

test("consent=true persists the anon id across sessions", async () => {
  init({ id: "pl_a", token: "gu_pub_a", endpoint: "https://e.test",
         consent: true });
  const first = state.anonId;
  assert.ok(localStorage._map.has("gu_anon"));
  await destroy();
  // "New session": fresh module state would reload from localStorage.
  init({ id: "pl_a", token: "gu_pub_a", endpoint: "https://e.test",
         consent: true });
  assert.equal(state.anonId, first);
});

test("consent=false keeps identity inside the session only", async () => {
  sessionStorage.clear();
  init({ id: "pl_b", token: "gu_pub_b", endpoint: "https://e.test",
         consent: false });
  const first = state.anonId;
  assert.ok(sessionStorage._map.has("gu_anon"));
  assert.ok(!localStorage._map.has("gu_anon"));
  await destroy();
  sessionStorage.clear(); // tab closed — session storage dies with it
  init({ id: "pl_b", token: "gu_pub_b", endpoint: "https://e.test",
         consent: false });
  assert.notEqual(state.anonId, first);
});

test("optOut never persists identity — fresh id per init", async () => {
  localStorage.clear(); sessionStorage.clear();
  init({ id: "pl_c", token: "gu_pub_c", endpoint: "https://e.test",
         optOut: true });
  const first = state.anonId;
  assert.ok(!localStorage._map.has("gu_anon"));
  assert.ok(!sessionStorage._map.has("gu_anon"));
  await destroy();
  init({ id: "pl_c", token: "gu_pub_c", endpoint: "https://e.test",
         optOut: true });
  assert.notEqual(state.anonId, first);
});

test("doNotTrack behaves like optOut — nothing persisted", async () => {
  localStorage.clear(); sessionStorage.clear();
  (g.navigator as { doNotTrack?: string }).doNotTrack = "1";
  try {
    init({ id: "pl_d", token: "gu_pub_d", endpoint: "https://e.test",
           consent: true });
    assert.ok(!localStorage._map.has("gu_anon"));
    assert.ok(!sessionStorage._map.has("gu_anon"));
  } finally {
    (g.navigator as { doNotTrack?: string }).doNotTrack = undefined;
  }
});

test("collection still flows without consent — anonymous, ephemeral",
     async () => {
  localStorage.clear(); sessionStorage.clear();
  init({ id: "pl_e", token: "gu_pub_e", endpoint: "https://e.test",
         optOut: true });
  track("action", { name: "signup" });
  const { flush } = await import("../src/transport.js");
  await flush();
  const ids = sentAnonIds();
  assert.ok(ids.length > 0);
  assert.ok(ids.every((id) => id === state.anonId));
  // and nothing was persisted for the next session to join
  assert.ok(!localStorage._map.has("gu_anon"));
  assert.ok(!sessionStorage._map.has("gu_anon"));
});
