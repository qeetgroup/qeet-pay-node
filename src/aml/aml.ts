import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required, requiredValue } from "@/utils/validation.js";

/** The kind of party being sanctions-screened. */
export type AmlPartyType = "INDIVIDUAL" | "BUSINESS" | "BENEFICIARY";

/** The lifecycle status of a transaction-monitoring alert. */
export type AmlAlertStatus = "OPEN" | "DISMISSED" | "ESCALATED";

/** The disposition an AML case is closed with. */
export type AmlCaseDisposition = "CLEARED" | "FALSE_POSITIVE" | "STR_FILED";

/** The body of `aml.screen`. `partyType` and `partyName` are required. */
export interface ScreenInput {
  partyType: AmlPartyType;
  partyName: string;
  /** PAN / registration / account number, if known. */
  identifier?: string;
}

/** The result of a sanctions/PEP/adverse-media screen. */
export interface Screening {
  id: string;
  partyType: string;
  partyName: string;
  identifier: string | null;
  result: string;
  matchCount: number;
  riskScore: number;
  screenedAt: string;
}

/** The body of `aml.monitor` — a single transaction evaluated against the rule engine. `transactionRef`, `amountMinor`, and `currency` are required. */
export interface MonitorInput {
  transactionRef: string;
  amountMinor: number;
  currency: string;
  mcc?: number;
  countryCode?: string;
  txnCount24h?: number;
  amount24hMinor?: number;
  beneficiaryRef?: string;
}

/** A transaction-monitoring alert. */
export interface AmlAlert {
  id: string;
  subjectRef: string | null;
  transactionRef: string | null;
  ruleCode: string;
  category: string;
  riskScore: number;
  severity: string;
  status: string;
  caseId: string | null;
  createdAt: string;
}

/** The alerts raised by monitoring one transaction. */
export interface MonitorResult {
  alertCount: number;
  alerts: AmlAlert[];
}

/** The body of `aml.muleScan`. `beneficiaryRef` is required. */
export interface MuleScanInput {
  beneficiaryRef: string;
  inboundMinor?: number;
  outboundMinor?: number;
  inboundCount?: number;
  outboundCount?: number;
  medianHoldSeconds?: number;
  distinctCounterparties?: number;
}

/** A mule-account risk assessment. */
export interface MuleScanResult {
  beneficiaryRef: string;
  riskScore: number;
  severity: string;
  flagged: boolean;
  reasons: string[];
}

/** An AML investigation case. */
export interface AmlCase {
  id: string;
  subject: string;
  description: string | null;
  status: string;
  disposition: string | null;
  riskScore: number;
  alertCount: number;
  openedAt: string;
  closedAt: string | null;
}

/** The body of `aml.createCase`. `subject` is required. */
export interface CreateCaseInput {
  subject: string;
  description?: string;
  /** Alert IDs to attach to the case. */
  alertIds?: string[];
}

/** The body of `aml.closeCase`. `disposition` is required. */
export interface CloseCaseInput {
  disposition: AmlCaseDisposition;
}

/** A Suspicious Transaction Report (STR) filed with the FIU-IND. */
export interface StrReport {
  id: string;
  caseId: string | null;
  subject: string;
  grounds: string;
  status: string;
  fiuReferenceId: string | null;
  createdAt: string;
  filedAt: string | null;
}

/** The body of `aml.createStrReport`. `subject` and `grounds` are required. */
export interface CreateStrInput {
  caseId?: string;
  subject: string;
  grounds: string;
  /** File with the FIU immediately instead of leaving it in DRAFT. */
  fileImmediately?: boolean;
}

/**
 * AML/CFT: sanctions screening, real-time transaction monitoring, mule-account
 * scanning, case management, and STR filing to the FIU-IND.
 */
export class AmlService {
  constructor(private readonly t: Transport) {}

  /** Lists transaction-monitoring alerts, optionally filtered by status. */
  listAlerts(status?: AmlAlertStatus, opts?: RequestOpts): Promise<AmlAlert[]> {
    return this.t.get<AmlAlert[]>("/v1/aml/alerts", { ...opts, query: { status } });
  }

  /** Screens a party against sanctions / PEP / adverse-media lists. */
  screen(input: ScreenInput, opts?: RequestOpts): Promise<Screening> {
    requiredValue("partyType", input.partyType);
    required("partyName", input.partyName);
    return this.t.post<Screening>("/v1/aml/screen", input, opts);
  }

  /** Evaluates a transaction against the monitoring rules, raising any alerts. */
  monitor(input: MonitorInput, opts?: RequestOpts): Promise<MonitorResult> {
    required("transactionRef", input.transactionRef);
    requiredValue("amountMinor", input.amountMinor);
    required("currency", input.currency);
    return this.t.post<MonitorResult>("/v1/aml/monitor", input, opts);
  }

  /** Scores a beneficiary account for mule-account behaviour. */
  muleScan(input: MuleScanInput, opts?: RequestOpts): Promise<MuleScanResult> {
    required("beneficiaryRef", input.beneficiaryRef);
    return this.t.post<MuleScanResult>("/v1/aml/mule-scan", input, opts);
  }

  /** Lists every AML case. */
  listCases(opts?: RequestOpts): Promise<AmlCase[]> {
    return this.t.get<AmlCase[]>("/v1/aml/cases", opts);
  }

  /** Opens an AML case, optionally attaching alerts. */
  createCase(input: CreateCaseInput, opts?: RequestOpts): Promise<AmlCase> {
    required("subject", input.subject);
    return this.t.post<AmlCase>("/v1/aml/cases", input, opts);
  }

  /** Closes a case with a disposition. */
  closeCase(id: string, input: CloseCaseInput, opts?: RequestOpts): Promise<AmlCase> {
    required("id", id);
    requiredValue("disposition", input.disposition);
    return this.t.post<AmlCase>(`/v1/aml/cases/${encodeURIComponent(id)}/close`, input, opts);
  }

  /** Lists every STR. */
  listStrReports(opts?: RequestOpts): Promise<StrReport[]> {
    return this.t.get<StrReport[]>("/v1/aml/str-reports", opts);
  }

  /** Drafts (and optionally files) a Suspicious Transaction Report. */
  createStrReport(input: CreateStrInput, opts?: RequestOpts): Promise<StrReport> {
    required("subject", input.subject);
    required("grounds", input.grounds);
    return this.t.post<StrReport>("/v1/aml/str-reports", input, opts);
  }
}
