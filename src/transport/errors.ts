import { ApiError } from "../errors/index.js";
import { retryAfterMs } from "./retry.js";

/** The shape of a Qeet Pay RFC-7807 problem document (Spring `ProblemDetail` + extensions). */
interface ProblemDocument {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  /** Extension property set by the validation handler: `{ "<field>": "<message>" }`. */
  errors?: Record<string, string>;
  /** Extension property some handlers set; used as the error `code` when present. */
  code?: string;
}

/**
 * Maps a non-2xx response body to an `ApiError`. Qeet Pay speaks RFC-7807
 * `application/problem+json`: `{"type","title","status","detail","instance"}`
 * plus an `errors` map on validation failures. The human message is taken from
 * `detail` (falling back to `title`, then the raw body). A body that isn't JSON
 * at all (a proxy's text/HTML error page) still produces a usable `ApiError`
 * from the trimmed raw text.
 */
export function parseErrorBody(status: number, body: string, res: Response): ApiError {
  let problem: ProblemDocument = {};
  try {
    const parsed = JSON.parse(body) as ProblemDocument & { error?: string; message?: string };
    problem = parsed;
    // Some non-RFC-7807 fallbacks (e.g. a plain `{"error":...}` from a proxy).
    if (!problem.detail && typeof parsed.error === "string") problem.detail = parsed.error;
    if (!problem.detail && typeof parsed.message === "string") problem.detail = parsed.message;
  } catch {
    // non-JSON body (e.g. an HTML/text error page from a proxy) — fall through
  }

  let message = problem.detail ?? problem.title ?? body.trim();
  if (!message) message = `request failed with status ${status}`;

  const type = problem.type && problem.type !== "about:blank" ? problem.type : undefined;
  let code = problem.code;
  if (!code) code = type ? codeFromType(type) : `http_${status}`;

  const requestId = res.headers.get("x-request-id") ?? undefined;
  const retryAfter = retryAfterMs(res.headers);
  return new ApiError({
    status,
    code,
    message,
    requestId,
    title: problem.title,
    detail: problem.detail,
    type: problem.type,
    instance: problem.instance,
    errors: problem.errors && typeof problem.errors === "object" ? problem.errors : undefined,
    retryAfterSeconds: retryAfter > 0 ? Math.round(retryAfter / 1000) : undefined,
  });
}

/** Derives a short `code` from a problem `type` URI: the last non-empty path segment. */
function codeFromType(type: string): string {
  const trimmed = type.replace(/[/#]+$/, "");
  const seg = trimmed.split(/[/#]/).pop();
  return seg && seg.length > 0 ? seg : type;
}
