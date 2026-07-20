import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required } from "@/utils/validation.js";

/** A configured accounting-software integration (e.g. Tally, Zoho Books). */
export interface AccountingConnection {
  id: string;
  target: string;
  enabled: boolean;
  webhookUrl: string | null;
  zohoOrganizationId: string | null;
  updatedAt: string;
}

/** The body of `accounting.upsertConnection`. `target` is required. */
export interface UpsertConnectionInput {
  /** The accounting target, e.g. "TALLY" or "ZOHO_BOOKS". */
  target: string;
  enabled?: boolean;
  webhookUrl?: string;
  zohoOrganizationId?: string;
}

/** A journal/ledger export job for an accounting target. */
export interface AccountingExport {
  id: string;
  target: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  recordCount: number;
  externalRef: string | null;
  detail: string | null;
  createdAt: string;
}

/** The body of `accounting.createExport`. All fields are required (ISO-8601 timestamps). */
export interface CreateExportInput {
  target: string;
  periodStart: string;
  periodEnd: string;
}

/**
 * Accounting integrations — connect accounting software and export journal
 * entries for a period, then download the generated file.
 */
export class AccountingService {
  constructor(private readonly t: Transport) {}

  /** Lists every accounting connection. */
  listConnections(opts?: RequestOpts): Promise<AccountingConnection[]> {
    return this.t.get<AccountingConnection[]>("/v1/accounting/connections", opts);
  }

  /** Creates or updates the connection for a target (upsert, keyed by target). */
  upsertConnection(input: UpsertConnectionInput, opts?: RequestOpts): Promise<AccountingConnection> {
    required("target", input.target);
    return this.t.put<AccountingConnection>("/v1/accounting/connections", input, opts);
  }

  /** Lists every export job. */
  listExports(opts?: RequestOpts): Promise<AccountingExport[]> {
    return this.t.get<AccountingExport[]>("/v1/accounting/exports", opts);
  }

  /** Kicks off an export of journal entries for a period. */
  createExport(input: CreateExportInput, opts?: RequestOpts): Promise<AccountingExport> {
    required("target", input.target);
    required("periodStart", input.periodStart);
    required("periodEnd", input.periodEnd);
    return this.t.post<AccountingExport>("/v1/accounting/exports", input, opts);
  }

  /** Fetches an export job by ID. */
  getExport(id: string, opts?: RequestOpts): Promise<AccountingExport> {
    required("id", id);
    return this.t.get<AccountingExport>(`/v1/accounting/exports/${encodeURIComponent(id)}`, opts);
  }

  /** Downloads a completed export's generated file (as a string). */
  downloadExport(id: string, opts?: RequestOpts): Promise<string> {
    required("id", id);
    return this.t.get<string>(`/v1/accounting/exports/${encodeURIComponent(id)}/download`, opts);
  }
}
