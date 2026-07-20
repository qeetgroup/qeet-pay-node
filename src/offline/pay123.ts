import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required, requiredValue } from "@/utils/validation.js";

/** A UPI 123PAY (feature-phone) payment intent. All money fields are integer minor units. */
export interface Pay123Intent {
  id: string;
  payerMobile: string;
  amountMinor: number;
  currency: string;
  status: string;
  ledgerEntryId: string | null;
  createdAt: string;
  confirmedAt: string | null;
}

/** The body of `offline.pay123.create`. `payerMobile` and `amountMinor` are required. */
export interface CreatePay123IntentInput {
  payerMobile: string;
  amountMinor: number;
  currency?: string;
}

/** UPI 123PAY — feature-phone payment intents (IVR / missed-call / on-device). */
export class Pay123Service {
  constructor(private readonly t: Transport) {}

  /** Lists every 123PAY intent. */
  list(opts?: RequestOpts): Promise<Pay123Intent[]> {
    return this.t.get<Pay123Intent[]>("/v1/offline/123pay/intents", opts);
  }

  /** Creates a 123PAY payment intent. */
  create(input: CreatePay123IntentInput, opts?: RequestOpts): Promise<Pay123Intent> {
    required("payerMobile", input.payerMobile);
    requiredValue("amountMinor", input.amountMinor);
    return this.t.post<Pay123Intent>("/v1/offline/123pay/intents", input, opts);
  }

  /** Confirms a 123PAY intent, posting to the ledger. */
  confirm(intentId: string, opts?: RequestOpts): Promise<Pay123Intent> {
    required("intentId", intentId);
    return this.t.post<Pay123Intent>(`/v1/offline/123pay/intents/${encodeURIComponent(intentId)}/confirm`, undefined, opts);
  }
}
