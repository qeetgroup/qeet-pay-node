import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** An embedded insurance product. */
export type InsuranceProduct = "PAYMENT_PROTECTION" | "FRAUD_COVER" | "SUBSCRIPTION_INTERRUPTION";

/** An insurance policy summary. */
export interface PolicySummary {
  id: string;
  product: string;
  holderRef: string;
  currency: string;
  premiumMinor: number;
  coverAmountMinor: number;
  status: string;
  createdAt: string;
  cancelledAt: string | null;
}

/** A claim against a policy. */
export interface InsuranceClaim {
  id: string;
  policyId: string;
  amountMinor: number;
  reason: string | null;
  status: string;
  payoutEntryId: string | null;
  createdAt: string;
  decidedAt: string | null;
}

/** A policy with its claim history. */
export interface Policy {
  policy: PolicySummary;
  claims: InsuranceClaim[];
}

/** The body of `insurance.issuePolicy`. `product`, `holderRef`, `premiumMinor`, `coverAmountMinor`, and `currency` are required. */
export interface IssuePolicyInput {
  product: InsuranceProduct;
  holderRef: string;
  premiumMinor: number;
  coverAmountMinor: number;
  currency: string;
}

/** The body of `insurance.fileClaim`. `amountMinor` is required. */
export interface FileClaimInput {
  amountMinor: number;
  reason?: string;
}

/** Embedded insurance: issue policies, file claims, and approve/reject them. */
export class InsuranceService {
  constructor(private readonly t: Transport) {}

  /** Issues a policy (HTTP 201). */
  issuePolicy(input: IssuePolicyInput, opts?: RequestOpts): Promise<Policy> {
    requiredValue("product", input.product);
    required("holderRef", input.holderRef);
    requiredValue("premiumMinor", input.premiumMinor);
    requiredValue("coverAmountMinor", input.coverAmountMinor);
    required("currency", input.currency);
    return this.t.post<Policy>("/v1/insurance/policies", input, opts);
  }

  /** Lists every policy. */
  listPolicies(opts?: RequestOpts): Promise<PolicySummary[]> {
    return this.t.get<PolicySummary[]>("/v1/insurance/policies", opts);
  }

  /** Fetches a policy (with claims) by ID. */
  getPolicy(policyId: string, opts?: RequestOpts): Promise<Policy> {
    required("policyId", policyId);
    return this.t.get<Policy>(`/v1/insurance/policies/${encodeURIComponent(policyId)}`, opts);
  }

  /** Cancels a policy. */
  cancelPolicy(policyId: string, opts?: RequestOpts): Promise<Policy> {
    required("policyId", policyId);
    return this.t.post<Policy>(`/v1/insurance/policies/${encodeURIComponent(policyId)}/cancel`, undefined, opts);
  }

  /** Files a claim against a policy (HTTP 201). */
  fileClaim(policyId: string, input: FileClaimInput, opts?: RequestOpts): Promise<InsuranceClaim> {
    required("policyId", policyId);
    requiredValue("amountMinor", input.amountMinor);
    return this.t.post<InsuranceClaim>(`/v1/insurance/policies/${encodeURIComponent(policyId)}/claims`, input, opts);
  }

  /** Approves a claim, posting the payout. */
  approveClaim(claimId: string, opts?: RequestOpts): Promise<InsuranceClaim> {
    required("claimId", claimId);
    return this.t.post<InsuranceClaim>(`/v1/insurance/claims/${encodeURIComponent(claimId)}/approve`, undefined, opts);
  }

  /** Rejects a claim, optionally with a note. */
  rejectClaim(claimId: string, note?: string, opts?: RequestOpts): Promise<InsuranceClaim> {
    required("claimId", claimId);
    const body = note ? { note } : undefined;
    return this.t.post<InsuranceClaim>(`/v1/insurance/claims/${encodeURIComponent(claimId)}/reject`, body, opts);
  }
}
