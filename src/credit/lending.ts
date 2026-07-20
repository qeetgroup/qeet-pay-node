import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** A working-capital advance offer. */
export interface LendingOffer {
  id: string;
  currency: string;
  principalMinor: number;
  feeBps: number;
  feeMinor: number;
  totalRepayableMinor: number;
  repaymentPercentBps: number;
  status: string;
  expiresAt: string;
  createdAt: string;
}

/** A disbursed loan summary, repaid as a % of daily settlement. */
export interface LoanSummary {
  id: string;
  offerId: string;
  currency: string;
  principalMinor: number;
  feeMinor: number;
  totalRepayableMinor: number;
  outstandingMinor: number;
  repaymentPercentBps: number;
  status: string;
  disbursedEntryId: string | null;
  disbursedAt: string | null;
  repaidAt: string | null;
}

/** One repayment sweep against a loan. */
export interface LoanRepayment {
  settlementAmountMinor: number;
  sweptMinor: number;
  ledgerEntryId: string | null;
  createdAt: string;
}

/** A loan with its repayment history. */
export interface Loan {
  loan: LoanSummary;
  repayments: LoanRepayment[];
}

/** The body of `lending.createOffer`. Both fields are required. */
export interface CreateOfferInput {
  currency: string;
  /** The merchant's average monthly settlement volume, in minor units — drives underwriting. */
  avgMonthlyVolumeMinor: number;
}

/** The body of `lending.repay`. `settlementAmountMinor` is required. */
export interface RepayInput {
  /** The settlement amount this sweep draws its repayment percentage from, in minor units. */
  settlementAmountMinor: number;
  sourceRef?: string;
}

/** AA-underwritten working-capital advances repaid as a % of daily settlement. */
export class LendingService {
  constructor(private readonly t: Transport) {}

  /** Underwrites and returns a working-capital offer. */
  createOffer(input: CreateOfferInput, opts?: RequestOpts): Promise<LendingOffer> {
    required("currency", input.currency);
    requiredValue("avgMonthlyVolumeMinor", input.avgMonthlyVolumeMinor);
    return this.t.post<LendingOffer>("/v1/lending/offers", input, opts);
  }

  /** Lists every outstanding offer. */
  listOffers(opts?: RequestOpts): Promise<LendingOffer[]> {
    return this.t.get<LendingOffer[]>("/v1/lending/offers", opts);
  }

  /** Accepts an offer, disbursing the loan and posting to the ledger. */
  acceptOffer(offerId: string, opts?: RequestOpts): Promise<Loan> {
    required("offerId", offerId);
    return this.t.post<Loan>(`/v1/lending/offers/${encodeURIComponent(offerId)}/accept`, undefined, opts);
  }

  /** Lists every loan. */
  listLoans(opts?: RequestOpts): Promise<LoanSummary[]> {
    return this.t.get<LoanSummary[]>("/v1/lending/loans", opts);
  }

  /** Fetches a loan (with repayments) by ID. */
  getLoan(loanId: string, opts?: RequestOpts): Promise<Loan> {
    required("loanId", loanId);
    return this.t.get<Loan>(`/v1/lending/loans/${encodeURIComponent(loanId)}`, opts);
  }

  /** Records a repayment sweep against a loan. */
  repay(loanId: string, input: RepayInput, opts?: RequestOpts): Promise<Loan> {
    required("loanId", loanId);
    requiredValue("settlementAmountMinor", input.settlementAmountMinor);
    return this.t.post<Loan>(`/v1/lending/loans/${encodeURIComponent(loanId)}/repayments`, input, opts);
  }
}
