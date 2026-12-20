import { state, isBrowser, log, type GetuserConfig } from "./config.js";
import { loadAnonId, forgetAnonId } from "./identity.js";
import {
  push, flush, startTimer, stopAndFlush, restoreQueue, beacon,
} from "./transport.js";
import {
  hookNavigation, hookActions, hookErrors, captureAttribution, screen,
  markCurrentPath, unhookAll,
} from "./capture.js";
import { SDK_VERSION } from "./version.js";

export type { GetuserConfig } from "./config.js";

// Public API: init once, everything else is automatic. Double init() is
// a no-op — SPAs and HMR re-run setup code; the second call changes
// nothing and collects nothing twice. destroy() unwinds it all.

let initialized = false;
let pagehideHandler: (() => void) | null = null;
let visibilityHandler: (() => void) | null = null;

export function init(config: GetuserConfig): void {
  if (initialized) {
    log("init called twice — ignored");
    return;
  }
  initialized = true;
  state.cfg = {
    id: config.id,
    token: config.token,
    endpoint: (config.endpoint ?? "https://api.getuser.io").replace(/\/$/, ""),
    consent: config.consent ?? false,
    optOut: config.optOut ?? false,
    debug: config.debug ?? false,
  };
  state.anonId = loadAnonId();
  restoreQueue();
  hookNavigation();
  hookActions();
  hookErrors();
  push("session", {
    ua: isBrowser ? navigator.userAgent.slice(0, 120) : "server",
    ...captureAttribution(),
  });
  markCurrentPath();
  screen();
  startTimer();
  if (isBrowser) {
    pagehideHandler = () => { beacon(); void flush(); };
    visibilityHandler = () => {
      if (document.visibilityState === "hidden") {
        beacon();
        void flush();
      }
    };
    window.addEventListener("pagehide", pagehideHandler);
    window.addEventListener("visibilitychange", visibilityHandler);
  }
  log("init", state.cfg.id);
}

export function track(
  kind: "action" | "purchase" | "error",
  data: Record<string, unknown> = {},
): void {
  push(kind, data);
}

/** Tear down — remove every listener, stop timers, forget any persisted
 * identity, then flush what remains. After destroy(), init() may run
 * again cleanly (HMR, tests). */
export async function destroy(): Promise<void> {
  if (!initialized) return;
  initialized = false;
  if (isBrowser) {
    if (pagehideHandler) window.removeEventListener("pagehide", pagehideHandler);
    if (visibilityHandler) window.removeEventListener("visibilitychange", visibilityHandler);
    pagehideHandler = visibilityHandler = null;
  }
  unhookAll();
  if (state.cfg?.optOut) forgetAnonId();
  await stopAndFlush();
}

/** Back-compat alias for destroy(). */
export const close = destroy;

// Injected at build time from package.json — never hand-edited.
export const version = SDK_VERSION;

export { renderRecommendations } from "./network.js";
export type { NetworkCard } from "./network.js";
