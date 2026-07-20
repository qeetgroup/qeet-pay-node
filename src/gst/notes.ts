import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** A credit or debit note issued against a GST invoice. */
export interface GstNote {
  id: string;
  type: string;
  originalInvoiceId: string;
  reason: string;
  taxableMinor: number;
  totalMinor: number;
  status: string;
  ledgerEntryId: string | null;
  issuedAt: string;
}

/** A registered GSTIN for the merchant. */
export interface Gstin {
  id: string;
  gstin: string;
  legalName: string;
  stateCode: string;
  isDefault: boolean;
}

/** The body of `gst.notes.createCreditNote` / `createDebitNote`. `reason` and `taxableMinor` are required. */
export interface GstNoteInput {
  reason: string;
  taxableMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
}

/** The body of `gst.notes.registerGstin`. `gstin`, `legalName`, and `stateCode` are required. */
export interface RegisterGstinInput {
  gstin: string;
  legalName: string;
  stateCode: string;
  isDefault?: boolean;
}

/** GST credit/debit notes and the merchant's registered GSTINs. */
export class GstNotesService {
  constructor(private readonly t: Transport) {}

  /** Issues a credit note against an invoice (HTTP 201). */
  createCreditNote(invoiceId: string, input: GstNoteInput, opts?: RequestOpts): Promise<GstNote> {
    required("invoiceId", invoiceId);
    required("reason", input.reason);
    requiredValue("taxableMinor", input.taxableMinor);
    return this.t.post<GstNote>(`/v1/gst/invoices/${encodeURIComponent(invoiceId)}/credit-note`, input, opts);
  }

  /** Issues a debit note against an invoice (HTTP 201). */
  createDebitNote(invoiceId: string, input: GstNoteInput, opts?: RequestOpts): Promise<GstNote> {
    required("invoiceId", invoiceId);
    required("reason", input.reason);
    requiredValue("taxableMinor", input.taxableMinor);
    return this.t.post<GstNote>(`/v1/gst/invoices/${encodeURIComponent(invoiceId)}/debit-note`, input, opts);
  }

  /** Applies a note (posts its ledger movement). */
  apply(noteId: string, opts?: RequestOpts): Promise<GstNote> {
    required("noteId", noteId);
    return this.t.post<GstNote>(`/v1/gst/notes/${encodeURIComponent(noteId)}/apply`, undefined, opts);
  }

  /** Cancels a note. */
  cancel(noteId: string, opts?: RequestOpts): Promise<GstNote> {
    required("noteId", noteId);
    return this.t.post<GstNote>(`/v1/gst/notes/${encodeURIComponent(noteId)}/cancel`, undefined, opts);
  }

  /** Lists every credit/debit note. */
  list(opts?: RequestOpts): Promise<GstNote[]> {
    return this.t.get<GstNote[]>("/v1/gst/notes", opts);
  }

  /** Registers a GSTIN for the merchant (HTTP 201). */
  registerGstin(input: RegisterGstinInput, opts?: RequestOpts): Promise<Gstin> {
    required("gstin", input.gstin);
    required("legalName", input.legalName);
    required("stateCode", input.stateCode);
    return this.t.post<Gstin>("/v1/gst/gstins", input, opts);
  }

  /** Lists the merchant's registered GSTINs. */
  listGstins(opts?: RequestOpts): Promise<Gstin[]> {
    return this.t.get<Gstin[]>("/v1/gst/gstins", opts);
  }
}
