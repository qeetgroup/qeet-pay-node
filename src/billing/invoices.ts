import type { IdempotentOpts, RequestOpts } from "../client/options.js";
import { newIdempotencyKey, type Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** A subscription invoice. */
export interface Invoice {
  id: string;
  subscriptionId: string;
  amountMinor: number;
  currency: string;
  status: string;
  ledgerEntryId: string | null;
}

/** Reads and pays subscription invoices. */
export class InvoicesService {
  constructor(private readonly t: Transport) {}

  /** Fetches an invoice by ID. */
  get(id: string, opts?: RequestOpts): Promise<Invoice> {
    required("id", id);
    return this.t.get<Invoice>(`/v1/invoices/${encodeURIComponent(id)}`, opts);
  }

  /** Pays an invoice (idempotent) and posts to the ledger. */
  pay(id: string, opts: IdempotentOpts = {}): Promise<Invoice> {
    required("id", id);
    const key = opts.idempotencyKey ?? newIdempotencyKey();
    return this.t.post<Invoice>(`/v1/invoices/${encodeURIComponent(id)}/pay`, undefined, {
      idempotent: true,
      headers: { "idempotency-key": key },
      signal: opts.signal,
    });
  }
}
