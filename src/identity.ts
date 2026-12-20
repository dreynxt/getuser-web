import { state, isBrowser } from "./config.js";

// Anonymous identity — a random id, never tied to a person. Persistence
// is consent-aware: with consent it survives sessions (localStorage),
// without it dies with the tab (sessionStorage). doNotTrack or an
// explicit opt-out means no persistence at all — a fresh id per page.
// Private browsing simply means no storage at all.

const KEY = "gu_anon";

/** The user asked not to be remembered — browser DNT or explicit
 * opt-out in init config. Persistence is refused, tracking stays
 * anonymous-per-page. */
export function optedOut(): boolean {
  if (state.cfg?.optOut) return true;
  if (!isBrowser) return false;
  const nav = navigator as Navigator & { doNotTrack?: string };
  const win = window as Window & { doNotTrack?: string };
  return nav.doNotTrack === "1" || win.doNotTrack === "1";
}

function store(): Storage | null {
  if (!isBrowser || optedOut()) return null;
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

/** Forget any persisted identity — opt-out mid-session, consent
 * withdrawn, destroy(). */
export function forgetAnonId(): void {
  try {
    window.localStorage.removeItem(KEY);
    window.sessionStorage.removeItem(KEY);
  } catch { /* storage may be absent */ }
}
