import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** A buy-now-pay-later agreement summary. */
export interface BnplAgreementSummary {
  id: string;
  customerRef: string;
  orderRef: string;
  currency: string;
  orderAmountMinor: number;
  interestBps: number;
  totalPayableMinor: number;
  installmentsCount: number;
  paidInstallments: number;
  status: string;
  createdAt: string;
  settledAt: string | null;
}

/** One installment within a BNPL agreement. */
export interface BnplInstallment {
  seq: number;
  dueDate: string;
  amountMinor: number;
  status: string;
  paidAt: string | null;
}

/** A BNPL agreement with its installment schedule. */
export interface BnplAgreement {
  agreement: BnplAgreementSummary;
  installments: BnplInstallment[];
}

/** The body of `bnpl.createAgreement`. All fields are required. */
export interface CreateBnplAgreementInput {
  customerRef: string;
  orderRef: string;
  orderAmountMinor: number;
  currency: string;
  /** Number of installments to split the order into. */
  installments: number;
  /** Interest across the plan, in basis points. */
  interestBps: number;
  /** ISO date `YYYY-MM-DD` of the first installment. */
  firstDueDate: string;
}

/** Checkout installments (BNPL): split an order into a scheduled installment plan. */
export class BnplService {
  constructor(private readonly t: Transport) {}

  /** Creates a BNPL agreement with an installment schedule (HTTP 201). */
  createAgreement(input: CreateBnplAgreementInput, opts?: RequestOpts): Promise<BnplAgreement> {
    required("customerRef", input.customerRef);
    required("orderRef", input.orderRef);
    requiredValue("orderAmountMinor", input.orderAmountMinor);
    required("currency", input.currency);
    requiredValue("installments", input.installments);
    requiredValue("interestBps", input.interestBps);
    required("firstDueDate", input.firstDueDate);
    return this.t.post<BnplAgreement>("/v1/bnpl/agreements", input, opts);
  }

  /** Lists every BNPL agreement. */
  listAgreements(opts?: RequestOpts): Promise<BnplAgreementSummary[]> {
    return this.t.get<BnplAgreementSummary[]>("/v1/bnpl/agreements", opts);
  }

  /** Fetches an agreement (with installments) by ID. */
  getAgreement(agreementId: string, opts?: RequestOpts): Promise<BnplAgreement> {
    required("agreementId", agreementId);
    return this.t.get<BnplAgreement>(`/v1/bnpl/agreements/${encodeURIComponent(agreementId)}`, opts);
  }

  /** Pays a specific installment (by sequence number). */
  payInstallment(agreementId: string, seq: number, opts?: RequestOpts): Promise<BnplAgreement> {
    required("agreementId", agreementId);
    requiredValue("seq", seq);
    return this.t.post<BnplAgreement>(`/v1/bnpl/agreements/${encodeURIComponent(agreementId)}/installments/${encodeURIComponent(String(seq))}/pay`, undefined, opts);
  }
}
