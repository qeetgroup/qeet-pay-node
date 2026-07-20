import type { IdempotentOpts, RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** A chart-of-accounts entry. */
export interface Account {
  id: string;
  code: string;
  type: string;
  currency: string;
}

/** The signed balance of an account, in minor units. */
export interface AccountBalance {
  accountId: string;
  balanceMinor: number;
}

/** The side of a double-entry ledger line. */
export type Direction = "DEBIT" | "CREDIT";

/** One line of a double-entry journal. Debits must equal credits across all lines. */
export interface LedgerLineInput {
  accountId: string;
  direction: Direction;
  amountMinor: number;
}

/** The body of `ledger.postEntry`. A balanced set of debit/credit lines. */
export interface PostEntryInput {
  description: string;
  currency: string;
  lines: LedgerLineInput[];
}

/** The ID of a newly posted journal entry. */
export interface PostedEntry {
  entryId: string;
}

/** The append-only double-entry ledger — the platform's crown jewel. */
export class LedgerService {
  constructor(private readonly t: Transport) {}

  /** Lists the merchant's chart of accounts. */
  listAccounts(opts?: RequestOpts): Promise<Account[]> {
    return this.t.get<Account[]>("/v1/ledger/accounts", opts);
  }

  /** Reads the current balance of an account. */
  balance(accountId: string, opts?: RequestOpts): Promise<AccountBalance> {
    required("accountId", accountId);
    return this.t.get<AccountBalance>(`/v1/ledger/accounts/${encodeURIComponent(accountId)}/balance`, opts);
  }

  /**
   * Posts a balanced journal entry (idempotent). The backend rejects the entry
   * unless Σdebits = Σcredits. Resolves with the new entry's ID (HTTP 201).
   */
  postEntry(input: PostEntryInput, opts: IdempotentOpts = {}): Promise<PostedEntry> {
    required("description", input.description);
    required("currency", input.currency);
    const headers = opts.idempotencyKey ? { "idempotency-key": opts.idempotencyKey } : undefined;
    return this.t.post<PostedEntry>("/v1/ledger/entries", input, { headers, signal: opts.signal });
  }
}
