import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required } from "@/utils/validation.js";

/** One SHAP-style feature contribution behind a fraud decision. */
export interface FraudReason {
  feature: string;
  contribution: number;
  value: number;
  reason: string;
}

/** A fraud-scoring decision, list view. */
export interface FraudDecisionSummary {
  id: string;
  paymentId: string | null;
  score: number;
  decision: string;
  model: string;
  createdAt: string;
}

/** A fraud-scoring decision with its top contributing reasons. */
export interface FraudDecision {
  id: string;
  paymentId: string | null;
  score: number;
  decision: string;
  model: string;
  topReasons: FraudReason[];
  aiDecisionId: string | null;
  createdAt: string;
}

/** Fraud decisions — the scored allow/review/deny verdicts recorded per payment. */
export class FraudService {
  constructor(private readonly t: Transport) {}

  /** Lists recent fraud decisions. */
  listDecisions(opts?: RequestOpts): Promise<FraudDecisionSummary[]> {
    return this.t.get<FraudDecisionSummary[]>("/v1/fraud/decisions", opts);
  }

  /** Fetches a fraud decision (with its top reasons) by ID. */
  getDecision(id: string, opts?: RequestOpts): Promise<FraudDecision> {
    required("id", id);
    return this.t.get<FraudDecision>(`/v1/fraud/decisions/${encodeURIComponent(id)}`, opts);
  }
}
