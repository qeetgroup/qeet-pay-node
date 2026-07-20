import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import type { FraudDecision, FraudDecisionSummary } from "@/fraud/index.js";
import { required } from "@/utils/validation.js";

/** The health of the AI gateway that fronts every AI-assisted decision. */
export interface GatewayHealth {
  status: string;
  model: string;
  /** True when the offline/sandbox stand-in is answering instead of a live model. */
  sandbox: boolean;
}

/**
 * The AI gateway — health of the shared inference layer and the audit log of
 * AI-assisted decisions (each decision is the same shape as a fraud decision).
 */
export class AiService {
  constructor(private readonly t: Transport) {}

  /** Reads the AI gateway health (model + whether the sandbox stand-in is active). */
  health(opts?: RequestOpts): Promise<GatewayHealth> {
    return this.t.get<GatewayHealth>("/v1/ai/health", opts);
  }

  /** Lists recent AI-assisted decisions. */
  listDecisions(opts?: RequestOpts): Promise<FraudDecisionSummary[]> {
    return this.t.get<FraudDecisionSummary[]>("/v1/ai/decisions", opts);
  }

  /** Fetches an AI decision (with its top reasons) by ID. */
  getDecision(decisionId: string, opts?: RequestOpts): Promise<FraudDecision> {
    required("decisionId", decisionId);
    return this.t.get<FraudDecision>(`/v1/ai/decisions/${encodeURIComponent(decisionId)}`, opts);
  }
}
