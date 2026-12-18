import { state, isBrowser } from "./config.js";

// Anonymous identity — a random id, never tied to a person. With consent it
// persists across sessions (localStorage); without, it dies with the tab
// (sessionStorage). Private browsing simply means no storage at all.

const KEY = "gu_anon";

function store(): Storage | null {
  if (!isBrowser) return null;
  try {
    return state.cfg?.consent ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function loadAnonId(): string {
  const s = store();
  const existing = s?.getItem(KEY);
  if (existing) return existing;
  const fresh = crypto.randomUUID();
  s?.setItem(KEY, fresh);
  return fresh;
}
