import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";

/** A generated Bharat QR code. All money fields are integer minor units. */
export interface BharatQr {
  id: string;
  amountMinor: number | null;
  /** True for a dynamic (amount-bearing) QR, false for a static one. */
  dynamic: boolean;
  currency: string | null;
  merchantName: string | null;
  reference: string | null;
  /** The EMVCo QR payload to render. */
  payload: string;
  createdAt: string;
}

/** The body of `offline.bharatQr.generate`. All fields optional — omit `amountMinor` for a static QR. */
export interface GenerateBharatQrInput {
  amountMinor?: number;
  currency?: string;
  merchantName?: string;
  reference?: string;
}

/** Bharat QR — generate static or dynamic interoperable QR codes. */
export class BharatQrService {
  constructor(private readonly t: Transport) {}

  /** Lists every generated Bharat QR. */
  list(opts?: RequestOpts): Promise<BharatQr[]> {
    return this.t.get<BharatQr[]>("/v1/offline/bharat-qr", opts);
  }

  /** Generates a Bharat QR (dynamic when `amountMinor` is set, static otherwise). */
  generate(input: GenerateBharatQrInput = {}, opts?: RequestOpts): Promise<BharatQr> {
    return this.t.post<BharatQr>("/v1/offline/bharat-qr", input, opts);
  }
}
