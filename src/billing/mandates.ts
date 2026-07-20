import type { IdempotentOpts, RequestOpts } from "../client/options.js";
import { newIdempotencyKey, type Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** The mandate rail. */
export type MandateType = "UPI_AUTOPAY" | "NACH";

/** How often a mandate may be debited. */
export type MandateFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY" | "AS_PRESENTED";

/** A recurring-debit mandate. `startDate`/`endDate` are ISO dates (`YYYY-MM-DD`). */
export interface Mandate {
  id: string;
  customerId: string | null;
  type: string;
  limitMinor: number;
  currency: string;
  frequency: string;
  startDate: string;
  endDate: string | null;
  status: string;
  providerMandateId: string | null;
}

/** A single debit taken against a mandate. */
export interface MandateDebit {
  id: string;
  mandateId: string;
  amountMinor: number;
  currency: string;
  status: string;
  ledgerEntryId: string | null;
}

/** The body of `mandates.create`. `customerRef`, `type`, `limitMinor`, `frequency`, and `startDate` are required. */
export interface CreateMandateInput {
  customerRef: string;
  type: MandateType;
  /** The per-debit cap in minor units. */
  limitMinor: number;
  /** Defaults to "INR" server-side. */
  currency?: string;
  frequency: MandateFrequency;
  /** ISO date `YYYY-MM-DD`. */
  startDate: string;
  /** ISO date `YYYY-MM-DD`. */
  endDate?: string;
}

/** The body of `mandates.debit`. `amountMinor` is required. */
export interface MandateDebitInput {
  amountMinor: number;
  description?: string;
}

/** Recurring-debit mandates: create → activate → (pause) → revoke, and idempotent `debit`. */
export class MandatesService {
  constructor(private readonly t: Transport) {}

  /** Creates a mandate and resolves with it (HTTP 201). */
  create(input: CreateMandateInput, opts?: RequestOpts): Promise<Mandate> {
    required("customerRef", input.customerRef);
    requiredValue("type", input.type);
    requiredValue("limitMinor", input.limitMinor);
    requiredValue("frequency", input.frequency);
    required("startDate", input.startDate);
    return this.t.post<Mandate>("/v1/mandates", input, opts);
  }

  /** Lists every mandate for the merchant. */
  list(opts?: RequestOpts): Promise<Mandate[]> {
    return this.t.get<Mandate[]>("/v1/mandates", opts);
  }

  /** Fetches a mandate by ID. */
  get(id: string, opts?: RequestOpts): Promise<Mandate> {
    required("id", id);
    return this.t.get<Mandate>(`/v1/mandates/${encodeURIComponent(id)}`, opts);
  }

  /** Activates a mandate, optionally recording the provider's mandate reference. */
  activate(id: string, providerMandateId?: string, opts?: RequestOpts): Promise<Mandate> {
    required("id", id);
    const body = providerMandateId ? { providerMandateId } : undefined;
    return this.t.post<Mandate>(`/v1/mandates/${encodeURIComponent(id)}/activate`, body, opts);
  }

  /** Pauses a mandate. */
  pause(id: string, opts?: RequestOpts): Promise<Mandate> {
    required("id", id);
    return this.t.post<Mandate>(`/v1/mandates/${encodeURIComponent(id)}/pause`, undefined, opts);
  }

  /** Revokes a mandate permanently. */
  revoke(id: string, opts?: RequestOpts): Promise<Mandate> {
    required("id", id);
    return this.t.post<Mandate>(`/v1/mandates/${encodeURIComponent(id)}/revoke`, undefined, opts);
  }

  /** Takes a debit against a mandate (idempotent) and posts to the ledger (HTTP 201). */
  debit(id: string, input: MandateDebitInput, opts: IdempotentOpts = {}): Promise<MandateDebit> {
    required("id", id);
    requiredValue("amountMinor", input.amountMinor);
    const key = opts.idempotencyKey ?? newIdempotencyKey();
    return this.t.post<MandateDebit>(`/v1/mandates/${encodeURIComponent(id)}/debit`, input, {
      idempotent: true,
      headers: { "idempotency-key": key },
      signal: opts.signal,
    });
  }

  /** Lists every debit taken against a mandate. */
  listDebits(id: string, opts?: RequestOpts): Promise<MandateDebit[]> {
    required("id", id);
    return this.t.get<MandateDebit[]>(`/v1/mandates/${encodeURIComponent(id)}/debits`, opts);
  }
}
