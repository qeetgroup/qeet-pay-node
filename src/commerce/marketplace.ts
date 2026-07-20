import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** A marketplace seller. */
export interface Seller {
  id: string;
  sellerRef: string;
  name: string;
  gstin: string | null;
  pan: string | null;
  commissionBps: number;
  status: string;
  createdAt: string;
}

/** One computed split line for a seller. */
export interface SplitItem {
  sellerRef: string;
  grossMinor: number;
  commissionMinor: number;
  commissionGstMinor: number;
  tcsMinor: number;
  tdsMinor: number;
  netMinor: number;
}

/** A split settlement summary, with commission + GST + statutory TCS/TDS attribution. */
export interface SplitSummary {
  id: string;
  currency: string;
  grossMinor: number;
  commissionMinor: number;
  commissionGstMinor: number;
  tcsMinor: number;
  tdsMinor: number;
  sellerNetMinor: number;
  itemCount: number;
  status: string;
  ledgerEntryId: string | null;
  createdAt: string;
}

/** A split settlement with its per-seller items. */
export interface Split {
  split: SplitSummary;
  items: SplitItem[];
}

/** The body of `marketplace.registerSeller`. `sellerRef` and `name` are required. */
export interface RegisterSellerInput {
  sellerRef: string;
  name: string;
  gstin?: string;
  pan?: string;
  /** Default commission for this seller, in basis points (defaults to 0). */
  commissionBps?: number;
}

/** One line of a split settlement. `sellerRef` and `grossMinor` are required. */
export interface SplitLineInput {
  sellerRef: string;
  grossMinor: number;
  commissionBps?: number;
  /** GST rate on the commission, as a whole-number percent. */
  commissionGstRate?: number;
  /** TCS (§52) rate in basis points. */
  tcsBps?: number;
  /** TDS (§194-O) rate in basis points. */
  tdsBps?: number;
}

/** The body of `marketplace.createSplit`. `currency` and at least one line are required. */
export interface CreateSplitInput {
  /** The captured payment this split settles, if any. */
  paymentId?: string;
  sourceRef?: string;
  currency: string;
  lines: SplitLineInput[];
}

/** Marketplace split settlements with commission + GST + statutory TCS/TDS attribution. */
export class MarketplaceService {
  constructor(private readonly t: Transport) {}

  /** Registers a seller. */
  registerSeller(input: RegisterSellerInput, opts?: RequestOpts): Promise<Seller> {
    required("sellerRef", input.sellerRef);
    required("name", input.name);
    return this.t.post<Seller>("/v1/marketplace/sellers", input, opts);
  }

  /** Lists every seller. */
  listSellers(opts?: RequestOpts): Promise<Seller[]> {
    return this.t.get<Seller[]>("/v1/marketplace/sellers", opts);
  }

  /** Suspends a seller. */
  suspendSeller(sellerId: string, opts?: RequestOpts): Promise<Seller> {
    required("sellerId", sellerId);
    return this.t.post<Seller>(`/v1/marketplace/sellers/${encodeURIComponent(sellerId)}/suspend`, undefined, opts);
  }

  /** Reactivates a suspended seller. */
  activateSeller(sellerId: string, opts?: RequestOpts): Promise<Seller> {
    required("sellerId", sellerId);
    return this.t.post<Seller>(`/v1/marketplace/sellers/${encodeURIComponent(sellerId)}/activate`, undefined, opts);
  }

  /** Creates a split settlement, computing commission/GST/TCS/TDS and posting to the ledger. */
  createSplit(input: CreateSplitInput, opts?: RequestOpts): Promise<Split> {
    required("currency", input.currency);
    requiredValue("lines", input.lines);
    return this.t.post<Split>("/v1/marketplace/splits", input, opts);
  }

  /** Lists every split settlement. */
  listSplits(opts?: RequestOpts): Promise<SplitSummary[]> {
    return this.t.get<SplitSummary[]>("/v1/marketplace/splits", opts);
  }

  /** Fetches a split (with items) by ID. */
  getSplit(splitId: string, opts?: RequestOpts): Promise<Split> {
    required("splitId", splitId);
    return this.t.get<Split>(`/v1/marketplace/splits/${encodeURIComponent(splitId)}`, opts);
  }

  /** Cancels a split via an offsetting ledger entry. */
  cancelSplit(splitId: string, opts?: RequestOpts): Promise<Split> {
    required("splitId", splitId);
    return this.t.post<Split>(`/v1/marketplace/splits/${encodeURIComponent(splitId)}/cancel`, undefined, opts);
  }
}
