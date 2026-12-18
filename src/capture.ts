import { isBrowser } from "./config.js";
import { push } from "./transport.js";

// Autocapture: screens, actions and errors are collected without any
// instrumentation work. Names stay minimal and anonymous — a tag and an id,
// never user content.

let lastPath = "";

export function currentPath(): string {
  return isBrowser ? location.pathname + location.search : "/";
}

export function screen(): void {
  push("screen", { path: currentPath() });
}

export function hookNavigation(): void {
  if (!isBrowser) return;
  const emit = () => {
    const path = currentPath();
    if (path !== lastPath) {
      lastPath = path;
      screen();
    }
  };
  for (const name of ["pushState", "replaceState"] as const) {
    const original = history[name];
    history[name] = function (this: History, ...args: Parameters<History["pushState"]>) {
      const out = original.apply(this, args);
      emit();
      return out;
    } as History["pushState"];
  }
  window.addEventListener("hashchange", emit);
  window.addEventListener("popstate", emit);
}

export function hookActions(): void {
  if (!isBrowser) return;
  document.addEventListener("click", (e) => {
    const declared = (e.target as HTMLElement).closest?.("[data-gu-action]");
    if (declared) {
      push("action", { name: declared.getAttribute("data-gu-action"), path: location.pathname });
      return;
    }
    const el = (e.target as HTMLElement).closest?.("a, button, [role=button], input[type=submit]");
    if (el) {
      push("action", {
        tag: el.tagName.toLowerCase(),
        id: el.id || undefined,
        href: el.getAttribute("href")?.slice(0, 120) ?? undefined,
        path: location.pathname,
      });
    }
  }, true);
}

// Attribution: utm_source/medium/campaign from the landing URL — placed by
// Getuser in the links it distributes.
export function captureAttribution(): Record<string, string> {
  if (!isBrowser) return {};
  const p = new URLSearchParams(location.search);
  const utm: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign"]) {
    const v = p.get(k);
    if (v) utm[k] = v.slice(0, 64);
  }
  if (document.referrer && !document.referrer.startsWith(location.origin)) {
    try { utm.referrer_host = new URL(document.referrer).host; } catch { /* ignore */ }
  }
  return utm;
}

export function hookErrors(): void {
  if (!isBrowser) return;
  window.addEventListener("error", (e) =>
    push("error", { message: e.message?.slice(0, 300), source: e.filename?.slice(0, 200) }));
  window.addEventListener("unhandledrejection", (e) =>
    push("error", { message: String(e.reason).slice(0, 300), source: "unhandledrejection" }));
}

export function markCurrentPath(): void {
  lastPath = currentPath();
}
