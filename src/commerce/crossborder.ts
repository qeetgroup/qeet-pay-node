import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** A foreign-currency export invoice summary. */
export interface ExportInvoiceSummary {
  id: string;
  invoiceNumber: string;
  buyerCountry: string;
  currency: string;
  foreignAmountMinor: number;
  purposeCode: string;
  lut: boolean;
  status: string;
  createdAt: string;
}

/** An inward remittance settling an export invoice (FX-converted to INR + FIRA). */
export interface Remittance {
  id: string;
  foreignAmountMinor: number;
  foreignCurrency: string;
  /** The applied FX rate (a decimal number). */
  fxRate: number;
  inrAmountMinor: number;
  firaReference: string;
  purposeCode: string;
  ledgerEntryId: string | null;
  remittedAt: string;
}

/** An export invoice with its remittances. */
export interface ExportInvoice {
  invoice: ExportInvoiceSummary;
  remittances: Remittance[];
}

/** The body of `crossborder.createExportInvoice`. `invoiceNumber`, `buyerCountry`, `currency`, `foreignAmountMinor`, and `purposeCode` are required. */
export interface CreateExportInvoiceInput {
  invoiceNumber: string;
  buyerCountry: string;
  currency: string;
  foreignAmountMinor: number;
  /** FEMA purpose code for the export. */
  purposeCode: string;
  /** Under LUT (no IGST). Defaults to true server-side. */
  lut?: boolean;
}

/** The body of `crossborder.recordRemittance`. Both fields are required. */
export interface RecordRemittanceInput {
  foreignAmountMinor: number;
  /** The FIRA (Foreign Inward Remittance Advice) reference. */
  firaReference: string;
}

/** An outward (LRS) remittance to a foreign beneficiary. All money fields are integer minor units. */
export interface OutboundRemittance {
  id: string;
  beneficiaryName: string;
  beneficiarySwift: string;
  beneficiaryCountry: string;
  purposeCode: string;
  currency: string;
  foreignAmountMinor: number;
  /** The applied FX rate (a decimal number). */
  fxRate: number;
  principalInrMinor: number;
  tcsMinor: number;
  inrDebitedMinor: number;
  financialYear: string;
  lrsCumulativeAfterMinor: number;
  status: string;
  ledgerEntryId: string | null;
  remittanceReference: string | null;
  createdAt: string;
}

/** A lifecycle event on an outbound remittance. */
export interface RemittanceEvent {
  type: string;
  amountMinor: number | null;
  ledgerEntryId: string | null;
  note: string | null;
  createdAt: string;
}

/** An outbound remittance with its event history. */
export interface OutboundRemittanceDetail {
  remittance: OutboundRemittance;
  events: RemittanceEvent[];
}

/** The body of `crossborder.createOutbound`. All fields are required. */
export interface CreateOutboundRemittanceInput {
  beneficiaryName: string;
  beneficiarySwift: string;
  beneficiaryAccount: string;
  beneficiaryCountry: string;
  currency: string;
  foreignAmountMinor: number;
  /** FEMA purpose code for the outward remittance. */
  purposeCode: string;
}

/** The body of `crossborder.quoteOutbound`. Both fields are required. */
export interface OutboundQuoteInput {
  currency: string;
  foreignAmountMinor: number;
}

/** A pricing quote for an outbound remittance (FX + LRS/TCS breakdown). */
export interface OutboundQuote {
  currency: string;
  foreignAmountMinor: number;
  fxRate: number;
  principalInrMinor: number;
  financialYear: string;
  lrsCumulativeBeforeMinor: number;
  lrsThresholdMinor: number;
  tcsMinor: number;
  tcsBps: number;
  inrDebitedMinor: number;
}

/** Cross-border: foreign-currency export invoices settled by inward remittances (FX + FIRA), plus outward (LRS) remittances. */
export class CrossBorderService {
  constructor(private readonly t: Transport) {}

  /** Creates an export invoice (HTTP 201). */
  createExportInvoice(input: CreateExportInvoiceInput, opts?: RequestOpts): Promise<ExportInvoice> {
    required("invoiceNumber", input.invoiceNumber);
    required("buyerCountry", input.buyerCountry);
    required("currency", input.currency);
    requiredValue("foreignAmountMinor", input.foreignAmountMinor);
    required("purposeCode", input.purposeCode);
    return this.t.post<ExportInvoice>("/v1/crossborder/export-invoices", input, opts);
  }

  /** Lists every export invoice. */
  listExportInvoices(opts?: RequestOpts): Promise<ExportInvoiceSummary[]> {
    return this.t.get<ExportInvoiceSummary[]>("/v1/crossborder/export-invoices", opts);
  }

  /** Fetches an export invoice (with remittances) by ID. */
  getExportInvoice(exportInvoiceId: string, opts?: RequestOpts): Promise<ExportInvoice> {
    required("exportInvoiceId", exportInvoiceId);
    return this.t.get<ExportInvoice>(`/v1/crossborder/export-invoices/${encodeURIComponent(exportInvoiceId)}`, opts);
  }

  /** Records an inward remittance against an export invoice (FX-converted to INR) (HTTP 201). */
  recordRemittance(exportInvoiceId: string, input: RecordRemittanceInput, opts?: RequestOpts): Promise<Remittance> {
    required("exportInvoiceId", exportInvoiceId);
    requiredValue("foreignAmountMinor", input.foreignAmountMinor);
    required("firaReference", input.firaReference);
    return this.t.post<Remittance>(`/v1/crossborder/export-invoices/${encodeURIComponent(exportInvoiceId)}/remittances`, input, opts);
  }

  // ── Outbound (LRS) remittances ─────────────────────────────────────────────

  /** Lists every outbound remittance. */
  listOutbound(opts?: RequestOpts): Promise<OutboundRemittance[]> {
    return this.t.get<OutboundRemittance[]>("/v1/crossborder/outbound", opts);
  }

  /** Prices an outbound remittance without creating it (FX + LRS/TCS breakdown). */
  quoteOutbound(input: OutboundQuoteInput, opts?: RequestOpts): Promise<OutboundQuote> {
    required("currency", input.currency);
    requiredValue("foreignAmountMinor", input.foreignAmountMinor);
    return this.t.post<OutboundQuote>("/v1/crossborder/outbound/quote", input, opts);
  }

  /** Creates an outbound remittance (FX-converted, LRS/TCS applied, INR debited) (HTTP 201). */
  createOutbound(input: CreateOutboundRemittanceInput, opts?: RequestOpts): Promise<OutboundRemittance> {
    required("beneficiaryName", input.beneficiaryName);
    required("beneficiarySwift", input.beneficiarySwift);
    required("beneficiaryAccount", input.beneficiaryAccount);
    required("beneficiaryCountry", input.beneficiaryCountry);
    required("currency", input.currency);
    requiredValue("foreignAmountMinor", input.foreignAmountMinor);
    required("purposeCode", input.purposeCode);
    return this.t.post<OutboundRemittance>("/v1/crossborder/outbound", input, opts);
  }

  /** Fetches an outbound remittance (with events) by ID. */
  getOutbound(remittanceId: string, opts?: RequestOpts): Promise<OutboundRemittanceDetail> {
    required("remittanceId", remittanceId);
    return this.t.get<OutboundRemittanceDetail>(`/v1/crossborder/outbound/${encodeURIComponent(remittanceId)}`, opts);
  }

  /** Marks an outbound remittance remitted, recording the bank's reference. */
  markOutboundRemitted(remittanceId: string, remittanceReference: string, opts?: RequestOpts): Promise<OutboundRemittance> {
    required("remittanceId", remittanceId);
    required("remittanceReference", remittanceReference);
    return this.t.post<OutboundRemittance>(`/v1/crossborder/outbound/${encodeURIComponent(remittanceId)}/mark-remitted`, { remittanceReference }, opts);
  }

  /** Marks an outbound remittance failed, recording the reason (reverses the debit). */
  markOutboundFailed(remittanceId: string, reason: string, opts?: RequestOpts): Promise<OutboundRemittance> {
    required("remittanceId", remittanceId);
    required("reason", reason);
    return this.t.post<OutboundRemittance>(`/v1/crossborder/outbound/${encodeURIComponent(remittanceId)}/mark-failed`, { reason }, opts);
  }
}
