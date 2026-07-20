import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** How often a plan bills. */
export type BillingInterval = "MONTH" | "YEAR";

/** The pricing model a plan charges under. */
export type PricingModel = "FLAT" | "PER_UNIT" | "TIERED" | "VOLUME" | "HYBRID";

/** A billing plan. `amountMinor` is the recurring charge in minor units. */
export interface Plan {
  id: string;
  code: string;
  amountMinor: number;
  currency: string;
  interval: string;
  pricingModel: string;
  trialDays: number;
}

/** The body of `plans.create`. `code`, `name`, `amountMinor`, `currency`, and `interval` are required. */
export interface CreatePlanInput {
  code: string;
  name: string;
  amountMinor: number;
  currency: string;
  interval: BillingInterval;
  /** Defaults to FLAT server-side. */
  pricingModel?: PricingModel;
  /** JSON-encoded tier table (for TIERED/VOLUME models). */
  tiers?: string;
  /** Metric key for usage-based models. */
  usageMetricKey?: string;
  trialDays?: number;
}

/** Manages billing plans. */
export class PlansService {
  constructor(private readonly t: Transport) {}

  /** Creates a plan and resolves with it (HTTP 201). */
  create(input: CreatePlanInput, opts?: RequestOpts): Promise<Plan> {
    required("code", input.code);
    required("name", input.name);
    requiredValue("amountMinor", input.amountMinor);
    required("currency", input.currency);
    requiredValue("interval", input.interval);
    return this.t.post<Plan>("/v1/plans", input, opts);
  }
}
