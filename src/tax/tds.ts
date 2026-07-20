import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** Whether tax was deducted (TDS) or collected (TCS) at source. */
export type TaxKind = "TDS" | "TCS";

/** A recorded TDS/TCS deduction. `certificateNo` is set once a certificate is issued. */
export interface TdsDeduction {
  id: string;
  kind: string;
  section: string;
  deducteeName: string;
  deducteePan: string | null;
  grossMinor: number;
  rateBps: number;
  taxMinor: number;
  transactionRef: string | null;
  deductedOn: string;
  quarter: string;
  certificateNo: string | null;
  createdAt: string;
}

/** A quarterly TDS/TCS summary, broken down by section. */
export interface TdsSummary {
  quarter: string;
  count: number;
  totalGrossMinor: number;
  totalTaxMinor: number;
  /** Tax total (minor units) keyed by section code. */
  taxBySection: Record<string, number>;
}

/** The body of `tds.recordDeduction`. `kind`, `section`, `deducteeName`, `grossMinor`, `rateBps`, and `deductedOn` are required. */
export interface RecordDeductionInput {
  kind: TaxKind;
  /** The Income-Tax / CGST section (e.g. "194C", "206C"). */
  section: string;
  deducteeName: string;
  deducteePan?: string;
  grossMinor: number;
  /** The deduction rate in basis points (e.g. 100 = 1%). */
  rateBps: number;
  transactionRef?: string;
  /** ISO date `YYYY-MM-DD`. */
  deductedOn: string;
}

/** The statutory TDS/TCS return form. */
export type TdsReturnForm = "FORM_24Q" | "FORM_26Q" | "FORM_27EQ";

/** A prepared TDS/TCS return summary. Challan/ack fields are set once filed. */
export interface TdsReturnSummary {
  id: string;
  form: string;
  fy: string;
  quarter: string;
  status: string;
  deducteeCount: number;
  deductionCount: number;
  totalGrossMinor: number;
  totalTaxMinor: number;
  bsrCode: string | null;
  challanNo: string | null;
  challanDate: string | null;
  ackToken: string | null;
  preparedAt: string;
  filedAt: string | null;
  createdAt: string;
}

/** One deduction line rolled up into a TDS/TCS return. */
export interface TdsReturnLine {
  deducteeName: string;
  deducteePan: string | null;
  section: string;
  grossMinor: number;
  rateBps: number;
  taxMinor: number;
  deductedOn: string;
  transactionRef: string | null;
}

/** A TDS/TCS return with its rolled-up deduction lines. */
export interface TdsReturn {
  ret: TdsReturnSummary;
  lines: TdsReturnLine[];
}

/** The body of `tds.prepareReturn`. `quarter` is required; `form` defaults server-side. */
export interface PrepareTdsReturnInput {
  form?: TdsReturnForm;
  /** The return quarter, e.g. "2026-Q1". */
  quarter: string;
}

/** TDS/TCS: record deductions, issue certificates, read the quarterly summary, and prepare/file returns (24Q/26Q/27EQ). */
export class TdsService {
  constructor(private readonly t: Transport) {}

  /** Records a TDS/TCS deduction, computing the tax from the rate. */
  recordDeduction(input: RecordDeductionInput, opts?: RequestOpts): Promise<TdsDeduction> {
    requiredValue("kind", input.kind);
    required("section", input.section);
    required("deducteeName", input.deducteeName);
    requiredValue("grossMinor", input.grossMinor);
    requiredValue("rateBps", input.rateBps);
    required("deductedOn", input.deductedOn);
    return this.t.post<TdsDeduction>("/v1/tds/deductions", input, opts);
  }

  /** Lists every recorded deduction. */
  listDeductions(opts?: RequestOpts): Promise<TdsDeduction[]> {
    return this.t.get<TdsDeduction[]>("/v1/tds/deductions", opts);
  }

  /** Fetches a deduction by ID. */
  getDeduction(deductionId: string, opts?: RequestOpts): Promise<TdsDeduction> {
    required("deductionId", deductionId);
    return this.t.get<TdsDeduction>(`/v1/tds/deductions/${encodeURIComponent(deductionId)}`, opts);
  }

  /** Issues (or re-issues) the TDS certificate for a deduction. */
  issueCertificate(deductionId: string, opts?: RequestOpts): Promise<TdsDeduction> {
    required("deductionId", deductionId);
    return this.t.post<TdsDeduction>(`/v1/tds/deductions/${encodeURIComponent(deductionId)}/certificate`, undefined, opts);
  }

  /** Reads the quarterly TDS/TCS summary. `quarter` is required (e.g. "2026-Q1"). */
  summary(quarter: string, opts?: RequestOpts): Promise<TdsSummary> {
    required("quarter", quarter);
    return this.t.get<TdsSummary>("/v1/tds/summary", { ...opts, query: { quarter } });
  }

  /** Prepares a TDS/TCS return for a quarter from recorded deductions. */
  prepareReturn(input: PrepareTdsReturnInput, opts?: RequestOpts): Promise<TdsReturn> {
    required("quarter", input.quarter);
    return this.t.post<TdsReturn>("/v1/tds/returns/prepare", input, opts);
  }

  /** Lists every prepared/filed TDS/TCS return. */
  listReturns(opts?: RequestOpts): Promise<TdsReturnSummary[]> {
    return this.t.get<TdsReturnSummary[]>("/v1/tds/returns", opts);
  }

  /** Fetches a TDS/TCS return (with lines) by ID. */
  getReturn(returnId: string, opts?: RequestOpts): Promise<TdsReturn> {
    required("returnId", returnId);
    return this.t.get<TdsReturn>(`/v1/tds/returns/${encodeURIComponent(returnId)}`, opts);
  }

  /** Files a prepared TDS/TCS return, resolving with the summary (carrying the ack token). */
  fileReturn(returnId: string, opts?: RequestOpts): Promise<TdsReturnSummary> {
    required("returnId", returnId);
    return this.t.post<TdsReturnSummary>(`/v1/tds/returns/${encodeURIComponent(returnId)}/file`, undefined, opts);
  }

  /** Exports a return's filing file (FVU-style text, base64-encoded). */
  exportReturn(returnId: string, opts?: RequestOpts): Promise<string> {
    required("returnId", returnId);
    return this.t.get<string>(`/v1/tds/returns/${encodeURIComponent(returnId)}/export`, opts);
  }
}
