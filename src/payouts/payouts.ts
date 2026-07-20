import type { IdempotentOpts, RequestOpts } from "../client/options.js";
import { newIdempotencyKey, type Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** The disbursement rail a payout travels on. */
export type PayoutRail = "UPI" | "IMPS" | "NEFT" | "RTGS";

/** A single payout. All money fields are integer minor units. */
export interface Payout {
  id: string;
  amountMinor: number;
  currency: string;
  rail: string;
  status: string;
  ledgerEntryId: string | null;
}

/** The body of `payouts.create`. Staged PENDING_APPROVAL — call `approve` to disburse. */
export interface CreatePayoutInput {
  amountMinor: number;
  currency: string;
  rail: PayoutRail;
  /** The beneficiary handle (VPA, or `account@ifsc` for bank rails). */
  destination: string;
  description?: string;
}

/**
 * Payouts (money-out). `create` stages a payout PENDING_APPROVAL; `approve`
 * (idempotent) is the maker-checker step that disburses and posts to the
 * ledger; `reject` closes it.
 */
export class PayoutsService {
  constructor(private readonly t: Transport) {}

  /** Stages a payout for approval and resolves with it (HTTP 201). */
  create(input: CreatePayoutInput, opts?: RequestOpts): Promise<Payout> {
    requiredValue("amountMinor", input.amountMinor);
    required("currency", input.currency);
    requiredValue("rail", input.rail);
    required("destination", input.destination);
    return this.t.post<Payout>("/v1/payouts", input, opts);
  }

  /** Fetches a payout by ID. */
  get(id: string, opts?: RequestOpts): Promise<Payout> {
    required("id", id);
    return this.t.get<Payout>(`/v1/payouts/${encodeURIComponent(id)}`, opts);
  }

  /** Maker-checker approval: disburses the payout and posts to the ledger (idempotent). */
  approve(id: string, opts: IdempotentOpts = {}): Promise<Payout> {
    required("id", id);
    const key = opts.idempotencyKey ?? newIdempotencyKey();
    return this.t.post<Payout>(`/v1/payouts/${encodeURIComponent(id)}/approve`, undefined, {
      idempotent: true,
      headers: { "idempotency-key": key },
      signal: opts.signal,
    });
  }

  /** Rejects a pending payout, closing it. */
  reject(id: string, opts?: RequestOpts): Promise<Payout> {
    required("id", id);
    return this.t.post<Payout>(`/v1/payouts/${encodeURIComponent(id)}/reject`, undefined, opts);
  }
}
