import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** A dunning retry rule. */
export interface DunningRule {
  id: string;
  name: string;
  failureCodePattern: string | null;
  retryIntervalHours: number;
  maxAttempts: number;
  notifyChannels: string | null;
  active: boolean;
}

/** One dunning retry attempt against a subscription. */
export interface DunningAttempt {
  id: string;
  subscriptionId: string;
  attemptNumber: number;
  scheduledAt: string;
  attemptedAt: string | null;
  result: string | null;
  failureReason: string | null;
  failureCategory: string | null;
  recommendedDelayHours: number | null;
  recommendedChannels: string | null;
  classificationRationale: string | null;
}

/** An explainable classification of a UPI failure code — no state change. */
export interface FailureClassification {
  category: string;
  retryable: boolean;
  recommendedDelayHours: number;
  recommendedChannels: string;
  rationale: string;
}

/** The body of `dunning.createRule`. `name`, `retryIntervalHours`, and `maxAttempts` are required. */
export interface CreateDunningRuleInput {
  name: string;
  failureCodePattern?: string;
  retryIntervalHours: number;
  maxAttempts: number;
  notifyChannels?: string;
}

/** The body of `dunning.aiRecommend`. `failureCode` is required; the rest are optional context signals. */
export interface AiRecommendInput {
  failureCode: string;
  daysUntilPayday?: number;
  /** 0.0–1.0 customer engagement score. */
  engagementScore?: number;
  preferredChannel?: string;
  preferredLanguage?: string;
  customerContactHint?: string;
}

/** An AI-assisted, explainable recovery recommendation (no state change). */
export interface AiRecommendation {
  subscriptionId: string;
  category: string;
  retryable: boolean;
  recommendedDelayHours: number;
  /** The channels to try, in order. */
  channelOrder: string[];
  messageTone: string;
  reasons: string[];
  aiAssisted: boolean;
  decisionId: string | null;
}

/** Dunning: configure retry rules, classify UPI failures, trigger adaptive smart retries, and get AI recovery recommendations. */
export class DunningService {
  constructor(private readonly t: Transport) {}

  /** Creates a retry rule (HTTP 201). */
  createRule(input: CreateDunningRuleInput, opts?: RequestOpts): Promise<DunningRule> {
    required("name", input.name);
    return this.t.post<DunningRule>("/v1/dunning/rules", input, opts);
  }

  /** Lists every retry rule. */
  listRules(opts?: RequestOpts): Promise<DunningRule[]> {
    return this.t.get<DunningRule[]>("/v1/dunning/rules", opts);
  }

  /** Lists the retry attempt history for a subscription. */
  attempts(subscriptionId: string, opts?: RequestOpts): Promise<DunningAttempt[]> {
    required("subscriptionId", subscriptionId);
    return this.t.get<DunningAttempt[]>(`/v1/dunning/subscriptions/${encodeURIComponent(subscriptionId)}/attempts`, opts);
  }

  /** Classifies a UPI failure code (explainable, no state change). */
  classify(failureCode: string, opts?: RequestOpts): Promise<FailureClassification> {
    required("failureCode", failureCode);
    return this.t.post<FailureClassification>("/v1/dunning/classify", { failureCode }, opts);
  }

  /** Classifies the failure and schedules an adaptive retry accordingly. */
  triggerSmart(subscriptionId: string, failureCode: string, opts?: RequestOpts): Promise<DunningAttempt> {
    required("subscriptionId", subscriptionId);
    required("failureCode", failureCode);
    return this.t.post<DunningAttempt>(`/v1/dunning/subscriptions/${encodeURIComponent(subscriptionId)}/trigger-smart`, { failureCode }, opts);
  }

  /** Gets an AI-assisted, explainable recovery recommendation for a failed subscription charge (no state change). */
  aiRecommend(subscriptionId: string, input: AiRecommendInput, opts?: RequestOpts): Promise<AiRecommendation> {
    required("subscriptionId", subscriptionId);
    required("failureCode", input.failureCode);
    return this.t.post<AiRecommendation>(`/v1/dunning/subscriptions/${encodeURIComponent(subscriptionId)}/ai-recommend`, input, opts);
  }
}
