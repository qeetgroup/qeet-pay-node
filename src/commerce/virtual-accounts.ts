import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** A per-customer virtual account for auto-reconciled B2B collection. */
export interface VirtualAccount {
  id: string;
  customerRef: string;
  vaNumber: string;
  ifsc: string;
  status: string;
  createdAt: string;
  closedAt: string | null;
}

/** An inbound credit into a virtual account (auto-reconciled by bank UTR). */
export interface VirtualAccountCredit {
  id: string;
  vaId: string;
  amountMinor: number;
  currency: string;
  utr: string;
  payerName: string | null;
  payerRef: string | null;
  ledgerEntryId: string | null;
  creditedAt: string;
}

/** A virtual account with its credit history. */
export interface VirtualAccountWithCredits {
  account: VirtualAccount;
  credits: VirtualAccountCredit[];
}

/** The body of `virtualAccounts.record`. `amountMinor`, `currency`, and `utr` are required. */
export interface RecordCreditInput {
  amountMinor: number;
  currency: string;
  /** The bank UTR — the credit is idempotent on this reference. */
  utr: string;
  payerName?: string;
  payerRef?: string;
}

/** Virtual accounts: mint a per-customer VA and record inbound credits (auto-reconciled by UTR). */
export class VirtualAccountsService {
  constructor(private readonly t: Transport) {}

  /** Mints a virtual account for a customer (HTTP 201). */
  mint(customerRef: string, opts?: RequestOpts): Promise<VirtualAccount> {
    required("customerRef", customerRef);
    return this.t.post<VirtualAccount>("/v1/virtual-accounts", { customerRef }, opts);
  }

  /** Lists every virtual account. */
  list(opts?: RequestOpts): Promise<VirtualAccount[]> {
    return this.t.get<VirtualAccount[]>("/v1/virtual-accounts", opts);
  }

  /** Fetches a virtual account (with credits) by ID. */
  get(vaId: string, opts?: RequestOpts): Promise<VirtualAccountWithCredits> {
    required("vaId", vaId);
    return this.t.get<VirtualAccountWithCredits>(`/v1/virtual-accounts/${encodeURIComponent(vaId)}`, opts);
  }

  /** Closes a virtual account. */
  close(vaId: string, opts?: RequestOpts): Promise<VirtualAccount> {
    required("vaId", vaId);
    return this.t.post<VirtualAccount>(`/v1/virtual-accounts/${encodeURIComponent(vaId)}/close`, undefined, opts);
  }

  /** Records an inbound credit into a virtual account (idempotent on the bank UTR) (HTTP 201). */
  record(vaId: string, input: RecordCreditInput, opts?: RequestOpts): Promise<VirtualAccountCredit> {
    required("vaId", vaId);
    requiredValue("amountMinor", input.amountMinor);
    required("currency", input.currency);
    required("utr", input.utr);
    return this.t.post<VirtualAccountCredit>(`/v1/virtual-accounts/${encodeURIComponent(vaId)}/credits`, input, opts);
  }
}
