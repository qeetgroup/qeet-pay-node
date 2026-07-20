import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required, requiredValue } from "@/utils/validation.js";

/** A UPI Lite on-device wallet for low-value offline spends. All money fields are integer minor units. */
export interface UpiLiteWallet {
  id: string;
  customerRef: string;
  balanceMinor: number;
  currency: string;
  status: string;
  createdAt: string;
  closedAt: string | null;
}

/** A UPI Lite wallet movement (top-up or spend). */
export interface WalletTransaction {
  id: string;
  walletId: string;
  type: string;
  amountMinor: number;
  currency: string;
  ledgerEntryId: string | null;
  createdAt: string;
}

/** A wallet with its transaction history. */
export interface WalletWithTransactions {
  wallet: UpiLiteWallet;
  txns: WalletTransaction[];
}

/** The body of `offline.upiLite.create`. `customerRef` is required. */
export interface CreateWalletInput {
  customerRef: string;
  currency?: string;
}

/** UPI Lite — provision on-device wallets and record top-ups and offline spends. */
export class UpiLiteService {
  constructor(private readonly t: Transport) {}

  /** Lists every UPI Lite wallet. */
  list(opts?: RequestOpts): Promise<UpiLiteWallet[]> {
    return this.t.get<UpiLiteWallet[]>("/v1/offline/upi-lite/wallets", opts);
  }

  /** Provisions a wallet for a customer. */
  create(input: CreateWalletInput, opts?: RequestOpts): Promise<UpiLiteWallet> {
    required("customerRef", input.customerRef);
    return this.t.post<UpiLiteWallet>("/v1/offline/upi-lite/wallets", input, opts);
  }

  /** Fetches a wallet with its transaction history. */
  get(walletId: string, opts?: RequestOpts): Promise<WalletWithTransactions> {
    required("walletId", walletId);
    return this.t.get<WalletWithTransactions>(`/v1/offline/upi-lite/wallets/${encodeURIComponent(walletId)}`, opts);
  }

  /** Tops a wallet up, posting to the ledger. */
  topUp(walletId: string, amountMinor: number, opts?: RequestOpts): Promise<WalletTransaction> {
    required("walletId", walletId);
    requiredValue("amountMinor", amountMinor);
    return this.t.post<WalletTransaction>(`/v1/offline/upi-lite/wallets/${encodeURIComponent(walletId)}/topup`, { amountMinor }, opts);
  }

  /** Records an offline spend against a wallet. */
  spend(walletId: string, amountMinor: number, opts?: RequestOpts): Promise<WalletTransaction> {
    required("walletId", walletId);
    requiredValue("amountMinor", amountMinor);
    return this.t.post<WalletTransaction>(`/v1/offline/upi-lite/wallets/${encodeURIComponent(walletId)}/spend`, { amountMinor }, opts);
  }
}
