import { state, isBrowser, log, type GetuserConfig } from "./config.js";
import { loadAnonId } from "./identity.js";
import { push, flush, startTimer, stopAndFlush } from "./transport.js";
import { hookNavigation, hookActions, hookErrors, captureAttribution, screen, markCurrentPath } from "./capture.js";

export type { GetuserConfig } from "./config.js";

// Public API: init once, everything else is automatic.

export function init(config: GetuserConfig): void {
  state.cfg = {
    id: config.id,
    token: config.token,
    endpoint: (config.endpoint ?? "https://api.getuser.io").replace(/\/$/, ""),
    consent: config.consent ?? false,
    debug: config.debug ?? false,
  };
  state.anonId = loadAnonId();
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
    window.addEventListener("pagehide", () => void flush());
    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") void flush();
    });
  }
  log("init", state.cfg.id);
}

export function track(
  kind: "action" | "purchase" | "error",
  data: Record<string, unknown> = {},
): void {
  push(kind, data);
}

export async function close(): Promise<void> {
  await stopAndFlush();
}

export const version = "0.1.0";
