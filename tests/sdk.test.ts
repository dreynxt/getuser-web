import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { init, track, close, version } from "../src/index.js";
import { state } from "../src/config.js";
import { loadAnonId } from "../src/identity.js";
import { push, flush } from "../src/transport.js";
import { captureAttribution } from "../src/capture.js";

// The SDK is browser-first; in Node, isBrowser is false so DOM hooks are
// inert — what we test is config resolution, event shape, buffer and flush.

let calls: { url: string; init: RequestInit }[] = [];
let fetchOk = true;
const realFetch = globalThis.fetch;

beforeEach(() => {
  calls = [];
  fetchOk = true;
  globalThis.fetch = (async (url: string, initReq: RequestInit) => {
    calls.push({ url, init: initReq });
    if (!fetchOk) throw new Error("network down");
    return new Response("{}", { status: 202 });
  }) as typeof fetch;
  init({ id: "pl_test", token: "gu_pub_x", endpoint: "https://edge.test/", debug: false });
});
afterEach(async () => {
  await close();
  state.cfg = null;
  globalThis.fetch = realFetch;
});

const sentEvents = () => JSON.parse(calls[0].init.body as string).events;

test("init resolves config: endpoint trimmed, consent/debug default", () => {
  assert.equal(state.cfg?.endpoint, "https://edge.test");
  assert.equal(state.cfg?.consent, false);
  assert.equal(state.cfg?.debug, false);
  assert.match(state.anonId, /^[0-9a-f-]{36}$/);
});

test("init buffers a session and a screen event", async () => {
  await flush();
  const kinds = sentEvents().map((e: { kind: string }) => e.kind);
  assert.ok(kinds.includes("session"));
  assert.ok(kinds.includes("screen"));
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

test("failed flush requeues events for the next attempt", async () => {
  track("action", { name: "click" });
  fetchOk = false;
  await flush();
  assert.equal(calls.length, 1);
  fetchOk = true;
  await flush();
  assert.equal(calls.length, 2);
  assert.ok(sentEvents().some((e: { kind: string }) => e.kind === "action"));
});

test("buffer is capped at 100 events — a dead network cannot eat memory", async () => {
  fetchOk = false;
  for (let i = 0; i < 150; i++) track("action", { i });
  await flush(); // fails, requeues
  fetchOk = true;
  await flush();
  assert.ok(sentEvents().length <= 100);
});

test("track accepts only action/purchase/error kinds", () => {
  track("error", { message: "boom" });
  track("purchase", { cents: 1 });
  // @ts-expect-error session is not a public track() kind
  track("session", {});
});

test("loadAnonId without storage returns a fresh uuid", () => {
  const a = loadAnonId(), b = loadAnonId();
  assert.match(a, /^[0-9a-f-]{36}$/);
  assert.notEqual(a, b); // no storage in Node → identity dies with the page
});

test("captureAttribution is empty outside a browser", () => {
  assert.deepEqual(captureAttribution(), {});
});

test("push is a no-op before init — nothing leaks without config", async () => {
  state.cfg = null;
  push("action", { x: 1 });
  await flush();
  assert.equal(calls.length, 0);
});

test("version is exposed for support/debug", () => {
  assert.match(version, /^\d+\.\d+\.\d+$/);
});
