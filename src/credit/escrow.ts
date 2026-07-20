import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** An escrow agreement summary. */
export interface EscrowSummary {
  id: string;
  buyerRef: string;
  sellerRef: string;
  currency: string;
  amountMinor: number;
  releasedMinor: number;
  refundedMinor: number;
  remainingMinor: number;
  status: string;
  createdAt: string;
  closedAt: string | null;
}

/** One event (hold / release / refund) on an escrow agreement. */
export interface EscrowEvent {
  type: string;
  amountMinor: number;
  ledgerEntryId: string | null;
  note: string | null;
  createdAt: string;
}

/** An escrow agreement with its event history. */
export interface Escrow {
  escrow: EscrowSummary;
  events: EscrowEvent[];
}

/** The body of `escrow.hold`. `buyerRef`, `sellerRef`, `amountMinor`, and `currency` are required. */
export interface EscrowHoldInput {
  buyerRef: string;
  sellerRef: string;
  amountMinor: number;
  currency: string;
  description?: string;
}

/** The body of `escrow.release` / `escrow.refund`. `amountMinor` is required (a partial or full movement). */
export interface EscrowMovementInput {
  amountMinor: number;
  note?: string;
}

/** Conditional escrow: hold buyer funds, then release-to-seller or refund-to-buyer. */
export class EscrowService {
  constructor(private readonly t: Transport) {}

  /** Holds buyer funds in escrow (HTTP 201). */
  hold(input: EscrowHoldInput, opts?: RequestOpts): Promise<Escrow> {
    required("buyerRef", input.buyerRef);
    required("sellerRef", input.sellerRef);
    requiredValue("amountMinor", input.amountMinor);
    required("currency", input.currency);
    return this.t.post<Escrow>("/v1/escrow", input, opts);
  }

  /** Lists every escrow agreement. */
  list(opts?: RequestOpts): Promise<EscrowSummary[]> {
    return this.t.get<EscrowSummary[]>("/v1/escrow", opts);
  }

  /** Fetches an escrow agreement (with events) by ID. */
  get(escrowId: string, opts?: RequestOpts): Promise<Escrow> {
    required("escrowId", escrowId);
    return this.t.get<Escrow>(`/v1/escrow/${encodeURIComponent(escrowId)}`, opts);
  }

  /** Releases funds to the seller (partial or full). */
  release(escrowId: string, input: EscrowMovementInput, opts?: RequestOpts): Promise<Escrow> {
    required("escrowId", escrowId);
    requiredValue("amountMinor", input.amountMinor);
    return this.t.post<Escrow>(`/v1/escrow/${encodeURIComponent(escrowId)}/release`, input, opts);
  }

  /** Refunds funds to the buyer (partial or full). */
  refund(escrowId: string, input: EscrowMovementInput, opts?: RequestOpts): Promise<Escrow> {
    required("escrowId", escrowId);
    requiredValue("amountMinor", input.amountMinor);
    return this.t.post<Escrow>(`/v1/escrow/${encodeURIComponent(escrowId)}/refund`, input, opts);
  }
}
