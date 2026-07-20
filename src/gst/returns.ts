import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** The kind of GST return. */
export type GstReturnType = "GSTR1" | "GSTR3B";

/** A prepared GST return summary. `arn` and `filedAt` are set once filed. */
export interface GstReturnSummary {
  id: string;
  type: string;
  period: string;
  status: string;
  invoiceCount: number;
  totalTaxableMinor: number;
  totalCgstMinor: number;
  totalSgstMinor: number;
  totalIgstMinor: number;
  totalTaxMinor: number;
  arn: string | null;
  preparedAt: string;
  filedAt: string | null;
}

/** One invoice line rolled up into a GST return. */
export interface GstReturnLine {
  invoiceNumber: string;
  buyerGstin: string | null;
  placeOfSupply: string;
  supplyType: string;
  taxableMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
}

/** A GST return with its rolled-up invoice lines. */
export interface GstReturn {
  ret: GstReturnSummary;
  lines: GstReturnLine[];
}

/** The body of `gst.returns.prepare`. `period` is required; `type` defaults to GSTR1 server-side. */
export interface PrepareReturnInput {
  type?: GstReturnType;
  /** The return period, e.g. "2026-06". */
  period: string;
}

/** GST return filing (GSTR-1 / GSTR-3B): prepare from invoices, then file to the GSTN. */
export class GstReturnsService {
  constructor(private readonly t: Transport) {}

  /** Prepares a return for a period from the merchant's invoices. */
  prepare(input: PrepareReturnInput, opts?: RequestOpts): Promise<GstReturn> {
    required("period", input.period);
    return this.t.post<GstReturn>("/v1/gst/returns/prepare", input, opts);
  }

  /** Lists every prepared/filed return. */
  list(opts?: RequestOpts): Promise<GstReturnSummary[]> {
    return this.t.get<GstReturnSummary[]>("/v1/gst/returns", opts);
  }

  /** Fetches a return (with lines) by ID. */
  get(returnId: string, opts?: RequestOpts): Promise<GstReturn> {
    required("returnId", returnId);
    return this.t.get<GstReturn>(`/v1/gst/returns/${encodeURIComponent(returnId)}`, opts);
  }

  /** Files a prepared return to the GSTN, resolving with the summary (carrying the ARN). */
  file(returnId: string, opts?: RequestOpts): Promise<GstReturnSummary> {
    required("returnId", returnId);
    return this.t.post<GstReturnSummary>(`/v1/gst/returns/${encodeURIComponent(returnId)}/file`, undefined, opts);
  }
}
