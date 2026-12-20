export interface GetuserConfig {
  /** Project id, returned by `getuser init`. */
  id: string;
  /** Publishable SDK token, prefixed gu_pub_. */
  token: string;
  /** Public ingestion endpoint. Defaults to the Getuser edge. */
  endpoint?: string;
  /** true = the user consented → anon id persists across sessions (localStorage). */
  consent?: boolean;
  /** true = the user opted out — identity is never persisted, a fresh
   * anonymous id is used per page load. */
  optOut?: boolean;
  debug?: boolean;
}

export interface BufferedEvent {
  event_id: string;
  kind: "session" | "screen" | "action" | "error" | "purchase";
  platform: "web";
  anon_id: string;
  occurred_at: string;
  data: Record<string, unknown>;
}

export type ResolvedConfig = Required<Pick<GetuserConfig, "id" | "token">> &
  Pick<GetuserConfig, "endpoint" | "consent" | "optOut" | "debug">;

// Module state — a singleton by design: one tracker per page.
export const state: {
  cfg: ResolvedConfig | null;
  anonId: string;
} = { cfg: null, anonId: "" };

export const isBrowser = typeof window !== "undefined" && typeof document !== "undefined";

export function log(...args: unknown[]): void {
  if (state.cfg?.debug) console.debug("[getuser]", ...args);
}
