import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required } from "@/utils/validation.js";

/** One suggested HSN/SAC classification for a product/service description. */
export interface HsnSuggestion {
  hsnSac: string;
  /** "HSN" (goods) or "SAC" (services). */
  kind: string;
  gstRate: number;
  confidence: number;
  label: string;
}

/** An explainable HSN/SAC classification result. */
export interface HsnClassification {
  decisionId: string | null;
  model: string;
  source: string;
  fellBack: boolean;
  requiresReview: boolean;
  confidence: number;
  explanation: string;
  suggestions: HsnSuggestion[];
}

/** The body of `gst.ai.classify`. `description` is required. */
export interface ClassifyInput {
  description: string;
}

/** The kind of GST regulatory change. */
export type RegChangeType = "RATE_CHANGE";

/** The body of `gst.ai.createRegChange`. `hsnSac`, `newRatePct`, `effectiveDate`, and `title` are required. */
export interface CreateRegChangeInput {
  hsnSac: string;
  changeType?: RegChangeType;
  oldRatePct?: number;
  newRatePct: number;
  /** ISO date `YYYY-MM-DD`. */
  effectiveDate: string;
  title: string;
  source?: string;
}

/** A tracked GST regulatory change. */
export interface GstRegChange {
  id: string;
  hsnSac: string;
  changeType: string;
  oldRatePct: number | null;
  newRatePct: number;
  effectiveDate: string;
  title: string;
  source: string | null;
  announcedAt: string;
}

/** The forecast GST impact of a rate change on a single invoice. All money fields are integer minor units. */
export interface InvoiceImpact {
  invoiceId: string;
  invoiceNumber: string;
  taxableMinor: number;
  currentGstMinor: number;
  forecastGstMinor: number;
  deltaGstMinor: number;
}

/** An explainable forecast of a rate change's impact across the merchant's invoices. */
export interface RegChangeImpactReport {
  changeId: string;
  hsnSac: string;
  oldRatePct: number | null;
  newRatePct: number;
  effectiveDate: string;
  forecast: boolean;
  confidence: number;
  disclaimer: string;
  affectedInvoiceCount: number;
  affectedLineCount: number;
  totalTaxableMinor: number;
  currentGstMinor: number;
  forecastGstMinor: number;
  deltaGstMinor: number;
  decisionId: string | null;
  invoices: InvoiceImpact[];
}

/**
 * GST AI — HSN/SAC classification from a free-text description, and tracking GST
 * rate changes with an explainable forecast of their impact on invoices.
 */
export class GstAiService {
  constructor(private readonly t: Transport) {}

  /** Classifies a product/service description to candidate HSN/SAC codes (explainable). */
  classify(description: string, opts?: RequestOpts): Promise<HsnClassification> {
    required("description", description);
    return this.t.post<HsnClassification>("/v1/gst/classify", { description }, opts);
  }

  /** Lists tracked GST regulatory changes. */
  listRegChanges(opts?: RequestOpts): Promise<GstRegChange[]> {
    return this.t.get<GstRegChange[]>("/v1/gst/reg-changes", opts);
  }

  /** Records a GST regulatory (rate) change. */
  createRegChange(input: CreateRegChangeInput, opts?: RequestOpts): Promise<GstRegChange> {
    required("hsnSac", input.hsnSac);
    required("title", input.title);
    required("effectiveDate", input.effectiveDate);
    return this.t.post<GstRegChange>("/v1/gst/reg-changes", input, opts);
  }

  /** Forecasts a rate change's impact across the merchant's invoices. */
  regChangeImpact(id: string, opts?: RequestOpts): Promise<RegChangeImpactReport> {
    required("id", id);
    return this.t.get<RegChangeImpactReport>(`/v1/gst/reg-changes/${encodeURIComponent(id)}/impact`, opts);
  }
}
