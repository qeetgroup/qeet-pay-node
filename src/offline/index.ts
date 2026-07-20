import type { Transport } from "@/transport/index.js";
import { UpiLiteService } from "./upi-lite.js";
import { PosService } from "./pos.js";
import { BharatQrService } from "./bharat-qr.js";
import { Pay123Service } from "./pay123.js";

export { UpiLiteService } from "./upi-lite.js";
export type {
  UpiLiteWallet,
  WalletTransaction,
  WalletWithTransactions,
  CreateWalletInput,
} from "./upi-lite.js";

export { PosService } from "./pos.js";
export type { PosDevice, PosTransaction, RegisterDeviceInput, PosCaptureInput } from "./pos.js";

export { BharatQrService } from "./bharat-qr.js";
export type { BharatQr, GenerateBharatQrInput } from "./bharat-qr.js";

export { Pay123Service } from "./pay123.js";
export type { Pay123Intent, CreatePay123IntentInput } from "./pay123.js";

/**
 * The offline / assisted-payments namespace under `client.offline`:
 * `client.offline.upiLite` (on-device wallets), `client.offline.pos`
 * (card-present terminals), `client.offline.bharatQr` (interoperable QR), and
 * `client.offline.pay123` (UPI 123PAY feature-phone intents).
 */
export class OfflineResource {
  readonly upiLite: UpiLiteService;
  readonly pos: PosService;
  readonly bharatQr: BharatQrService;
  readonly pay123: Pay123Service;

  constructor(t: Transport) {
    this.upiLite = new UpiLiteService(t);
    this.pos = new PosService(t);
    this.bharatQr = new BharatQrService(t);
    this.pay123 = new Pay123Service(t);
  }
}
