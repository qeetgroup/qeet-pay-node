import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";
import type { PaymentMethod } from "./payments.js";

/** A shareable payment link. `amountMinor` is null for open-amount links (the payer enters it). */
export interface PaymentLink {
  id: string;
  code: string;
  title: string;
  amountMinor: number | null;
  currency: string;
  reference: string | null;
  status: string;
  paymentId: string | null;
  expiresAt: string | null;
  createdAt: string;
  paidAt: string | null;
}

/** The body of `paymentLinks.create`. Omit `amountMinor` for an open-amount link. */
export interface CreatePaymentLinkInput {
  title: string;
  /** Fixed link amount in minor units. Omit for an open-amount link (payer enters it). */
  amountMinor?: number;
  currency: string;
  reference?: string;
  /** ISO-8601 expiry timestamp. */
  expiresAt?: string;
}

/** The body of `paymentLinks.pay`. `amountMinor` is required only for open-amount links. */
export interface PayPaymentLinkInput {
  method: PaymentMethod;
  amountMinor?: number;
  simulateFailure?: boolean;
}

/**
 * Payment links — create a shareable link (fixed or open amount), then read /
 * list / cancel it, or pay it by its code (which captures a real payment).
 */
export class PaymentLinksService {
  constructor(private readonly t: Transport) {}

  /** Creates a payment link (HTTP 201). */
  create(input: CreatePaymentLinkInput, opts?: RequestOpts): Promise<PaymentLink> {
    required("title", input.title);
    required("currency", input.currency);
    return this.t.post<PaymentLink>("/v1/payment-links", input, opts);
  }

  /** Lists every payment link for the merchant. */
  list(opts?: RequestOpts): Promise<PaymentLink[]> {
    return this.t.get<PaymentLink[]>("/v1/payment-links", opts);
  }

  /** Fetches a payment link by its ID. */
  get(linkId: string, opts?: RequestOpts): Promise<PaymentLink> {
    required("linkId", linkId);
    return this.t.get<PaymentLink>(`/v1/payment-links/${encodeURIComponent(linkId)}`, opts);
  }

  /** Pays a link by its public `code`, capturing a real payment. */
  pay(code: string, input: PayPaymentLinkInput, opts?: RequestOpts): Promise<PaymentLink> {
    required("code", code);
    requiredValue("method", input.method);
    return this.t.post<PaymentLink>(`/v1/payment-links/${encodeURIComponent(code)}/pay`, input, opts);
  }

  /** Cancels a link (by ID) so it can no longer be paid. */
  cancel(linkId: string, opts?: RequestOpts): Promise<PaymentLink> {
    required("linkId", linkId);
    return this.t.post<PaymentLink>(`/v1/payment-links/${encodeURIComponent(linkId)}/cancel`, undefined, opts);
  }
}
