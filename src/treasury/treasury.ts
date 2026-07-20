import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required, requiredValue } from "@/utils/validation.js";

/** What fires a sweep rule: a balance threshold or a schedule. */
export type SweepTrigger = "THRESHOLD" | "SCHEDULE";

/** One executed sweep. All money fields are integer minor units. */
export interface SweepExecution {
  id: string;
  ruleId: string;
  amountMinor: number;
  sourceBalanceBeforeMinor: number;
  ledgerEntryId: string | null;
  createdAt: string;
}

/** The result of running all due sweep rules. */
export interface SweepRun {
  evaluated: number;
  fired: number;
  totalSweptMinor: number;
  executions: SweepExecution[];
}

/** The body of `treasury.createRule`. `name`, `sourceAccountCode`, `targetAccountCode`, and `trigger` are required. */
export interface CreateSweepRuleInput {
  name: string;
  sourceAccountCode: string;
  targetAccountCode: string;
  trigger: SweepTrigger;
  /** For THRESHOLD rules: the balance above which to sweep. */
  thresholdMinor?: number;
  /** For SCHEDULE rules: the cron/interval expression. */
  schedule?: string;
  /** Minimum balance to leave behind in the source account. */
  keepMinor?: number;
}

/** An automated cash-sweep rule. */
export interface SweepRule {
  id: string;
  name: string;
  sourceAccountCode: string;
  targetAccountCode: string;
  trigger: string;
  thresholdMinor: number | null;
  schedule: string | null;
  keepMinor: number | null;
  currency: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

/** An idle-cash recommendation derived from the settlement balance + forecast. */
export interface IdleCashRecommendation {
  settlementBalanceMinor: number;
  suggestedBufferMinor: number;
  idleCashMinor: number;
  avgDailyNetMinor: number;
  projectedEndBalanceMinor: number;
  horizonDays: number;
  recommendation: string;
}

/**
 * Treasury — automated cash-sweep rules (threshold/schedule), sweep execution,
 * and idle-cash recommendations from the settlement balance and cash-flow
 * forecast.
 */
export class TreasuryService {
  constructor(private readonly t: Transport) {}

  /** Runs every due sweep rule now. */
  runSweeps(opts?: RequestOpts): Promise<SweepRun> {
    return this.t.post<SweepRun>("/v1/treasury/sweeps/run", undefined, opts);
  }

  /** Lists recent sweep executions. */
  listSweeps(opts?: RequestOpts): Promise<SweepExecution[]> {
    return this.t.get<SweepExecution[]>("/v1/treasury/sweeps", opts);
  }

  /** Lists every sweep rule. */
  listRules(opts?: RequestOpts): Promise<SweepRule[]> {
    return this.t.get<SweepRule[]>("/v1/treasury/rules", opts);
  }

  /** Creates a sweep rule. */
  createRule(input: CreateSweepRuleInput, opts?: RequestOpts): Promise<SweepRule> {
    required("name", input.name);
    required("sourceAccountCode", input.sourceAccountCode);
    required("targetAccountCode", input.targetAccountCode);
    requiredValue("trigger", input.trigger);
    return this.t.post<SweepRule>("/v1/treasury/rules", input, opts);
  }

  /** Fetches a sweep rule by ID. */
  getRule(ruleId: string, opts?: RequestOpts): Promise<SweepRule> {
    required("ruleId", ruleId);
    return this.t.get<SweepRule>(`/v1/treasury/rules/${encodeURIComponent(ruleId)}`, opts);
  }

  /** Pauses a sweep rule. */
  pauseRule(ruleId: string, opts?: RequestOpts): Promise<SweepRule> {
    required("ruleId", ruleId);
    return this.t.post<SweepRule>(`/v1/treasury/rules/${encodeURIComponent(ruleId)}/pause`, undefined, opts);
  }

  /** Resumes a paused sweep rule. */
  resumeRule(ruleId: string, opts?: RequestOpts): Promise<SweepRule> {
    required("ruleId", ruleId);
    return this.t.post<SweepRule>(`/v1/treasury/rules/${encodeURIComponent(ruleId)}/resume`, undefined, opts);
  }

  /** An idle-cash recommendation (both windows default to 30 days). */
  recommendations(horizonDays?: number, windowDays?: number, opts?: RequestOpts): Promise<IdleCashRecommendation> {
    return this.t.get<IdleCashRecommendation>("/v1/treasury/recommendations", { ...opts, query: { horizonDays, windowDays } });
  }
}
