/** Per-call options accepted as the final argument of every resource method — cancellation, the Node analogue of Go's `context.Context`. */
export interface RequestOpts {
  signal?: AbortSignal;
}

/**
 * Per-call options for idempotent mutations (capture, approve, pay, ledger
 * post, settlement ingest, …). The backend de-duplicates by (merchant, key), so
 * reusing a key across your own retries makes them safe. If unset, the SDK
 * generates a random key and reuses it across the transport's own automatic
 * retries.
 */
export interface IdempotentOpts extends RequestOpts {
  idempotencyKey?: string;
}
