import type { IdempotentOpts, RequestOpts } from "../client/options.js";
import { newIdempotencyKey, type Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** How a payment is (or was) tendered. */
export type PaymentMethod = "UPI" | "CARD" | "NET_BANKING" | "WALLET";

/** A payment. All money fields are integer minor units (paise for INR). */
export interface Payment {
  id: string;
  amountMinor: number;
  currency: string;
  method: string;
  status: string;
  providerPaymentId: string | null;
  ledgerEntryId: string | null;
}

/** The body of `payments.create`. `amountMinor`, `currency`, and `method` are required. */
export interface CreatePaymentInput {
  amountMinor: number;
  currency: string;
  method: PaymentMethod;
  description?: string;
  /** Dev/sandbox only: force the authorization to fail. */
  simulateFailure?: boolean;
}

/** The body of `payments.refund`. `amountMinor` is required (a partial or full refund, in minor units). */
export interface RefundInput {
  amountMinor: number;
  reason?: string;
}

/** A refund against a payment. */
export interface Refund {
  id: string;
  paymentId: string;
  amountMinor: number;
  status: string;
  ledgerEntryId: string | null;
}

/**
 * Payment acceptance — the core money-in path. `create` authorizes immediately;
 * `capture` and `refund` are idempotent (safe to replay with the same
 * Idempotency-Key) and post the ledger entry.
 */
export class PaymentsService {
  constructor(private readonly t: Transport) {}

  /** Authorizes a payment and resolves with it (HTTP 201). */
  create(input: CreatePaymentInput, opts?: RequestOpts): Promise<Payment> {
    requiredValue("amountMinor", input.amountMinor);
    required("currency", input.currency);
    requiredValue("method", input.method);
    return this.t.post<Payment>("/v1/payments", input, opts);
  }

  /** Fetches a payment by ID. */
  get(id: string, opts?: RequestOpts): Promise<Payment> {
    required("id", id);
    return this.t.get<Payment>(`/v1/payments/${encodeURIComponent(id)}`, opts);
  }

  /** Captures a previously authorized payment (idempotent) and posts to the ledger. */
  capture(id: string, opts: IdempotentOpts = {}): Promise<Payment> {
    required("id", id);
    const key = opts.idempotencyKey ?? newIdempotencyKey();
    return this.t.post<Payment>(`/v1/payments/${encodeURIComponent(id)}/capture`, undefined, {
      idempotent: true,
      headers: { "idempotency-key": key },
      signal: opts.signal,
    });
  }

  /** Refunds a payment, in full or in part (idempotent). Resolves with the new refund (HTTP 201). */
  refund(id: string, input: RefundInput, opts: IdempotentOpts = {}): Promise<Refund> {
    required("id", id);
    requiredValue("amountMinor", input.amountMinor);
    const key = opts.idempotencyKey ?? newIdempotencyKey();
    return this.t.post<Refund>(`/v1/payments/${encodeURIComponent(id)}/refund`, input, {
      idempotent: true,
      headers: { "idempotency-key": key },
      signal: opts.signal,
    });
  }

  /** Lists every refund issued against a payment. */
  listRefunds(id: string, opts?: RequestOpts): Promise<Refund[]> {
    required("id", id);
    return this.t.get<Refund[]>(`/v1/payments/${encodeURIComponent(id)}/refunds`, opts);
  }
}
