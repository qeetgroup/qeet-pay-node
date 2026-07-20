import type { Transport } from "../transport/index.js";
import { GstInvoicesService } from "./invoices.js";
import { GstNotesService } from "./notes.js";
import { EInvoiceService } from "./einvoice.js";
import { GstReturnsService } from "./returns.js";
import { GstAiService } from "./ai.js";

export { GstInvoicesService } from "./invoices.js";
export type { GstLineInput, CreateGstInvoiceInput, GstInvoiceLine, GstInvoice } from "./invoices.js";

export { GstNotesService } from "./notes.js";
export type { GstNote, Gstin, GstNoteInput, RegisterGstinInput } from "./notes.js";

export { EInvoiceService } from "./einvoice.js";
export type { Irn } from "./einvoice.js";

export { GstReturnsService } from "./returns.js";
export type { GstReturnType, GstReturnSummary, GstReturnLine, GstReturn, PrepareReturnInput } from "./returns.js";

export { GstAiService } from "./ai.js";
export type {
  HsnSuggestion,
  HsnClassification,
  ClassifyInput,
  RegChangeType,
  CreateRegChangeInput,
  GstRegChange,
  InvoiceImpact,
  RegChangeImpactReport,
} from "./ai.js";

/**
 * The GST namespace, grouping every GST-suite resource under `client.gst`:
 * `client.gst.invoices`, `client.gst.notes`, `client.gst.einvoice` (IRN),
 * `client.gst.returns` (GSTR filing), and `client.gst.ai` (HSN/SAC
 * classification + rate-change impact).
 */
export class GstResource {
  readonly invoices: GstInvoicesService;
  readonly notes: GstNotesService;
  readonly einvoice: EInvoiceService;
  readonly returns: GstReturnsService;
  readonly ai: GstAiService;

  constructor(t: Transport) {
    this.invoices = new GstInvoicesService(t);
    this.notes = new GstNotesService(t);
    this.einvoice = new EInvoiceService(t);
    this.returns = new GstReturnsService(t);
    this.ai = new GstAiService(t);
  }
}
