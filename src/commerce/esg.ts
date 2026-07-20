import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** The payment method a footprint is estimated for. */
export type CarbonMethod = "UPI" | "CARD" | "NET_BANKING" | "WALLET";

/** A per-transaction carbon footprint record. */
export interface CarbonRecord {
  id: string;
  transactionRef: string;
  method: string;
  amountMinor: number;
  gramsCo2: number;
  createdAt: string;
}

/** A purchased carbon offset. */
export interface CarbonOffset {
  id: string;
  gramsCo2Offset: number;
  costMinor: number;
  currency: string;
  ledgerEntryId: string | null;
  note: string | null;
  createdAt: string;
}

/** The tenant's carbon roll-up. */
export interface FootprintSummary {
  recordCount: number;
  totalGramsCo2: number;
  totalGramsOffset: number;
  netGramsCo2: number;
}

/** The body of `esg.recordFootprint`. `transactionRef`, `method`, and `amountMinor` are required. */
export interface RecordFootprintInput {
  transactionRef: string;
  method: CarbonMethod;
  amountMinor: number;
}

/** The body of `esg.purchaseOffset`. All fields are required. */
export interface PurchaseOffsetInput {
  gramsToOffset: number;
  currency: string;
  /** Offset price per tonne of CO2, in minor units. */
  pricePerTonneMinor: number;
}

/** ESG: per-transaction carbon footprints and purchased offsets. */
export class EsgService {
  constructor(private readonly t: Transport) {}

  /** Records a per-transaction carbon footprint (HTTP 201). */
  recordFootprint(input: RecordFootprintInput, opts?: RequestOpts): Promise<CarbonRecord> {
    required("transactionRef", input.transactionRef);
    requiredValue("method", input.method);
    requiredValue("amountMinor", input.amountMinor);
    return this.t.post<CarbonRecord>("/v1/esg/footprints", input, opts);
  }

  /** Lists every footprint record. */
  listFootprints(opts?: RequestOpts): Promise<CarbonRecord[]> {
    return this.t.get<CarbonRecord[]>("/v1/esg/footprints", opts);
  }

  /** Reads the tenant's carbon summary. */
  summary(opts?: RequestOpts): Promise<FootprintSummary> {
    return this.t.get<FootprintSummary>("/v1/esg/summary", opts);
  }

  /** Purchases a carbon offset, posting to the ledger (HTTP 201). */
  purchaseOffset(input: PurchaseOffsetInput, opts?: RequestOpts): Promise<CarbonOffset> {
    requiredValue("gramsToOffset", input.gramsToOffset);
    required("currency", input.currency);
    requiredValue("pricePerTonneMinor", input.pricePerTonneMinor);
    return this.t.post<CarbonOffset>("/v1/esg/offsets", input, opts);
  }
}
