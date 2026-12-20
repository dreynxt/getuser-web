// Getuser Network (SWE-64 / GU-036C) — render opt-in recommendation
// cards into declared host slots. Everything here is anonymous: the
// public token identifies the *project*, cards carry a referral key —
// never a user identity. Sponsored is always labeled.

import { state, isBrowser, log } from "./config.js";

export interface NetworkCard {
  id: string;
  slot: string;
  sponsored: boolean;
  guest: { name?: string; url?: string };
  referral_url: string;
  measured: { impressions: number; clicks: number };
}

async function post(path: string, body: unknown): Promise<unknown> {
  const cfg = state.cfg;
  if (!cfg) return null;
  const res = await fetch(`${cfg.endpoint}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${cfg.token}`,
    },
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) return null;
  return res.json().catch(() => null);
}

function track(recommendationId: string, kind: "impression" | "click"): void {
  void post("/v1/network/events",
            { recommendation_id: recommendationId, kind });
}

/**
 * Fetch live recommendation cards for the project's slots and render
 * them into `container` (an element or a selector). Cards are labeled
 * "Sponsored" and link through the opaque referral hop — the click is
 * counted, no visitor identity is shared. Returns the rendered cards.
 */
export async function renderRecommendations(
  container: string | HTMLElement,
  slot?: string,
): Promise<NetworkCard[]> {
  if (!isBrowser || !state.cfg) return [];
  const el = typeof container === "string"
    ? document.querySelector<HTMLElement>(container)
    : container;
  const res = await post(
    `/v1/network/decisions${slot ? `?slot=${encodeURIComponent(slot)}` : ""}`,
    {},
  ) as { cards?: NetworkCard[] } | null;
  const cards = res?.cards ?? [];
  if (!el || !cards.length) return cards;

  for (const card of cards) {
    const a = document.createElement("a");
    a.href = `${state.cfg.endpoint}${card.referral_url}`;
    a.rel = "sponsored noopener";
    a.dataset.guNetwork = card.id;
    a.style.cssText =
      "display:block;padding:8px 12px;border:1px solid #ddd;"
      + "border-radius:6px;text-decoration:none;color:inherit;"
      + "font-size:13px;margin:4px 0";
    const label = document.createElement("span");
    label.textContent = "Sponsored";
    label.style.cssText =
      "font-size:10px;text-transform:uppercase;letter-spacing:.05em;"
      + "color:#888;margin-right:6px";
    a.appendChild(label);
    a.appendChild(document.createTextNode(card.guest.name ?? "Recommended"));
    a.addEventListener("click", () => track(card.id, "click"));
    el.appendChild(a);
    track(card.id, "impression");
  }
  log(`network: rendered ${cards.length} card(s)`);
  return cards;
}
