import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { init, track, close, destroy, version } from "../src/index.js";
import { state } from "../src/config.js";
import { loadAnonId } from "../src/identity.js";
import {
  push, flush, queueSize, dropped, _resetTransport,
} from "../src/transport.js";
import { captureAttribution, currentPath } from "../src/capture.js";
import { scrubUrl, scrubEventData } from "../src/privacy.js";
import pkg from "../package.json" with { type: "json" };

// The SDK is browser-first; in Node, isBrowser is false so DOM hooks are
// inert — what we test is config resolution, event shape, queue, transport
// status matrix, scrubbing and lifecycle. Every test re-inits cleanly via
// destroy().

let calls: { url: string; init: RequestInit }[] = [];
let responses: Response[] | (() => Response | Promise<Response>);
const realFetch = globalThis.fetch;

function respond(r: Response[] | (() => Response | Promise<Response>)) {
  responses = r;
}

beforeEach(() => {
  calls = [];
  _resetTransport();
  respond(() => new Response("{}", { status: 202 }));
  globalThis.fetch = (async (url: string, initReq: RequestInit) => {
    calls.push({ url, init: initReq });
    const r = typeof responses === "function" ? await responses() : responses.shift();
    if (!r) throw new Error("network down");
    return r;
  }) as typeof fetch;
  init({ id: "pl_test", token: "gu_pub_x", endpoint: "https://edge.test/" });
});
afterEach(async () => {
  await destroy();
  state.cfg = null;
  globalThis.fetch = realFetch;
});

const sentEvents = () => JSON.parse(calls.at(-1)!.init.body as string).events;

test("init resolves config: endpoint trimmed, consent/debug/optOut default", () => {
  assert.equal(state.cfg?.endpoint, "https://edge.test");
  assert.equal(state.cfg?.consent, false);
  assert.equal(state.cfg?.debug, false);
  assert.equal(state.cfg?.optOut, false);
  assert.match(state.anonId, /^[0-9a-f-]{36}$/);
});

test("init buffers a session and a screen event", async () => {
  await flush();
  const kinds = sentEvents().map((e: { kind: string }) => e.kind);
  assert.ok(kinds.includes("session"));
  assert.ok(kinds.includes("screen"));
});

test("double init is a no-op — zero duplicate collection", async () => {
  init({ id: "pl_other", token: "gu_pub_y", endpoint: "https://other.test" });
  assert.equal(state.cfg?.id, "pl_test"); // config unchanged
  await flush();
  const sessions = sentEvents().filter((e: { kind: string }) => e.kind === "session");
  assert.equal(sessions.length, 1);
});

test("destroy then init collects again — clean lifecycle", async () => {
  await destroy();
  init({ id: "pl_test", token: "gu_pub_x", endpoint: "https://edge.test" });
  track("action", { name: "x" });
  await flush();
  assert.ok(sentEvents().some((e: { kind: string }) => e.kind === "action"));
});

test("flush posts BufferedEvent shape with the publishable token", async () => {
  track("purchase", { sku: "pro", cents: 900 });
  await flush();
  assert.equal(calls[0].url, "https://edge.test/v1/events");
  const h = calls[0].init.headers as Record<string, string>;
  assert.equal(h.authorization, "Bearer gu_pub_x");
  const ev = sentEvents().find((e: { kind: string }) => e.kind === "purchase");
  assert.equal(ev.platform, "web");
  assert.equal(ev.anon_id, state.anonId);
  assert.equal(ev.data.sku, "pro");
  assert.match(ev.occurred_at, /^\d{4}-\d{2}-\d{2}T/);
});

// ── Transport status matrix ─────────────────────────────────────────

for (const status of [200, 201, 202, 204]) {
  test(`${status} delivers — queue drains`, async () => {
    respond(() => new Response(status === 204 ? null : "{}", { status }));
    track("action", { name: "a" });
    await flush();
    assert.equal(calls.length, 1);
    assert.equal(queueSize(), 0);
  });
}

for (const status of [400, 401, 403, 404, 422]) {
  test(`${status} is permanent — batch dropped, never retried`, async () => {
    respond(() => new Response("{}", { status }));
    track("action", { name: "a" });
    const before = queueSize();
    await flush();
    await flush();
    await flush();
    assert.equal(calls.length, 1); // exactly one attempt
    assert.equal(queueSize(), 0);
    assert.equal(dropped(), before);
  });
}

for (const status of [429, 500, 502, 503]) {
  test(`${status} is transient — batch requeued and retried`, async () => {
    let n = 0;
    respond(() => {
      n++;
      return n < 3 ? new Response("{}", { status }) : new Response("{}", { status: 202 });
    });
    track("action", { name: "a" });
    await flush(); // 1st attempt fails, requeued
    assert.equal(queueSize() > 0, true);
    await flush(); // 2nd fails
    await flush(); // 3rd succeeds
    assert.equal(calls.length, 3);
    assert.equal(queueSize(), 0);
  });
}

test("network failure is transient — recovers on next flush", async () => {
  respond(() => { throw new Error("offline"); });
  track("action", { name: "a" });
  await flush();
  assert.equal(calls.length, 1);
  assert.ok(queueSize() > 0);
  respond(() => new Response("{}", { status: 202 }));
  await flush();
  assert.ok(sentEvents().some((e: { kind: string }) => e.kind === "action"));
  assert.equal(queueSize(), 0);
});

test("queue is capped — a dead network cannot eat memory, oldest drop counted", async () => {
  respond(() => { throw new Error("offline"); });
  for (let i = 0; i < 150; i++) track("action", { i });
  await flush();
  assert.equal(queueSize(), 100);
  assert.ok(dropped() >= 50);
});

// ── Privacy ─────────────────────────────────────────────────────────

test("scrubUrl keeps only allowlisted params", () => {
  assert.equal(
    scrubUrl("/p?utm_source=hn&email=a@b.c&password=hunter2"),
    "/p?utm_source=hn");
  assert.equal(scrubUrl("/noquery"), "/noquery");
  assert.equal(
    scrubUrl("https://x.io/r?fbclid=abc&session_id=zzz"),
    "https://x.io/r?fbclid=abc");
  // Per-action attribution id — allowed through, user params still stripped.
  assert.equal(
    scrubUrl("/p?gu_act=act_123&user_id=u1"),
    "/p?gu_act=act_123");
});

test("scrubEventData drops sensitive keys and caps strings", () => {
  const out = scrubEventData({
    name: "ok",
    api_key: "secret!",
    cookie: "session=x",
    message: "x".repeat(500),
    nested: { authorization: "Bearer t", fine: 1 },
  });
  assert.equal(out.name, "ok");
  assert.equal(out.api_key, undefined);
  assert.equal(out.cookie, undefined);
  assert.equal((out.message as string).length, 300);
  const nested = out.nested as Record<string, unknown>;
  assert.equal(nested.authorization, undefined);
  assert.equal(nested.fine, 1);
});

test("an event carrying PII-shaped fields is scrubbed in push()", async () => {
  track("action", {
    name: "safe",
    password: "hunter2",
    note: "a".repeat(400),
  });
  await flush();
  const ev = sentEvents().find((e: { kind: string }) => e.kind === "action");
  assert.equal(ev.data.password, undefined);
  assert.equal(ev.data.note.length, 300);
});

test("captureAttribution is empty outside a browser", () => {
  assert.deepEqual(captureAttribution(), {});
});

test("currentPath is safe without a DOM", () => {
  assert.equal(currentPath(), "/");
});

// ── Identity & lifecycle ─────────────────────────────────────────────

test("loadAnonId without storage returns a fresh uuid", () => {
  const a = loadAnonId(), b = loadAnonId();
  assert.match(a, /^[0-9a-f-]{36}$/);
  assert.notEqual(a, b); // no storage in Node → identity dies with the page
});

test("push is a no-op before init — nothing leaks without config", async () => {
  state.cfg = null;
  _resetTransport();
  push("action", { x: 1 });
  await flush();
  assert.equal(calls.length, 0);
});

test("version is injected from package.json — never hand-edited", () => {
  assert.equal(version, pkg.version);
});
