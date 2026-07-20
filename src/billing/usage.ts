import type { IdempotentOpts, RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** The body of `billing.ingestUsage`. All fields are required. */
export interface IngestUsageInput {
  subscriptionId: string;
  metricKey: string;
  quantity: number;
}

/** Query window for a usage summary (`from`/`to` are ISO-8601 timestamps). */
export interface UsageSummaryQuery {
  metricKey: string;
  from: string;
  to: string;
}

/** Aggregated usage for a subscription over a window. */
export interface UsageSummary {
  subscriptionId: string;
  metricKey: string;
  totalQuantity: number;
  from: string;
  to: string;
}

/** Usage metering for usage-based plans. */
export class BillingService {
  constructor(private readonly t: Transport) {}

  /** Records a usage event for a subscription (idempotent via Idempotency-Key). */
  ingestUsage(input: IngestUsageInput, opts: IdempotentOpts = {}): Promise<void> {
    required("subscriptionId", input.subscriptionId);
    required("metricKey", input.metricKey);
    requiredValue("quantity", input.quantity);
    const headers = opts.idempotencyKey ? { "idempotency-key": opts.idempotencyKey } : undefined;
    return this.t.post<void>("/v1/billing/usage", input, { headers, signal: opts.signal });
  }

  /** Aggregates metered usage for a subscription over the `[from, to)` window. */
  getUsage(subscriptionId: string, query: UsageSummaryQuery, opts?: RequestOpts): Promise<UsageSummary> {
    required("subscriptionId", subscriptionId);
    required("metricKey", query.metricKey);
    required("from", query.from);
    required("to", query.to);
    return this.t.get<UsageSummary>(`/v1/billing/usage/${encodeURIComponent(subscriptionId)}`, {
      ...opts,
      query: { metricKey: query.metricKey, from: query.from, to: query.to },
    });
  }
}
