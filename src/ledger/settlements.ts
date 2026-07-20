import type { IdempotentOpts, RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** One line of a provider settlement report. */
export interface SettlementLineInput {
  /** The Qeet Pay payment ID, if known. */
  paymentId?: string;
  /** The provider's payment reference. */
  providerPaymentId?: string;
  grossMinor: number;
  feeMinor: number;
  taxMinor: number;
}

/** The body of `settlements.ingest`. `provider`, `providerSettlementId`, `currency`, and `items` are required. */
export interface IngestSettlementInput {
  provider: string;
  providerSettlementId: string;
  currency: string;
  /** ISO-8601 timestamp the provider settled. */
  settledAt?: string;
  /** The provider's own reported net, in minor units (used as a cross-check). */
  reportedNetMinor?: number;
  items: SettlementLineInput[];
}

/** A single reconciliation discrepancy. */
export interface Discrepancy {
  type: string;
  paymentId: string | null;
  providerPaymentId: string | null;
  expectedMinor: number | null;
  reportedMinor: number | null;
  detail: string;
}

/** The reconciliation result attached to a settlement. */
export interface Reconciliation {
  id: string;
  status: string;
  matchedCount: number;
  discrepancyCount: number;
  discrepancies: Discrepancy[];
}

/** An ingested provider settlement, with its money movement and reconciliation. */
export interface Settlement {
  id: string;
  provider: string;
  providerSettlementId: string;
  currency: string;
  grossAmountMinor: number;
  feeAmountMinor: number;
  taxAmountMinor: number;
  netAmountMinor: number;
  itemCount: number;
  status: string;
  ledgerEntryId: string | null;
  reconciliation: Reconciliation | null;
}

/** Settlements + reconciliation: ingest a provider settlement report, post the money movement, and reconcile it against captured payments. */
export class SettlementsService {
  constructor(private readonly t: Transport) {}

  /** Ingests a provider settlement report (idempotent), posts the money movement, and reconciles it (HTTP 201). */
  ingest(input: IngestSettlementInput, opts: IdempotentOpts = {}): Promise<Settlement> {
    required("provider", input.provider);
    required("providerSettlementId", input.providerSettlementId);
    required("currency", input.currency);
    const headers = opts.idempotencyKey ? { "idempotency-key": opts.idempotencyKey } : undefined;
    return this.t.post<Settlement>("/v1/settlements", input, { headers, signal: opts.signal });
  }

  /** Lists every ingested settlement. */
  list(opts?: RequestOpts): Promise<Settlement[]> {
    return this.t.get<Settlement[]>("/v1/settlements", opts);
  }

  /** Fetches a settlement (with its reconciliation) by ID. */
  get(id: string, opts?: RequestOpts): Promise<Settlement> {
    required("id", id);
    return this.t.get<Settlement>(`/v1/settlements/${encodeURIComponent(id)}`, opts);
  }
}
