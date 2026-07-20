/**
 * Optional per-request observability hook, invoked once per call after the
 * retry loop settles (success or final failure). Never blocks or alters the
 * request/response — implement it for structured logging or metrics, not
 * control flow. Leaving it unset is a no-op — no logging dependency is baked
 * into the core SDK.
 */
export interface Logger {
  logRequest(info: { method: string; path: string; status: number; durationMs: number; requestId?: string }): void;
}

/**
 * Money in Qeet Pay is always an integer count of the currency's minor unit
 * (paise for INR) — never a float. A field named like `amountMinor` of type
 * `number` therefore holds paise: ₹1,499.00 is `149900`. All amounts stay in
 * minor units end-to-end; convert to rupees only for display.
 */
export type MinorUnits = number;

/** The result of a create call that returns just the new resource's ID. */
export interface CreatedResource {
  id: string;
}
