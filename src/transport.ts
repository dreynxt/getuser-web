import { state, log, type BufferedEvent } from "./config.js";

// Transport: events accumulate in a bounded buffer and flush every few
// seconds. Failures requeue — the cap means a dead network never eats memory.

const FLUSH_MS = 10_000;
const MAX_BUFFER = 100;

let buffer: BufferedEvent[] = [];
let flushTimer: ReturnType<typeof setInterval> | null = null;

export function push(kind: BufferedEvent["kind"], data: Record<string, unknown>): void {
  if (!state.cfg || !state.anonId) return;
  buffer.push({
    event_id: crypto.randomUUID(),
    kind,
    platform: "web",
    anon_id: state.anonId,
    occurred_at: new Date().toISOString(),
    data,
  });
  if (buffer.length >= MAX_BUFFER) void flush();
}

export async function flush(): Promise<void> {
  if (!state.cfg || buffer.length === 0) return;
  const events = buffer;
  buffer = [];
  const url = `${state.cfg.endpoint}/v1/events`;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${state.cfg.token}` },
      body: JSON.stringify({ events }),
      keepalive: true,
    });
    log("sent", events.length, "events");
  } catch (err) {
    buffer = [...events, ...buffer].slice(0, MAX_BUFFER);
    log("send failed, requeued", err);
  }
}

export function startTimer(): void {
  flushTimer = setInterval(() => void flush(), FLUSH_MS);
}

export async function stopAndFlush(): Promise<void> {
  if (flushTimer) clearInterval(flushTimer);
  await flush();
}
