import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** Bucket granularity for the TPV series. */
export type Granularity = "DAY" | "WEEK" | "MONTH";

/** One total-payment-volume bucket. */
export interface TpvBucket {
  period: string;
  totalMinor: number;
  txCount: number;
}

/** One row of the MRR movement waterfall. */
export interface MrrWaterfallRow {
  period: string;
  newMrr: number;
  expansion: number;
  contraction: number;
  churn: number;
  reactivation: number;
  netChange: number;
}

/** Annualized recurring revenue (derived from current MRR). */
export interface ArrView {
  mrrMinor: number;
  arrMinor: number;
}

/** Payment success rate over a window. */
export interface SuccessRate {
  captured: number;
  failed: number;
  ratePercent: number;
}

/** One point on the cash-flow projection. */
export interface ForecastPoint {
  day: number;
  date: string;
  projectedBalanceMinor: number;
}

/** A settlement-balance cash-flow forecast, projected from the ledger + trailing net TPV. */
export interface CashFlowForecast {
  startingBalanceMinor: number;
  avgDailyNetMinor: number;
  horizonDays: number;
  projectedEndBalanceMinor: number;
  recommendation: string;
  points: ForecastPoint[];
}

/** A time window (`from`/`to` are ISO-8601 timestamps). */
export interface TimeWindow {
  from: string;
  to: string;
}

/** Settlement/reconciliation health. */
export interface ReconHealth {
  totalSettlements: number;
  reconciledCount: number;
  discrepancyCount: number;
  pendingCount: number;
  nodalBalanceMinor: number;
  nodalHealthy: boolean;
  status: string;
  asOf: string;
}

/** GST return filing posture. */
export interface FilingSummary {
  totalReturns: number;
  filedCount: number;
  preparedCount: number;
  draftCount: number;
  errorCount: number;
  totalTaxFiledMinor: number;
  latestFiledPeriod: string | null;
  status: string;
  asOf: string;
}

/** Fraud-scoring posture. */
export interface FraudPosture {
  scoringEnabled: boolean;
  mode: string;
  description: string;
  asOf: string;
}

/** KYB onboarding posture. */
export interface KybOnboarding {
  overallStatus: string;
  panStatus: string;
  gstinStatus: string;
  bankStatus: string;
  onboardingComplete: boolean;
  verifiedAt: string | null;
  asOf: string;
}

/** Headline financial KPIs. All money fields are integer minor units. */
export interface FinancialKpis {
  currentMrrMinor: number;
  currentArrMinor: number;
  trailingTpvMinor: number;
  trailingSuccessRatePercent: number;
  windowDays: number;
  asOf: string;
}

/** A rolled-up compliance & financial health snapshot for the merchant. */
export interface ComplianceHealth {
  merchantId: string;
  generatedAt: string;
  overallStatus: string;
  reconciliation: ReconHealth;
  filing: FilingSummary;
  fraud: FraudPosture;
  kyb: KybOnboarding;
  kpis: FinancialKpis;
}

/** Analytics: TPV, MRR/ARR, success rate, cash-flow forecasting, and a compliance-health snapshot. */
export class AnalyticsService {
  constructor(private readonly t: Transport) {}

  /** Total payment volume, bucketed by `granularity` (default DAY) over `[from, to)`. */
  tpv(window: TimeWindow, granularity: Granularity = "DAY", opts?: RequestOpts): Promise<TpvBucket[]> {
    required("from", window.from);
    required("to", window.to);
    return this.t.get<TpvBucket[]>("/v1/analytics/tpv", { ...opts, query: { from: window.from, to: window.to, granularity } });
  }

  /** The MRR movement waterfall over `[from, to)`. */
  mrr(window: TimeWindow, opts?: RequestOpts): Promise<MrrWaterfallRow[]> {
    required("from", window.from);
    required("to", window.to);
    return this.t.get<MrrWaterfallRow[]>("/v1/analytics/mrr", { ...opts, query: { from: window.from, to: window.to } });
  }

  /** Current annualized recurring revenue. */
  arr(opts?: RequestOpts): Promise<ArrView> {
    return this.t.get<ArrView>("/v1/analytics/arr", opts);
  }

  /** Payment success rate over `[from, to)`, optionally filtered to a single method. */
  successRate(window: TimeWindow, method?: string, opts?: RequestOpts): Promise<SuccessRate> {
    required("from", window.from);
    required("to", window.to);
    return this.t.get<SuccessRate>("/v1/analytics/success-rate", { ...opts, query: { from: window.from, to: window.to, method } });
  }

  /** A settlement-balance cash-flow forecast (both windows default to 30 days). */
  cashFlowForecast(horizonDays?: number, windowDays?: number, opts?: RequestOpts): Promise<CashFlowForecast> {
    return this.t.get<CashFlowForecast>("/v1/analytics/cash-flow-forecast", { ...opts, query: { horizonDays, windowDays } });
  }

  /** A rolled-up compliance & financial health snapshot (window defaults to 30 days). */
  complianceHealth(windowDays?: number, opts?: RequestOpts): Promise<ComplianceHealth> {
    return this.t.get<ComplianceHealth>("/v1/analytics/compliance-health", { ...opts, query: { windowDays } });
  }
}
