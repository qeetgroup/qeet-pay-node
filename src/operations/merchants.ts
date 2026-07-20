import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** A newly onboarded merchant. `apiKey` is the raw secret — shown only here, never retrievable again. */
export interface OnboardedMerchant {
  id: string;
  slug: string;
  name: string;
  apiKey: string;
}

/** The resolved identity of the current request (merchant + Qeet ID JWT claims). */
export interface Identity {
  merchantId: string | null;
  subject: string | null;
  roles: string[];
  authenticated: boolean;
}

/** The body of `merchants.create`. Both fields are required. */
export interface CreateMerchantInput {
  slug: string;
  name: string;
}

/** Merchant onboarding and request-identity introspection. */
export class MerchantsService {
  constructor(private readonly t: Transport) {}

  /** Onboards a merchant, minting its API key + chart of accounts (HTTP 201). */
  create(input: CreateMerchantInput, opts?: RequestOpts): Promise<OnboardedMerchant> {
    required("slug", input.slug);
    required("name", input.name);
    return this.t.post<OnboardedMerchant>("/v1/merchants", input, opts);
  }

  /** Resolves the current request's identity — the merchant plus any Qeet ID JWT claims. */
  me(opts?: RequestOpts): Promise<Identity> {
    return this.t.get<Identity>("/v1/me", opts);
  }
}
