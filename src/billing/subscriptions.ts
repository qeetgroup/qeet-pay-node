import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** A subscription. `firstInvoiceId` is only set on the create response. */
export interface Subscription {
  id: string;
  planId: string;
  status: string;
  firstInvoiceId: string | null;
  cancelAtPeriodEnd: boolean;
}

/** The result of an upgrade — carries the proration charge and its invoice. */
export interface UpgradeResult {
  subscriptionId: string;
  newPlanId: string;
  prorationMinor: number;
  prorationInvoiceId: string | null;
}

/** The body of `subscriptions.create`. Both fields are required. */
export interface CreateSubscriptionInput {
  planId: string;
  /** Your own reference for the customer being billed. */
  customerRef: string;
}

/** Manages subscription lifecycle: create, upgrade/downgrade, pause/resume, cancel. */
export class SubscriptionsService {
  constructor(private readonly t: Transport) {}

  /** Subscribes a customer to a plan and issues the first invoice (HTTP 201). */
  create(input: CreateSubscriptionInput, opts?: RequestOpts): Promise<Subscription> {
    required("planId", input.planId);
    required("customerRef", input.customerRef);
    return this.t.post<Subscription>("/v1/subscriptions", input, opts);
  }

  /** Fetches a subscription by ID. */
  get(id: string, opts?: RequestOpts): Promise<Subscription> {
    required("id", id);
    return this.t.get<Subscription>(`/v1/subscriptions/${encodeURIComponent(id)}`, opts);
  }

  /** Upgrades to a new plan immediately, charging a proration. */
  upgrade(id: string, newPlanId: string, opts?: RequestOpts): Promise<UpgradeResult> {
    required("id", id);
    required("newPlanId", newPlanId);
    return this.t.post<UpgradeResult>(`/v1/subscriptions/${encodeURIComponent(id)}/upgrade`, { newPlanId }, opts);
  }

  /** Downgrades to a new plan (effective next period). */
  downgrade(id: string, newPlanId: string, opts?: RequestOpts): Promise<Subscription> {
    required("id", id);
    required("newPlanId", newPlanId);
    return this.t.post<Subscription>(`/v1/subscriptions/${encodeURIComponent(id)}/downgrade`, { newPlanId }, opts);
  }

  /** Pauses billing on a subscription. */
  pause(id: string, opts?: RequestOpts): Promise<Subscription> {
    required("id", id);
    return this.t.post<Subscription>(`/v1/subscriptions/${encodeURIComponent(id)}/pause`, undefined, opts);
  }

  /** Resumes a paused subscription. */
  resume(id: string, opts?: RequestOpts): Promise<Subscription> {
    required("id", id);
    return this.t.post<Subscription>(`/v1/subscriptions/${encodeURIComponent(id)}/resume`, undefined, opts);
  }

  /** Cancels a subscription. Pass `atPeriodEnd: true` to let the current period run out first. */
  cancel(id: string, atPeriodEnd = false, opts?: RequestOpts): Promise<Subscription> {
    required("id", id);
    return this.t.post<Subscription>(`/v1/subscriptions/${encodeURIComponent(id)}/cancel`, undefined, {
      ...opts,
      query: { atPeriodEnd },
    });
  }
}
