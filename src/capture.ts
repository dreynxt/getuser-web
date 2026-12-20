import { isBrowser } from "./config.js";
import { push } from "./transport.js";
import { scrubUrl } from "./privacy.js";

// Autocapture: screens, actions and errors are collected without any
// instrumentation work. Names stay minimal and anonymous — a tag and an id,
// never user content. Every hook registers an unhook so destroy() leaves
// the page exactly as it found it.

let lastPath = "";
const cleanups: Array<() => void> = [];

function on(target: EventTarget, name: string, fn: EventListener,
           opts?: boolean | AddEventListenerOptions): void {
  target.addEventListener(name, fn, opts);
  cleanups.push(() => target.removeEventListener(name, fn, opts));
}

export function currentPath(): string {
  return isBrowser ? scrubUrl(location.pathname + location.search) : "/";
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
  const originals: Partial<Record<"pushState" | "replaceState", History["pushState"]>> = {};
  for (const name of ["pushState", "replaceState"] as const) {
    const original = history[name];
    originals[name] = original;
    history[name] = function (this: History, ...args: Parameters<History["pushState"]>) {
      const out = original.apply(this, args);
      emit();
      return out;
    } as History["pushState"];
    cleanups.push(() => { history[name] = originals[name] as History["pushState"]; });
  }
  on(window, "hashchange", emit);
  on(window, "popstate", emit);
}

export function hookActions(): void {
  if (!isBrowser) return;
  on(document, "click", ((e: Event) => {
    const me = e as MouseEvent;
    const declared = (me.target as HTMLElement).closest?.("[data-gu-action]");
    if (declared) {
      push("action", { name: declared.getAttribute("data-gu-action"), path: location.pathname });
      return;
    }
    const el = (me.target as HTMLElement).closest?.("a, button, [role=button], input[type=submit]");
    if (el) {
      push("action", {
        tag: el.tagName.toLowerCase(),
        id: el.id || undefined,
        href: el.getAttribute("href") ?? undefined,
        path: location.pathname,
      });
    }
  }) as EventListener, true);
}

// Attribution: utm_source/medium/campaign from the landing URL — placed by
// Getuser in the links it distributes. Everything else is stripped.
export function captureAttribution(): Record<string, string> {
  if (!isBrowser) return {};
  const p = new URLSearchParams(location.search);
  const utm: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gu_ref", "gu_act"]) {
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
  on(window, "error", ((e: Event) => {
    const ev = e as ErrorEvent;
    push("error", { message: ev.message, source: ev.filename });
  }) as EventListener);
  on(window, "unhandledrejection", ((e: Event) => {
    push("error", { message: String((e as PromiseRejectionEvent).reason), source: "unhandledrejection" });
  }) as EventListener);
}

export function markCurrentPath(): void {
  lastPath = currentPath();
}

/** Remove every listener and undo history patching — the page goes back
 * to exactly what it was before init(). */
export function unhookAll(): void {
  for (const fn of cleanups.splice(0)) {
    try { fn(); } catch { /* page already gone */ }
  }
}
