import type { IdempotentOpts, RequestOpts } from "@/client/options.js";
import { newIdempotencyKey, type Transport } from "@/transport/index.js";
import { required, requiredValue } from "@/utils/validation.js";

/** A scoped, capped, revocable grant of payment authority to an AI agent. All money fields are integer minor units. */
export interface AgenticMandate {
  id: string;
  agentId: string;
  label: string | null;
  /** Per-transaction ceiling. */
  maxTxnMinor: number;
  /** Lifetime cumulative ceiling. */
  cumulativeCapMinor: number;
  spentMinor: number;
  remainingMinor: number;
  allowedOperations: string[];
  allowedPayees: string[];
  validFrom: string | null;
  expiresAt: string | null;
  status: string;
  createdAt: string;
  revokedAt: string | null;
}

/** One recorded authorize decision made against a mandate. */
export interface MandateUse {
  id: string;
  operation: string;
  payeeRef: string | null;
  amountMinor: number;
  allowed: boolean;
  reason: string | null;
  createdAt: string;
}

/** A mandate with its full decision history. */
export interface MandateDetail {
  mandate: AgenticMandate;
  uses: MandateUse[];
}

/** The body of `agentic.mandates.issue`. `agentId`, `maxTxnMinor`, and `cumulativeCapMinor` are required. */
export interface IssueMandateInput {
  agentId: string;
  label?: string;
  maxTxnMinor: number;
  cumulativeCapMinor: number;
  /** Operations the agent may perform (empty = all). */
  allowedOperations?: string[];
  /** Payee refs the agent may pay (empty = all). */
  allowedPayees?: string[];
  validFrom?: string;
  expiresAt?: string;
}

/** The body of `agentic.mandates.authorize`. `operation` and `amountMinor` are required. */
export interface AuthorizeInput {
  operation: string;
  payeeRef?: string;
  amountMinor: number;
  /** Whether to record the spend against the cap (default true). */
  capture?: boolean;
}

/** The deterministic ALLOW/DENY verdict for a proposed agent action. */
export interface AuthorizationDecision {
  mandateId: string;
  allowed: boolean;
  reason: string | null;
  operation: string;
  payeeRef: string | null;
  amountMinor: number;
  spentMinor: number;
  remainingMinor: number;
  useId: string | null;
}

/**
 * Agent mandates — issue scoped, capped, revocable authority to an AI agent, ask
 * for a deterministic ALLOW/DENY on a proposed action (idempotent on an
 * agent-supplied key), revoke it, and read the decision history. No money moves
 * here; the decision gates the real action elsewhere.
 */
export class AgenticMandatesService {
  constructor(private readonly t: Transport) {}

  /** Lists every mandate. */
  list(opts?: RequestOpts): Promise<AgenticMandate[]> {
    return this.t.get<AgenticMandate[]>("/v1/agentic/mandates", opts);
  }

  /** Issues a mandate to an agent (HTTP 201). */
  issue(input: IssueMandateInput, opts?: RequestOpts): Promise<AgenticMandate> {
    required("agentId", input.agentId);
    requiredValue("maxTxnMinor", input.maxTxnMinor);
    requiredValue("cumulativeCapMinor", input.cumulativeCapMinor);
    return this.t.post<AgenticMandate>("/v1/agentic/mandates", input, opts);
  }

  /** Fetches a mandate with its decision history. */
  get(mandateId: string, opts?: RequestOpts): Promise<MandateDetail> {
    required("mandateId", mandateId);
    return this.t.get<MandateDetail>(`/v1/agentic/mandates/${encodeURIComponent(mandateId)}`, opts);
  }

  /** Asks for a deterministic ALLOW/DENY on a proposed action (idempotent). */
  authorize(mandateId: string, input: AuthorizeInput, opts: IdempotentOpts = {}): Promise<AuthorizationDecision> {
    required("mandateId", mandateId);
    required("operation", input.operation);
    requiredValue("amountMinor", input.amountMinor);
    const key = opts.idempotencyKey ?? newIdempotencyKey();
    return this.t.post<AuthorizationDecision>(`/v1/agentic/mandates/${encodeURIComponent(mandateId)}/authorize`, input, {
      idempotent: true,
      headers: { "idempotency-key": key },
      signal: opts.signal,
    });
  }

  /** Revokes a mandate, optionally recording a reason. */
  revoke(mandateId: string, reason?: string, opts?: RequestOpts): Promise<AgenticMandate> {
    required("mandateId", mandateId);
    return this.t.post<AgenticMandate>(`/v1/agentic/mandates/${encodeURIComponent(mandateId)}/revoke`, { reason }, opts);
  }
}
