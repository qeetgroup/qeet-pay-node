import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** The e-invoice IRN (Invoice Reference Number) record for a GST invoice, with its signed QR. */
export interface Irn {
  invoiceId: string;
  invoiceNumber: string;
  irnStatus: string;
  irn: string | null;
  ackNo: string | null;
  ackDate: string | null;
  signedQrCode: string | null;
  generatedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
}

/** IRP e-invoicing: generate, read, and cancel the IRN for a GST invoice. */
export class EInvoiceService {
  constructor(private readonly t: Transport) {}

  /** Generates the IRN (and signed QR) for a GST invoice via the IRP. */
  generate(invoiceId: string, opts?: RequestOpts): Promise<Irn> {
    required("invoiceId", invoiceId);
    return this.t.post<Irn>(`/v1/gst/invoices/${encodeURIComponent(invoiceId)}/irn`, undefined, opts);
  }

  /** Reads the current IRN record for a GST invoice. */
  get(invoiceId: string, opts?: RequestOpts): Promise<Irn> {
    required("invoiceId", invoiceId);
    return this.t.get<Irn>(`/v1/gst/invoices/${encodeURIComponent(invoiceId)}/irn`, opts);
  }

  /** Cancels the IRN for a GST invoice. `reason` is required by the IRP. */
  cancel(invoiceId: string, reason: string, opts?: RequestOpts): Promise<Irn> {
    required("invoiceId", invoiceId);
    required("reason", reason);
    return this.t.post<Irn>(`/v1/gst/invoices/${encodeURIComponent(invoiceId)}/irn/cancel`, { reason }, opts);
  }
}
