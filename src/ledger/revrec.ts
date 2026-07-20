import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** How revenue is recognized across the schedule. */
export type RecognitionMethod = "STRAIGHT_LINE" | "IMMEDIATE";

/** A revenue-recognition schedule summary (IndAS 115). */
export interface RevRecScheduleSummary {
  id: string;
  sourceType: string;
  sourceRef: string | null;
  currency: string;
  totalMinor: number;
  recognizedMinor: number;
  method: string;
  status: string;
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

/** One period entry within a revenue-recognition schedule. */
export interface RevRecEntry {
  id: string;
  seq: number;
  periodStart: string;
  periodEnd: string;
  amountMinor: number;
  status: string;
  ledgerEntryId: string | null;
  recognizedAt: string | null;
}

/** A revenue-recognition schedule with its period entries. */
export interface RevRecSchedule {
  schedule: RevRecScheduleSummary;
  deferralEntryId: string | null;
  entries: RevRecEntry[];
}

/** The body of `revrec.createSchedule`. `sourceType`, `totalMinor`, and `currency` are required. */
export interface CreateScheduleInput {
  sourceType: string;
  sourceRef?: string;
  totalMinor: number;
  currency: string;
  /** Defaults to STRAIGHT_LINE server-side. */
  method?: RecognitionMethod;
  /** ISO date `YYYY-MM-DD`; defaults to today server-side. */
  start?: string;
  /** Number of periods to spread across; defaults to 1 server-side. */
  periods?: number;
}

/** Revenue recognition (IndAS 115): deferral schedules and ratable recognition. */
export class RevRecService {
  constructor(private readonly t: Transport) {}

  /** Creates a recognition schedule, posting the deferral entry. */
  createSchedule(input: CreateScheduleInput, opts?: RequestOpts): Promise<RevRecSchedule> {
    required("sourceType", input.sourceType);
    requiredValue("totalMinor", input.totalMinor);
    required("currency", input.currency);
    return this.t.post<RevRecSchedule>("/v1/revrec/schedules", input, opts);
  }

  /** Lists every recognition schedule. */
  listSchedules(opts?: RequestOpts): Promise<RevRecScheduleSummary[]> {
    return this.t.get<RevRecScheduleSummary[]>("/v1/revrec/schedules", opts);
  }

  /** Fetches a schedule (with entries) by ID. */
  getSchedule(scheduleId: string, opts?: RequestOpts): Promise<RevRecSchedule> {
    required("scheduleId", scheduleId);
    return this.t.get<RevRecSchedule>(`/v1/revrec/schedules/${encodeURIComponent(scheduleId)}`, opts);
  }

  /** Recognizes any due periods as of `asOf` (ISO date; defaults to today), posting ledger entries. */
  recognize(scheduleId: string, asOf?: string, opts?: RequestOpts): Promise<RevRecSchedule> {
    required("scheduleId", scheduleId);
    return this.t.post<RevRecSchedule>(`/v1/revrec/schedules/${encodeURIComponent(scheduleId)}/recognize`, undefined, {
      ...opts,
      query: { asOf },
    });
  }
}
