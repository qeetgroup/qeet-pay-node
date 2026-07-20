import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** The merchant's KYB verification status across PAN, GSTIN, and bank. */
export interface KybStatus {
  merchantId: string;
  overallStatus: string;
  panStatus: string;
  gstinStatus: string;
  bankStatus: string;
  verifiedAt: string | null;
}

/** The body of `kyb.verifyBank`. Both fields are required. */
export interface VerifyBankInput {
  accountNumber: string;
  ifsc: string;
}

/** A video-based Customer Identification Process (V-CIP) session. */
export interface VcipSession {
  id: string;
  merchantId: string;
  subjectName: string;
  subjectRef: string | null;
  status: string;
  agentId: string | null;
  scheduledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  livenessScore: number | null;
  geoTag: string | null;
  retentionExpiresAt: string | null;
  failureReason: string | null;
}

/** The body of `kyb.vcip.schedule`. `subjectName` is required. */
export interface ScheduleVcipInput {
  subjectName: string;
  subjectRef?: string;
  agentId?: string;
  scheduledAt?: string;
}

/** The body of `kyb.vcip.complete`. `biometricRef` is required. */
export interface CompleteVcipInput {
  biometricRef: string;
  /** 0–100 liveness score. */
  livenessScore?: number;
  geoTag?: string;
}

/** Video KYC (V-CIP) — schedule, run, and complete/fail identity-verification sessions. */
export class VcipService {
  constructor(private readonly t: Transport) {}

  /** Lists every V-CIP session. */
  list(opts?: RequestOpts): Promise<VcipSession[]> {
    return this.t.get<VcipSession[]>("/v1/merchants/kyb/vcip", opts);
  }

  /** Schedules a V-CIP session. */
  schedule(input: ScheduleVcipInput, opts?: RequestOpts): Promise<VcipSession> {
    required("subjectName", input.subjectName);
    return this.t.post<VcipSession>("/v1/merchants/kyb/vcip", input, opts);
  }

  /** Fetches a V-CIP session by ID. */
  get(sessionId: string, opts?: RequestOpts): Promise<VcipSession> {
    required("sessionId", sessionId);
    return this.t.get<VcipSession>(`/v1/merchants/kyb/vcip/${encodeURIComponent(sessionId)}`, opts);
  }

  /** Marks a scheduled session started. */
  start(sessionId: string, opts?: RequestOpts): Promise<VcipSession> {
    required("sessionId", sessionId);
    return this.t.post<VcipSession>(`/v1/merchants/kyb/vcip/${encodeURIComponent(sessionId)}/start`, undefined, opts);
  }

  /** Completes a session with the captured biometric + liveness evidence. */
  complete(sessionId: string, input: CompleteVcipInput, opts?: RequestOpts): Promise<VcipSession> {
    required("sessionId", sessionId);
    required("biometricRef", input.biometricRef);
    return this.t.post<VcipSession>(`/v1/merchants/kyb/vcip/${encodeURIComponent(sessionId)}/complete`, input, opts);
  }

  /** Fails a session, optionally recording a reason. */
  fail(sessionId: string, reason?: string, opts?: RequestOpts): Promise<VcipSession> {
    required("sessionId", sessionId);
    return this.t.post<VcipSession>(`/v1/merchants/kyb/vcip/${encodeURIComponent(sessionId)}/fail`, { reason }, opts);
  }
}

/** An ultimate beneficial owner (UBO) of the merchant. */
export interface UboOwner {
  id: string;
  merchantId: string;
  name: string;
  pan: string | null;
  din: string | null;
  nationality: string | null;
  /** Ownership stake in basis points (1001–10000). */
  ownershipBps: number;
  controlPerson: boolean;
  panStatus: string | null;
  createdAt: string;
}

/** The body of `kyb.ubo.add`. `name` and `ownershipBps` are required. */
export interface AddUboInput {
  name: string;
  pan?: string;
  din?: string;
  nationality?: string;
  ownershipBps: number;
  controlPerson?: boolean;
}

/** UBO register — declare and manage the merchant's ultimate beneficial owners. */
export class UboService {
  constructor(private readonly t: Transport) {}

  /** Lists every declared UBO. */
  list(opts?: RequestOpts): Promise<UboOwner[]> {
    return this.t.get<UboOwner[]>("/v1/merchants/kyb/ubo", opts);
  }

  /** Declares a UBO. */
  add(input: AddUboInput, opts?: RequestOpts): Promise<UboOwner> {
    required("name", input.name);
    requiredValue("ownershipBps", input.ownershipBps);
    return this.t.post<UboOwner>("/v1/merchants/kyb/ubo", input, opts);
  }

  /** Fetches a UBO by ID. */
  get(id: string, opts?: RequestOpts): Promise<UboOwner> {
    required("id", id);
    return this.t.get<UboOwner>(`/v1/merchants/kyb/ubo/${encodeURIComponent(id)}`, opts);
  }

  /** Removes a declared UBO. */
  remove(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.delete<void>(`/v1/merchants/kyb/ubo/${encodeURIComponent(id)}`, opts);
  }
}

/**
 * KYB (Know-Your-Business) verification of the merchant's PAN, GSTIN, and bank
 * account — plus video KYC under `kyb.vcip` and the UBO register under `kyb.ubo`.
 */
export class KybService {
  /** Video KYC (V-CIP) sessions. */
  readonly vcip: VcipService;
  /** The ultimate-beneficial-owner register. */
  readonly ubo: UboService;

  constructor(private readonly t: Transport) {
    this.vcip = new VcipService(t);
    this.ubo = new UboService(t);
  }

  /** Submits the merchant's PAN for verification. */
  verifyPan(pan: string, opts?: RequestOpts): Promise<KybStatus> {
    required("pan", pan);
    return this.t.post<KybStatus>("/v1/merchants/kyb/pan", { pan }, opts);
  }

  /** Submits the merchant's GSTIN for verification. */
  verifyGstin(gstin: string, opts?: RequestOpts): Promise<KybStatus> {
    required("gstin", gstin);
    return this.t.post<KybStatus>("/v1/merchants/kyb/gstin", { gstin }, opts);
  }

  /** Submits the merchant's bank account (via penny-drop) for verification. */
  verifyBank(input: VerifyBankInput, opts?: RequestOpts): Promise<KybStatus> {
    required("accountNumber", input.accountNumber);
    required("ifsc", input.ifsc);
    return this.t.post<KybStatus>("/v1/merchants/kyb/bank", input, opts);
  }

  /** Reads the merchant's current KYB status. */
  status(opts?: RequestOpts): Promise<KybStatus> {
    return this.t.get<KybStatus>("/v1/merchants/kyb/status", opts);
  }
}
