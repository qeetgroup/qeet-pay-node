import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** A recorded inward (purchase) supply for input-tax-credit tracking. */
export interface ItcPurchase {
  id: string;
  supplierGstin: string;
  supplierName: string;
  invoiceNumber: string;
  invoiceDate: string;
  taxableMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalGstMinor: number;
  itcEligible: boolean;
  reconStatus: string;
  createdAt: string;
  reconciledAt: string | null;
}

/** The body of `itc.recordPurchase`. GSTIN, supplier name, invoice number, and invoice date are required. */
export interface RecordPurchaseInput {
  supplierGstin: string;
  supplierName: string;
  invoiceNumber: string;
  /** ISO date `YYYY-MM-DD`. */
  invoiceDate: string;
  taxableMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  itcEligible: boolean;
}

/** One GSTR-2B line to reconcile purchases against. */
export interface Gstr2bLine {
  supplierGstin: string;
  invoiceNumber: string;
  totalGstMinor: number;
}

/** The outcome of a GSTR-2B reconciliation run. */
export interface ItcReconSummary {
  matched: number;
  mismatched: number;
  missingIn2b: number;
}

/** The eligible input-tax-credit roll-up. */
export interface EligibleItcSummary {
  eligibleInvoiceCount: number;
  eligibleItcMinor: number;
}

/** Input Tax Credit: record purchases, reconcile against GSTR-2B, and read the eligible-ITC summary. */
export class ItcService {
  constructor(private readonly t: Transport) {}

  /** Records an inward purchase for ITC tracking. */
  recordPurchase(input: RecordPurchaseInput, opts?: RequestOpts): Promise<ItcPurchase> {
    required("supplierGstin", input.supplierGstin);
    required("supplierName", input.supplierName);
    required("invoiceNumber", input.invoiceNumber);
    required("invoiceDate", input.invoiceDate);
    return this.t.post<ItcPurchase>("/v1/itc/purchases", input, opts);
  }

  /** Lists every recorded purchase. */
  listPurchases(opts?: RequestOpts): Promise<ItcPurchase[]> {
    return this.t.get<ItcPurchase[]>("/v1/itc/purchases", opts);
  }

  /** Fetches a purchase by ID. */
  getPurchase(id: string, opts?: RequestOpts): Promise<ItcPurchase> {
    required("id", id);
    return this.t.get<ItcPurchase>(`/v1/itc/purchases/${encodeURIComponent(id)}`, opts);
  }

  /** Reconciles recorded purchases against a set of GSTR-2B lines. */
  reconcile(lines: Gstr2bLine[], opts?: RequestOpts): Promise<ItcReconSummary> {
    return this.t.post<ItcReconSummary>("/v1/itc/reconcile", { lines }, opts);
  }

  /** Reads the eligible input-tax-credit summary. */
  eligibleSummary(opts?: RequestOpts): Promise<EligibleItcSummary> {
    return this.t.get<EligibleItcSummary>("/v1/itc/eligible-summary", opts);
  }
}
