import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required } from "@/utils/validation.js";

/** A customer's KYC record (Aadhaar + PAN + consent). */
export interface KycCustomer {
  id: string;
  merchantId: string;
  customerRef: string;
  fullName: string;
  aadhaarLast4: string | null;
  aadhaarTxnId: string | null;
  aadhaarStatus: string | null;
  pan: string | null;
  panStatus: string | null;
  consentGiven: boolean;
  consentAt: string | null;
  overallStatus: string;
  verifiedAt: string | null;
}

/** The body of `kyc.create`. `customerRef` and `fullName` are required. */
export interface CreateCustomerInput {
  customerRef: string;
  fullName: string;
  consentGiven?: boolean;
  consentArtifact?: string;
}

/** The body of `kyc.verifyAadhaar`. Both fields are required. */
export interface AadhaarVerifyInput {
  txnId: string;
  otp: string;
}

/** Customer KYC — Aadhaar (OTP) + PAN verification with DPDP-style consent capture. */
export class KycService {
  constructor(private readonly t: Transport) {}

  /** Lists every KYC customer. */
  list(opts?: RequestOpts): Promise<KycCustomer[]> {
    return this.t.get<KycCustomer[]>("/v1/kyc/customers", opts);
  }

  /** Creates a KYC customer record. */
  create(input: CreateCustomerInput, opts?: RequestOpts): Promise<KycCustomer> {
    required("customerRef", input.customerRef);
    required("fullName", input.fullName);
    return this.t.post<KycCustomer>("/v1/kyc/customers", input, opts);
  }

  /** Fetches a KYC customer by ID. */
  get(id: string, opts?: RequestOpts): Promise<KycCustomer> {
    required("id", id);
    return this.t.get<KycCustomer>(`/v1/kyc/customers/${encodeURIComponent(id)}`, opts);
  }

  /** Submits the customer's PAN for verification. */
  submitPan(id: string, pan: string, opts?: RequestOpts): Promise<KycCustomer> {
    required("id", id);
    required("pan", pan);
    return this.t.post<KycCustomer>(`/v1/kyc/customers/${encodeURIComponent(id)}/pan`, { pan }, opts);
  }

  /** Records the customer's KYC consent, optionally with a consent artifact. */
  giveConsent(id: string, consentArtifact?: string, opts?: RequestOpts): Promise<KycCustomer> {
    required("id", id);
    return this.t.post<KycCustomer>(`/v1/kyc/customers/${encodeURIComponent(id)}/consent`, { consentArtifact }, opts);
  }

  /** Initiates Aadhaar verification, triggering an OTP; returns a txn to complete with `verifyAadhaar`. */
  initiateAadhaar(id: string, aadhaar: string, opts?: RequestOpts): Promise<KycCustomer> {
    required("id", id);
    required("aadhaar", aadhaar);
    return this.t.post<KycCustomer>(`/v1/kyc/customers/${encodeURIComponent(id)}/aadhaar/initiate`, { aadhaar }, opts);
  }

  /** Completes Aadhaar verification with the OTP. */
  verifyAadhaar(id: string, input: AadhaarVerifyInput, opts?: RequestOpts): Promise<KycCustomer> {
    required("id", id);
    required("txnId", input.txnId);
    required("otp", input.otp);
    return this.t.post<KycCustomer>(`/v1/kyc/customers/${encodeURIComponent(id)}/aadhaar/verify`, input, opts);
  }
}
