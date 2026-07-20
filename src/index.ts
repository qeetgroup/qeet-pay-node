/**
 * The official server-side Node.js/TypeScript SDK for Qeet Pay — India-first
 * payments, billing, GST invoicing, payouts, lending, and financial
 * infrastructure. One client, typed methods across every domain: payments &
 * payment-links, payouts & bulk batches, subscription billing, mandates,
 * dunning, GST invoicing / e-invoicing / returns / ITC / TDS, the double-entry
 * ledger, settlements & reconciliation, revenue recognition, lending / BNPL /
 * cards / insurance / escrow, virtual accounts, cross-border, marketplace
 * splits, WhatsApp-native messaging, ESG, analytics, KYB, and webhooks — with
 * idempotency-aware mutations, automatic retries, and outbound-webhook
 * signature verification built in, on zero third-party runtime dependencies.
 *
 * Authenticate with a secret API key (`qp_live_…` / `qp_test_…`); never embed it
 * in browser/client-side code. Money is always integer minor units (paise for
 * INR) — a field named like `amountMinor` holds paise.
 *
 *   import { QeetPay } from "@qeet-pay/node";
 *
 *   const client = new QeetPay({ apiKey: process.env.QEETPAY_API_KEY! });
 *   const payment = await client.payments.create({ amountMinor: 149900, currency: "INR", method: "UPI" });
 *   await client.payments.capture(payment.id);
 *
 * Every resource sits directly on the client as a property — one property access
 * away: `client.payments`, `client.payouts`, `client.gst.invoices`.
 */
export { QeetPay } from "./client/index.js";
export type { QeetPayConfig, RequestOpts, IdempotentOpts } from "./client/index.js";

export { SDK_VERSION as VERSION } from "./version.js";

export { ApiError, NetworkError, ValidationError, AuthError } from "./errors/index.js";

export type { Logger, MinorUnits, CreatedResource } from "./types/index.js";

export { verifyWebhookSignature, constructEvent, WEBHOOK_SIGNATURE_HEADER, WEBHOOK_EVENT_HEADER } from "./utils/webhook.js";
export type { WebhookEvent } from "./utils/webhook.js";

export * from "./payments/index.js";
export * from "./payouts/index.js";
export * from "./billing/index.js";
export * from "./gst/index.js";
export * from "./tax/index.js";
export * from "./ledger/index.js";
export * from "./credit/index.js";
export * from "./commerce/index.js";
export * from "./operations/index.js";
export * from "./kyc/index.js";
export * from "./aml/index.js";
export * from "./fraud/index.js";
export * from "./ai/index.js";
export * from "./agentic/index.js";
export * from "./copilot/index.js";
export * from "./treasury/index.js";
export * from "./payroll/index.js";
export * from "./offline/index.js";
export * from "./ondc/index.js";
export * from "./accounting/index.js";
