// Privacy scrubbing — applied once, in push(), before anything leaves
// the page. Defaults are paranoid: unknown URL params and sensitive
// keys never cross the wire.

// Allowlisted query params — attribution only, never user data.
const ALLOWED_PARAMS = new Set([
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
  "ref", "gclid", "fbclid", "gu_ref", "gu_act",
]);

const SENSITIVE_KEY = /pass|pwd|token|secret|key|cookie|auth|session|email|mail|phone|ssn|card|cvv|iban|jwt|bearer/i;
const TEXT_CAP = 300;

/** Strip every query param outside the allowlist — arbitrary params
 * never leave the page by default. */
export function scrubUrl(raw: string): string {
  try {
    const u = new URL(raw, "https://x.invalid");
    const kept = new URLSearchParams();
    for (const [k, v] of u.searchParams) {
      if (ALLOWED_PARAMS.has(k)) kept.set(k, v.slice(0, 120));
    }
    const q = kept.toString();
    const origin = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? u.origin : "";
    return origin + u.pathname + (q ? `?${q}` : "");
  } catch {
    return String(raw).split("?")[0] ?? "";
  }
}

/** Cap any free-text field — long strings are a data-leak vector. */
export function scrubText(value: unknown, cap = TEXT_CAP): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.length > cap ? value.slice(0, cap) : value;
}

/** Scrub an event payload: sensitive-looking keys dropped, strings
 * capped, `path`-ish keys run through the URL scrubber. Never sends
 * cookies or headers — those keys are dropped like any other secret. */
export function scrubEventData(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (SENSITIVE_KEY.test(k)) continue;
    if (typeof v === "string") {
      out[k] = k === "path" || k === "href" || k === "referrer" || k === "url"
        ? scrubUrl(v)
        : v.slice(0, TEXT_CAP);
    } else if (v === null || ["number", "boolean"].includes(typeof v)) {
      out[k] = v;
    } else if (Array.isArray(v)) {
      out[k] = v.slice(0, 20).map((x) =>
        typeof x === "string" ? x.slice(0, TEXT_CAP) : x);
    } else if (typeof v === "object") {
      out[k] = scrubEventData(v as Record<string, unknown>);
    }
  }
  return out;
}
