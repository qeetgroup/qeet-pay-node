import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required, requiredValue } from "@/utils/validation.js";

/** One party's line in an ONDC order split. `partyRef` and `grossMinor` are required. All money fields are integer minor units. */
export interface OndcOrderLineInput {
  partyRef: string;
  role?: string;
  grossMinor: number;
  commissionBps?: number;
  commissionGstRate?: number;
  tcsBps?: number;
}

/** The body of `ondc.create`. `networkOrderId`, `buyerApp`, `sellerApp`, `currency`, and a non-empty `lines` array are required. */
export interface CreateOrderInput {
  networkOrderId: string;
  buyerApp: string;
  sellerApp: string;
  currency: string;
  lines: OndcOrderLineInput[];
}

/** A computed ONDC order split line. */
export interface OndcOrderLine {
  partyRef: string;
  role: string | null;
  grossMinor: number;
  commissionMinor: number;
  commissionGstMinor: number;
  tcsMinor: number;
  netMinor: number;
}

/** An ONDC network order, list/summary view. */
export interface OndcOrderSummary {
  id: string;
  networkOrderId: string;
  buyerApp: string;
  sellerApp: string;
  currency: string;
  grossMinor: number;
  commissionMinor: number;
  commissionGstMinor: number;
  tcsMinor: number;
  partyNetMinor: number;
  partyCount: number;
  status: string;
  holdEntryId: string | null;
  settleEntryId: string | null;
  createdAt: string;
}

/** An ONDC order with its per-party split lines. */
export interface OndcOrder {
  order: OndcOrderSummary;
  lines: OndcOrderLine[];
}

/**
 * ONDC — Open Network for Digital Commerce order settlement: split an order
 * across parties (commission + GST + TCS), then fulfil / settle / cancel.
 */
export class OndcService {
  constructor(private readonly t: Transport) {}

  /** Lists every ONDC order. */
  list(opts?: RequestOpts): Promise<OndcOrderSummary[]> {
    return this.t.get<OndcOrderSummary[]>("/v1/ondc/orders", opts);
  }

  /** Creates an ONDC order, computing the party split and holding funds. */
  create(input: CreateOrderInput, opts?: RequestOpts): Promise<OndcOrder> {
    required("networkOrderId", input.networkOrderId);
    required("buyerApp", input.buyerApp);
    required("sellerApp", input.sellerApp);
    required("currency", input.currency);
    requiredValue("lines", input.lines);
    return this.t.post<OndcOrder>("/v1/ondc/orders", input, opts);
  }

  /** Fetches an ONDC order (with split lines) by ID. */
  get(orderId: string, opts?: RequestOpts): Promise<OndcOrder> {
    required("orderId", orderId);
    return this.t.get<OndcOrder>(`/v1/ondc/orders/${encodeURIComponent(orderId)}`, opts);
  }

  /** Settles a fulfilled order, disbursing each party's net. */
  settle(orderId: string, opts?: RequestOpts): Promise<OndcOrder> {
    required("orderId", orderId);
    return this.t.post<OndcOrder>(`/v1/ondc/orders/${encodeURIComponent(orderId)}/settle`, undefined, opts);
  }

  /** Marks an order fulfilled. */
  fulfill(orderId: string, opts?: RequestOpts): Promise<OndcOrder> {
    required("orderId", orderId);
    return this.t.post<OndcOrder>(`/v1/ondc/orders/${encodeURIComponent(orderId)}/fulfill`, undefined, opts);
  }

  /** Cancels an order, releasing the hold via an offsetting entry. */
  cancel(orderId: string, opts?: RequestOpts): Promise<OndcOrder> {
    required("orderId", orderId);
    return this.t.post<OndcOrder>(`/v1/ondc/orders/${encodeURIComponent(orderId)}/cancel`, undefined, opts);
  }
}
