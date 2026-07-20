/**
 * Thrown for every failed API call. Inspect `status`/`code`, or use the `is*`
 * predicates. Qeet Pay speaks RFC-7807 `application/problem+json`, so `title`,
 * `detail`, `type`, and `instance` carry the server's problem document, and
 * `errors` carries the per-field validation map when the backend rejects a
 * request body. Unlike a Go SDK's `(result, error)` tuples, the Node SDK
 * follows JS convention: every method returns a `Promise<T>` and rejects with
 * an `ApiError` on failure.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  /** The RFC-7807 `title` (a short, human-readable summary of the problem type). */
  readonly title?: string;
  /** The RFC-7807 `detail` (a human-readable explanation specific to this occurrence). */
  readonly detail?: string;
  /** The RFC-7807 `type` URI identifying the problem type (`about:blank` when unset). */
  readonly type?: string;
  /** The RFC-7807 `instance` URI identifying this specific occurrence. */
  readonly instance?: string;
  /** Per-field validation messages from a 400 (`{ amountMinor: "must be greater than 0" }`). */
  readonly errors?: Record<string, string>;
  /** Set on 429 responses when the server provided a Retry-After header. */
  readonly retryAfterSeconds?: number;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    requestId?: string;
    title?: string;
    detail?: string;
    type?: string;
    instance?: string;
    errors?: Record<string, string>;
    retryAfterSeconds?: number;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.status = params.status;
    this.code = params.code;
    this.requestId = params.requestId;
    this.title = params.title;
    this.detail = params.detail;
    this.type = params.type;
    this.instance = params.instance;
    this.errors = params.errors;
    this.retryAfterSeconds = params.retryAfterSeconds;
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  isBadRequest(): boolean {
    return this.status === 400;
  }

  isUnauthorized(): boolean {
    return this.status === 401;
  }

  isForbidden(): boolean {
    return this.status === 403;
  }

  isNotFound(): boolean {
    return this.status === 404;
  }

  /** A 409 — a resource is in the wrong state for this operation (e.g. capturing an already-captured payment). */
  isConflict(): boolean {
    return this.status === 409;
  }

  isRateLimited(): boolean {
    return this.status === 429;
  }

  override toString(): string {
    const req = this.requestId ? `, request ${this.requestId}` : "";
    return `ApiError: ${this.message} (status ${this.status}, code "${this.code}"${req})`;
  }
}

/** Thrown when the request never reached the server (DNS, TCP, TLS, abort). */
export class NetworkError extends ApiError {
  constructor(message: string, cause?: unknown) {
    super({ status: 0, code: "network_error", message });
    this.name = "NetworkError";
    this.cause = cause;
    Object.setPrototypeOf(this, NetworkError.prototype);
  }
}
