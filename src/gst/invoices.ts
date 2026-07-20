import type { IdempotentOpts, RequestOpts } from "../client/options.js";
import { newIdempotencyKey, type Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** One line item on a GST invoice request. All money fields are minor units. */
export interface GstLineInput {
  description: string;
  /** HSN (goods) or SAC (services) code. */
  hsnSac: string;
  quantity: number;
  unitPriceMinor: number;
  /** GST rate as a whole-number percent (e.g. 18). */
  gstRate: number;
}

/** The body of `gst.invoices.create`. `supplierGstin`, `placeOfSupply`, `currency`, and at least one line are required. */
export interface CreateGstInvoiceInput {
  supplierGstin: string;
  buyerGstin?: string;
  /** Place-of-supply state code (drives intra- vs inter-state CGST/SGST vs IGST). */
  placeOfSupply: string;
  currency: string;
  lines: GstLineInput[];
}

/** A computed GST invoice line, with the tax breakup applied. */
export interface GstInvoiceLine {
  description: string;
  hsnSac: string;
  taxableMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  lineTotalMinor: number;
}

/** A GST invoice with its computed tax breakup. `lines` is empty on the `pay` response. */
export interface GstInvoice {
  id: string;
  invoiceNumber: string;
  supplyType: string;
  status: string;
  taxableMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalGstMinor: number;
  totalMinor: number;
  ledgerEntryId: string | null;
  lines: GstInvoiceLine[];
}

/** GST invoicing: create computes the GST breakup + assigns a number; pay posts the ledger entry. */
export class GstInvoicesService {
  constructor(private readonly t: Transport) {}

  /** Creates a GST invoice, computing the CGST/SGST/IGST breakup (HTTP 201). */
  create(input: CreateGstInvoiceInput, opts?: RequestOpts): Promise<GstInvoice> {
    required("supplierGstin", input.supplierGstin);
    required("placeOfSupply", input.placeOfSupply);
    required("currency", input.currency);
    return this.t.post<GstInvoice>("/v1/gst/invoices", input, opts);
  }

  /** Fetches a GST invoice (with lines) by ID. */
  get(id: string, opts?: RequestOpts): Promise<GstInvoice> {
    required("id", id);
    return this.t.get<GstInvoice>(`/v1/gst/invoices/${encodeURIComponent(id)}`, opts);
  }

  /** Marks a GST invoice paid (idempotent) and posts the 3-line ledger entry. */
  pay(id: string, opts: IdempotentOpts = {}): Promise<GstInvoice> {
    required("id", id);
    const key = opts.idempotencyKey ?? newIdempotencyKey();
    return this.t.post<GstInvoice>(`/v1/gst/invoices/${encodeURIComponent(id)}/pay`, undefined, {
      idempotent: true,
      headers: { "idempotency-key": key },
      signal: opts.signal,
    });
  }
}
