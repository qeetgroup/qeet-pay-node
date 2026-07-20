import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** A per-provider health/cost scorecard the smart router uses to pick a rail. */
export interface ProviderScorecard {
  provider: string;
  attempts: number;
  successes: number;
  failures: number;
  authRate: number;
  consecutiveFailures: number;
  costBps: number;
  health: string;
  lastOutcomeAt: string | null;
}

/** The body of `orchestration.setCost`. `costBps` is the per-transaction cost in basis points (0–10000). */
export interface SetProviderCostInput {
  costBps: number;
}

/** One provider ranked by the router, with the reason it scored where it did. */
export interface RankedProvider {
  provider: string;
  predictedAuthRate: number;
  costBps: number;
  health: string;
  score: number;
  why: string;
}

/** The GST place-of-supply compliance check factored into routing. */
export interface RoutingComplianceCheck {
  gstinPresent: boolean;
  gstinValid: boolean;
  supplierStateCode: string | null;
  placeOfSupplyStateCode: string | null;
  supplyType: string | null;
  igstApplicable: boolean;
  compliant: boolean;
  notes: string[];
}

/** An explainable routing decision — the ranked providers, the pick, and why. */
export interface RoutingExplain {
  ranking: RankedProvider[];
  recommendedProvider: string;
  method: string;
  aiAssisted: boolean;
  decisionId: string | null;
  compliance: RoutingComplianceCheck | null;
  explanation: string;
}

/** Options for `orchestration.routingExplain`. */
export interface RoutingExplainOptions {
  /** Restrict the ranking to these provider candidates. */
  candidates?: string[];
  /** The buyer GSTIN, for the place-of-supply compliance check. */
  gstin?: string;
  /** The place-of-supply state code, for the compliance check. */
  placeOfSupply?: string;
}

/**
 * Smart provider orchestration — read the per-provider scorecards the router
 * scores on (health, auth-rate, cost) and tune a provider's cost.
 */
export class OrchestrationService {
  constructor(private readonly t: Transport) {}

  /** Lists every provider scorecard. */
  listScorecards(opts?: RequestOpts): Promise<ProviderScorecard[]> {
    return this.t.get<ProviderScorecard[]>("/v1/payments/providers/scorecards", opts);
  }

  /** Sets a provider's per-transaction cost (basis points) and resolves with its updated scorecard. */
  setCost(provider: string, input: SetProviderCostInput, opts?: RequestOpts): Promise<ProviderScorecard> {
    required("provider", provider);
    return this.t.put<ProviderScorecard>(`/v1/payments/providers/${encodeURIComponent(provider)}/cost`, input, opts);
  }

  /** Explains how the router would rank providers for a transaction (with the GST compliance check). */
  routingExplain(options: RoutingExplainOptions = {}, opts?: RequestOpts): Promise<RoutingExplain> {
    return this.t.get<RoutingExplain>("/v1/payments/providers/routing-explain", {
      ...opts,
      query: { candidates: options.candidates, gstin: options.gstin, placeOfSupply: options.placeOfSupply },
    });
  }
}
