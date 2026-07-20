import type { IdempotentOpts, RequestOpts } from "@/client/options.js";
import { newIdempotencyKey, type Transport } from "@/transport/index.js";
import { required, requiredValue } from "@/utils/validation.js";

/** The disbursement rail a salary payout travels on. */
export type PayrollRail = "UPI" | "IMPS" | "NEFT" | "RTGS";

/** One employee's line in a payroll run. `employeeRef`, `rail`, and `destination` are required. All money fields are integer minor units. */
export interface PayrollLineInput {
  employeeRef: string;
  employeeName?: string;
  rail: PayrollRail;
  /** The beneficiary handle (VPA, or `account@ifsc` for bank rails). */
  destination: string;
  accountNumber?: string;
  ifsc?: string;
  grossMinor?: number;
  pfMinor?: number;
  esiMinor?: number;
  ptMinor?: number;
  tdsMinor?: number;
}

/** The body of `payroll.create`. `currency` and a non-empty `lines` array are required. */
export interface CreatePayrollBatchInput {
  currency: string;
  /** The pay period, e.g. "2026-06". */
  period?: string;
  description?: string;
  lines: PayrollLineInput[];
}

/** A computed payroll line (net = gross − statutory deductions). */
export interface PayrollLine {
  id: string;
  employeeRef: string;
  employeeName: string | null;
  rail: string;
  destination: string;
  verified: boolean;
  grossMinor: number;
  pfMinor: number;
  esiMinor: number;
  ptMinor: number;
  tdsMinor: number;
  statutoryMinor: number;
  netPayMinor: number;
  status: string;
  payoutId: string | null;
  ledgerEntryId: string | null;
  failureReason: string | null;
}

/** A payroll batch with its per-employee lines. */
export interface PayrollBatch {
  id: string;
  currency: string;
  period: string | null;
  status: string;
  lineCount: number;
  totalGrossMinor: number;
  totalStatutoryMinor: number;
  totalNetMinor: number;
  paidCount: number;
  failedCount: number;
  payoutBatchId: string | null;
  description: string | null;
  lines: PayrollLine[];
}

/** A payroll batch, list view (no lines). */
export interface PayrollBatchSummary {
  id: string;
  currency: string;
  period: string | null;
  status: string;
  lineCount: number;
  totalGrossMinor: number;
  totalNetMinor: number;
  paidCount: number;
  failedCount: number;
  description: string | null;
}

/** A single employee's salary slip. */
export interface SalarySlip {
  lineId: string;
  batchId: string;
  employeeRef: string;
  employeeName: string | null;
  period: string | null;
  currency: string;
  grossMinor: number;
  pfMinor: number;
  esiMinor: number;
  ptMinor: number;
  tdsMinor: number;
  statutoryMinor: number;
  netPayMinor: number;
  status: string;
  payoutRef: string | null;
  ledgerEntryId: string | null;
}

/**
 * Payroll — bulk salary runs with statutory deductions (PF/ESI/PT/TDS) computed
 * per line, maker-checker at create → approve, disbursed as a payout batch.
 */
export class PayrollService {
  constructor(private readonly t: Transport) {}

  /** Lists every payroll batch. */
  list(opts?: RequestOpts): Promise<PayrollBatchSummary[]> {
    return this.t.get<PayrollBatchSummary[]>("/v1/payroll/batches", opts);
  }

  /** Creates a payroll batch, computing statutory deductions per line (HTTP 201). */
  create(input: CreatePayrollBatchInput, opts?: RequestOpts): Promise<PayrollBatch> {
    required("currency", input.currency);
    requiredValue("lines", input.lines);
    return this.t.post<PayrollBatch>("/v1/payroll/batches", input, opts);
  }

  /** Fetches a payroll batch (with lines) by ID. */
  get(id: string, opts?: RequestOpts): Promise<PayrollBatch> {
    required("id", id);
    return this.t.get<PayrollBatch>(`/v1/payroll/batches/${encodeURIComponent(id)}`, opts);
  }

  /** Lists the lines of a payroll batch. */
  lines(id: string, opts?: RequestOpts): Promise<PayrollLine[]> {
    required("id", id);
    return this.t.get<PayrollLine[]>(`/v1/payroll/batches/${encodeURIComponent(id)}/lines`, opts);
  }

  /** Reads one employee's salary slip. */
  slip(id: string, lineId: string, opts?: RequestOpts): Promise<SalarySlip> {
    required("id", id);
    required("lineId", lineId);
    return this.t.get<SalarySlip>(`/v1/payroll/batches/${encodeURIComponent(id)}/lines/${encodeURIComponent(lineId)}/slip`, opts);
  }

  /** Maker-checker approval: disburses the payroll run as a payout batch (idempotent). */
  approve(id: string, opts: IdempotentOpts = {}): Promise<PayrollBatch> {
    required("id", id);
    const key = opts.idempotencyKey ?? newIdempotencyKey();
    return this.t.post<PayrollBatch>(`/v1/payroll/batches/${encodeURIComponent(id)}/approve`, undefined, {
      idempotent: true,
      headers: { "idempotency-key": key },
      signal: opts.signal,
    });
  }

  /** Rejects a pending payroll batch. */
  reject(id: string, opts?: RequestOpts): Promise<PayrollBatch> {
    required("id", id);
    return this.t.post<PayrollBatch>(`/v1/payroll/batches/${encodeURIComponent(id)}/reject`, undefined, opts);
  }
}
