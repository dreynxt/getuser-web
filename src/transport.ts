import { state, isBrowser, log, type BufferedEvent } from "./config.js";
import { scrubEventData } from "./privacy.js";

// Transport: events accumulate in a bounded, optionally persisted queue
// and flush on a timer. HTTP status semantics:
//   2xx          → delivered
//   429 / 5xx    → transient — requeue, retry with bounded backoff+jitter
//   other 4xx    → permanent — drop the batch, count it, move on
//   network fail → transient — same retry path
// The cap plus drop-oldest means a dead network can never eat memory.

const FLUSH_MS = 10_000;
const MAX_QUEUE = 100;
const MAX_ATTEMPTS = 5;
const BASE_BACKOFF_MS = 1_000;
const QUEUE_KEY = "gu_queue";

let queue: BufferedEvent[] = [];
let flushTimer: ReturnType<typeof setInterval> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let attempts = 0;
let flushing = false;
let droppedCount = 0;

// ── Persistence ─────────────────────────────────────────────────────
// Consent-aware: persistent queue only when the caller told us the user
// consented; otherwise sessionStorage (dies with the tab). Storage can
// be absent or full — every access is guarded.

function store(): Storage | null {
  if (!isBrowser) return null;
  try {
    return state.cfg?.consent ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function persist(): void {
  try {
    store()?.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    /* quota or blocked storage — memory queue still works */
  }
}

/** Restore a queue left by a previous page — crashes, abrupt closes. */
export function restoreQueue(): void {
  try {
    const raw = store()?.getItem(QUEUE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved)) {
      queue = saved.filter(
        (e): e is BufferedEvent => !!e && typeof e.event_id === "string");
    }
  } catch {
    /* corrupt persisted state is dropped silently */
  }
}

export function queueSize(): number {
  return queue.length;
}

export function dropped(): number {
  return droppedCount;
}

/** Test seam — resets all transport state between tests. */
export function _resetTransport(): void {
  queue = [];
  attempts = 0;
  droppedCount = 0;
  flushing = false;
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  if (flushTimer) clearInterval(flushTimer);
  flushTimer = null;
}

// ── Queue ────────────────────────────────────────────────────────────

export function push(kind: BufferedEvent["kind"], data: Record<string, unknown>): void {
  if (!state.cfg || !state.anonId) return;
  if (queue.length >= MAX_QUEUE) {
    queue.shift(); // drop-oldest, counted — the cap is honest, not silent
    droppedCount++;
  }
  queue.push({
    event_id: crypto.randomUUID(),
    kind,
    platform: "web",
    anon_id: state.anonId,
    occurred_at: new Date().toISOString(),
    data: scrubEventData(data),
  });
  persist();
}

// ── Send ─────────────────────────────────────────────────────────────

function backoffMs(attempt: number): number {
  const base = Math.min(BASE_BACKOFF_MS * 2 ** attempt, 30_000);
  return base + Math.random() * base * 0.5; // jitter: spread the herd
}

async function send(url: string, events: BufferedEvent[]): Promise<"ok" | "transient" | "permanent"> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${state.cfg?.token}` },
      body: JSON.stringify({ events }),
      keepalive: true,
    });
    if (res.ok) return "ok";
    if (res.status === 429 || res.status >= 500) return "transient";
    return "permanent"; // 4xx: the edge refuses this batch — retrying won't fix it
  } catch {
    return "transient"; // network down, DNS, timeout — try again later
  }
}

function scheduleRetry(): void {
  if (retryTimer) return;
  const delay = backoffMs(attempts);
  attempts++;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void flush();
  }, delay);
}

export async function flush(): Promise<void> {
  if (!state.cfg || queue.length === 0 || flushing) return;
  flushing = true;
  const events = queue;
  queue = [];
  const url = `${state.cfg.endpoint}/v1/events`;
  const outcome = await send(url, events);
  flushing = false;

  if (outcome === "ok") {
    attempts = 0;
    persist();
    log("sent", events.length, "events");
    return;
  }
  if (outcome === "permanent") {
    droppedCount += events.length;
    persist();
    log("dropped", events.length, "events — permanent rejection");
    return;
  }
  // transient — requeue ahead of newer events, drop-oldest on overflow.
  const merged = [...events, ...queue];
  droppedCount += Math.max(0, merged.length - MAX_QUEUE);
  queue = merged.slice(0, MAX_QUEUE);
  persist();
  if (attempts < MAX_ATTEMPTS) {
    scheduleRetry();
  } else {
    log("giving up this cycle —", events.length, "events stay queued");
  }
}

export function startTimer(): void {
  if (flushTimer) return;
  flushTimer = setInterval(() => void flush(), FLUSH_MS);
}

/** Tab close: fetch with keepalive survives pagehide; sendBeacon is the
 * last resort — it cannot read the status, so delivery is unconfirmed. */
export function beacon(): void {
  if (!isBrowser || !state.cfg || queue.length === 0) return;
  if (typeof navigator.sendBeacon !== "function") return;
  try {
    navigator.sendBeacon(
      `${state.cfg.endpoint}/v1/events`,
      JSON.stringify({ events: queue }));
    queue = [];
    persist();
  } catch { /* beacon refused — the persisted queue retries next load */ }
}

export async function stopAndFlush(): Promise<void> {
  if (flushTimer) clearInterval(flushTimer);
  flushTimer = null;
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  await flush();
}
