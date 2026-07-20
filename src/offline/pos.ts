import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required, requiredValue } from "@/utils/validation.js";

/** A registered POS terminal. */
export interface PosDevice {
  id: string;
  label: string;
  serialNo: string;
  status: string;
  createdAt: string;
}

/** A card-present POS transaction. All money fields are integer minor units. */
export interface PosTransaction {
  id: string;
  deviceId: string;
  amountMinor: number;
  currency: string;
  method: string | null;
  rrn: string | null;
  ledgerEntryId: string | null;
  createdAt: string;
}

/** The body of `offline.pos.registerDevice`. Both fields are required. */
export interface RegisterDeviceInput {
  label: string;
  serialNo: string;
}

/** The body of `offline.pos.capture`. `deviceId` and `amountMinor` are required. */
export interface PosCaptureInput {
  deviceId: string;
  amountMinor: number;
  currency?: string;
  method?: string;
}

/** POS — register card-present terminals and capture their transactions. */
export class PosService {
  constructor(private readonly t: Transport) {}

  /** Lists every POS transaction. */
  listTransactions(opts?: RequestOpts): Promise<PosTransaction[]> {
    return this.t.get<PosTransaction[]>("/v1/offline/pos/transactions", opts);
  }

  /** Captures a card-present transaction on a device. */
  capture(input: PosCaptureInput, opts?: RequestOpts): Promise<PosTransaction> {
    required("deviceId", input.deviceId);
    requiredValue("amountMinor", input.amountMinor);
    return this.t.post<PosTransaction>("/v1/offline/pos/transactions", input, opts);
  }

  /** Lists every registered POS device. */
  listDevices(opts?: RequestOpts): Promise<PosDevice[]> {
    return this.t.get<PosDevice[]>("/v1/offline/pos/devices", opts);
  }

  /** Registers a POS terminal. */
  registerDevice(input: RegisterDeviceInput, opts?: RequestOpts): Promise<PosDevice> {
    required("label", input.label);
    required("serialNo", input.serialNo);
    return this.t.post<PosDevice>("/v1/offline/pos/devices", input, opts);
  }
}
