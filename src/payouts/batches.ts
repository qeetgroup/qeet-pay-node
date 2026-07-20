import type { IdempotentOpts, RequestOpts } from "../client/options.js";
import { newIdempotencyKey, type Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";
import type { PayoutRail } from "./payouts.js";

/** One instruction inside a bulk payout batch. */
export interface PayoutInstruction {
  amountMinor: number;
  rail: PayoutRail;
  destination: string;
  description?: string;
}

/** The body of `payoutBatches.create`. Every member is staged PENDING_APPROVAL. */
export interface CreatePayoutBatchInput {
  currency: string;
  description?: string;
  payouts: PayoutInstruction[];
}

/** One line of a payout batch, as returned in the full batch view. */
export interface PayoutBatchLine {
  id: string;
  amountMinor: number;
  rail: string;
  destination: string;
  status: string;
  ledgerEntryId: string | null;
}

/** The full view of a payout batch, including its member lines. */
export interface PayoutBatch {
  id: string;
  currency: string;
  status: string;
  totalCount: number;
  totalAmountMinor: number;
  paidCount: number;
  failedCount: number;
  description: string | null;
  payouts: PayoutBatchLine[];
}

/** A batch summary (no member lines), as returned by `list`. */
export interface PayoutBatchSummary {
  id: string;
  currency: string;
  status: string;
  totalCount: number;
  totalAmountMinor: number;
  paidCount: number;
  failedCount: number;
  description: string | null;
}

/** Options for creating a batch from a CSV upload. */
export interface CreateBatchFromCsvOptions extends RequestOpts {
  /** ISO currency for the whole batch (default "INR"). */
  currency?: string;
  description?: string;
}

/**
 * Bulk payouts. Create a batch from a JSON array (or a CSV upload); every
 * member is staged PENDING_APPROVAL. `approve` (idempotent) disburses the whole
 * batch; `reject` closes it.
 */
export class PayoutBatchesService {
  constructor(private readonly t: Transport) {}

  /** Creates a batch from a JSON array of instructions and resolves with the full batch (HTTP 201). */
  create(input: CreatePayoutBatchInput, opts?: RequestOpts): Promise<PayoutBatch> {
    required("currency", input.currency);
    return this.t.post<PayoutBatch>("/v1/payout-batches", input, opts);
  }

  /** Creates a batch from a raw CSV body (columns: amountMinor, rail, destination, description). */
  createFromCsv(csv: string, opts: CreateBatchFromCsvOptions = {}): Promise<PayoutBatch> {
    return this.t.post<PayoutBatch>("/v1/payout-batches/csv", undefined, {
      rawBody: csv,
      rawContentType: "text/csv",
      query: { currency: opts.currency, description: opts.description },
      signal: opts.signal,
    });
  }

  /** Lists batch summaries for the merchant. */
  list(opts?: RequestOpts): Promise<PayoutBatchSummary[]> {
    return this.t.get<PayoutBatchSummary[]>("/v1/payout-batches", opts);
  }

  /** Fetches a batch (with its member lines) by ID. */
  get(id: string, opts?: RequestOpts): Promise<PayoutBatch> {
    required("id", id);
    return this.t.get<PayoutBatch>(`/v1/payout-batches/${encodeURIComponent(id)}`, opts);
  }

  /** Maker-checker approval: disburses the whole batch (idempotent). */
  approve(id: string, opts: IdempotentOpts = {}): Promise<PayoutBatch> {
    required("id", id);
    const key = opts.idempotencyKey ?? newIdempotencyKey();
    return this.t.post<PayoutBatch>(`/v1/payout-batches/${encodeURIComponent(id)}/approve`, undefined, {
      idempotent: true,
      headers: { "idempotency-key": key },
      signal: opts.signal,
    });
  }

  /** Rejects a pending batch, closing it. */
  reject(id: string, opts?: RequestOpts): Promise<PayoutBatch> {
    required("id", id);
    return this.t.post<PayoutBatch>(`/v1/payout-batches/${encodeURIComponent(id)}/reject`, undefined, opts);
  }
}
