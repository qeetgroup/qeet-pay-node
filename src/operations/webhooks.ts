import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required } from "../utils/validation.js";

/** A registered outbound-webhook endpoint. */
export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string | null;
  status: string;
}

/** One delivery attempt to a webhook endpoint. */
export interface WebhookDelivery {
  id: string;
  eventType: string;
  status: string;
  attemptCount: number;
  lastResponseCode: number | null;
  lastError: string | null;
  deliveredAt: string | null;
}

/** The body of `webhooks.register`. `url` and `signingSecret` are required. */
export interface RegisterWebhookInput {
  url: string;
  /** Comma-separated event filter (all events if omitted). */
  events?: string;
  /** The HMAC signing secret used to sign deliveries (verify with `constructEvent`). */
  signingSecret: string;
}

/** Manages outbound-webhook endpoints and inspects their delivery history. */
export class WebhooksService {
  constructor(private readonly t: Transport) {}

  /** Registers an outbound-webhook endpoint (HTTP 201). */
  register(input: RegisterWebhookInput, opts?: RequestOpts): Promise<WebhookEndpoint> {
    required("url", input.url);
    required("signingSecret", input.signingSecret);
    return this.t.post<WebhookEndpoint>("/v1/webhooks/endpoints", input, opts);
  }

  /** Lists every registered endpoint. */
  list(opts?: RequestOpts): Promise<WebhookEndpoint[]> {
    return this.t.get<WebhookEndpoint[]>("/v1/webhooks/endpoints", opts);
  }

  /** Deletes an endpoint. */
  delete(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.delete(`/v1/webhooks/endpoints/${encodeURIComponent(id)}`, opts);
  }

  /** Lists the delivery attempts for an endpoint. */
  deliveries(id: string, opts?: RequestOpts): Promise<WebhookDelivery[]> {
    required("id", id);
    return this.t.get<WebhookDelivery[]>(`/v1/webhooks/endpoints/${encodeURIComponent(id)}/deliveries`, opts);
  }
}
