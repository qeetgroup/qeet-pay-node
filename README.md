# @qeet-pay/node

[![npm](https://img.shields.io/badge/npm-%40qeet--pay%2Fnode-CB3837?logo=npm)](https://www.npmjs.com/package/@qeet-pay/node)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

The official server-side Node.js/TypeScript SDK for **Qeet Pay** — the India-first payments, billing, and financial-infrastructure platform. One client, typed methods across payments & payment-links, payouts & bulk batches, subscription billing, mandates, dunning, GST invoicing / e-invoicing / returns / ITC / TDS, the double-entry ledger, settlements & reconciliation, revenue recognition, lending / BNPL / cards / insurance / escrow, virtual accounts, cross-border, marketplace splits, WhatsApp-native messaging, ESG, analytics, KYB, and webhooks — with idempotency-aware mutations, automatic retries, and outbound-webhook signature verification built in, on zero third-party runtime dependencies.

```ts
import { QeetPay } from "@qeet-pay/node";

const client = new QeetPay({ apiKey: process.env.QEETPAY_API_KEY! });

// Money is always integer minor units (paise) — ₹1,499.00 is 149900.
const payment = await client.payments.create({ amountMinor: 149900, currency: "INR", method: "UPI" });
await client.payments.capture(payment.id);
```

New to Qeet Pay? Read [Concepts](#concepts) first.

---

## Table of contents

- [Concepts](#concepts)
- [Requirements](#requirements)
- [Installation](#installation)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Resource reference](#resource-reference)
- [Core flows, in code](#core-flows-in-code)
  - [Accept and capture a payment](#accept-and-capture-a-payment)
  - [Create a GST invoice](#create-a-gst-invoice)
  - [Request and accept a lending offer](#request-and-accept-a-lending-offer)
  - [Dispatch a WhatsApp message](#dispatch-a-whatsapp-message)
  - [Idempotency](#idempotency)
  - [Money and minor units](#money-and-minor-units)
  - [Webhooks](#webhooks)
  - [Error handling](#error-handling)
  - [Observability](#observability)
- [Architecture](#architecture)
- [Testing your integration](#testing-your-integration)
- [Examples](#examples)
- [Versioning and compatibility](#versioning-and-compatibility)
- [Documentation and support](#documentation-and-support)
- [License](#license)

## Concepts

| Term                          | What it means here                                                                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **API key** (`qp_live_…`)     | A long-lived secret your _backend_ uses to call the API. Sent in the `X-Api-Key` header. Never ships to a browser. Test keys are `qp_test_…`.                            |
| **Merchant**                  | The tenant. Every call is scoped to the merchant behind the API key; cross-tenant access is impossible (Postgres RLS).                                                   |
| **Minor units**               | Money is always an integer count of the currency's minor unit — **paise** for INR. A field named `amountMinor` holds paise: ₹1,499.00 is `149900`. Never floats.        |
| **Idempotency key**           | A per-request token that lets the backend de-duplicate a retried mutation (capture / approve / pay). The SDK sets one for you on those calls; pin your own to be safe.   |
| **Ledger**                    | An append-only double-entry ledger underlies every money movement. Most mutations resolve with the `ledgerEntryId` they posted.                                         |
| **Maker-checker**             | Payouts are staged `PENDING_APPROVAL` on `create`, then disbursed on `approve` — a two-step control.                                                                    |
| **Webhook**                   | Qeet Pay calling _your_ server when something happens. Verify the `X-QeetPay-Signature` before trusting it — see [Webhooks](#webhooks).                                  |

## Requirements

- **Node.js ≥ 18.17** (uses the global `fetch` and `node:crypto`).
- A Qeet Pay account and a server-side API key (`qp_live_…` / `qp_test_…`).

## Installation

```bash
npm install @qeet-pay/node
# or: bun add @qeet-pay/node — or: pnpm add @qeet-pay/node — or: yarn add @qeet-pay/node
```

The package ships ESM and CommonJS builds with full TypeScript types.

## Quick start

```ts
import { QeetPay } from "@qeet-pay/node";

// One client, backed by your secret API key. Reuse it for the lifetime of your
// process — it's safe for concurrent use.
const client = new QeetPay({ apiKey: process.env.QEETPAY_API_KEY! });

const payment = await client.payments.create({
  amountMinor: 149900, // ₹1,499.00 in paise
  currency: "INR",
  method: "UPI",
  description: "Order #9001",
});

const captured = await client.payments.capture(payment.id);
console.log(captured.status, captured.ledgerEntryId);
```

> [!WARNING]
> **Never** embed an API key in client-side code (browser, mobile). This SDK is for servers only — it authenticates with a secret key that must never leave your backend.

## Configuration

```ts
const client = new QeetPay({
  apiKey: process.env.QEETPAY_API_KEY!, // required
  baseUrl: "http://localhost:4201", // default; point at your deployment/staging
  timeoutMs: 10_000, // default; per-request timeout
  maxRetries: 2, // default; 429 + 5xx on idempotent calls
  headers: { "x-trace-id": traceId }, // sent on every request
  userAgent: "myapp/1.2.0", // prepended to the SDK's own User-Agent
  logger: { logRequest: (info) => console.log(info) },
  // fetch: customFetch,                    // override the fetch implementation
});
```

| Field        | Default                  | Notes                                                              |
| ------------ | ------------------------ | ------------------------------------------------------------------ |
| `apiKey`     | — (required)             | Server-side secret key (`qp_live_…`), sent as `X-Api-Key`          |
| `baseUrl`    | `http://localhost:4201`  | Point at your Qeet Pay deployment (e.g. `https://pay.api.qeet.in`) |
| `timeoutMs`  | `10000`                  | Per-request timeout                                                |
| `maxRetries` | `2`                      | Retry budget for `429`/`5xx` on idempotent requests               |
| `headers`    | none                     | Sent on every request; cannot override reserved headers            |
| `userAgent`  | none                     | Prepended to (not replacing) the SDK's own UA string               |
| `logger`     | none (no-op)             | Per-request observability hook                                     |
| `fetch`      | global `fetch`           | Override the fetch implementation (proxying, mocking, undici)      |

## Resource reference

Every resource is a property directly on the client — one access away, no nesting (the GST suite groups under `client.gst`).

**Payments** — `payments`, `paymentLinks`, `orchestration` (provider scorecards).
**Payouts** — `payouts`, `payoutBatches` (JSON or CSV).
**Billing** — `plans`, `subscriptions`, `invoices`, `billing` (usage), `mandates`, `dunning`.
**GST & tax** — `gst.invoices`, `gst.notes`, `gst.einvoice` (IRN), `gst.returns` (GSTR filing), `itc`, `tds`.
**Ledger & treasury** — `ledger`, `settlements`, `revrec`.
**Credit** — `lending`, `bnpl`, `cards`, `insurance`, `escrow`.
**Commerce** — `virtualAccounts`, `crossborder`, `marketplace`, `messaging`, `esg`.
**Operations** — `analytics`, `kyb`, `webhooks`, `merchants` (+ `merchants.me()`).

Plus `verifyWebhookSignature` / `constructEvent` for [inbound webhooks](#webhooks).

## Core flows, in code

### Accept and capture a payment

`create` authorizes immediately; `capture` (idempotent) settles it and posts the ledger entry. Refund in full or in part.

```ts
const payment = await client.payments.create({ amountMinor: 149900, currency: "INR", method: "UPI" });
const captured = await client.payments.capture(payment.id);

// Later — a partial refund of ₹500.00.
const refund = await client.payments.refund(payment.id, { amountMinor: 50000, reason: "partial return" });
```

### Create a GST invoice

`gst.invoices.create` computes the CGST/SGST/IGST breakup and assigns a number; then generate the e-invoice IRN.

```ts
const invoice = await client.gst.invoices.create({
  supplierGstin: "29ABCDE1234F1Z5",
  buyerGstin: "27PQRSX6789L1Z2",
  placeOfSupply: "27",
  currency: "INR",
  lines: [{ description: "Annual subscription", hsnSac: "998314", quantity: 1, unitPriceMinor: 1200000, gstRate: 18 }],
});
console.log(invoice.totalMinor, invoice.totalGstMinor); // 1416000 216000

// e-invoicing: generate the IRN + signed QR.
const irn = await client.gst.einvoice.generate(invoice.id);
console.log(irn.irn, irn.signedQrCode);
```

### Request and accept a lending offer

Underwrite a working-capital advance from settlement volume, then accept it to disburse the loan.

```ts
const offer = await client.lending.createOffer({ currency: "INR", avgMonthlyVolumeMinor: 250000000 });
console.log(offer.principalMinor, offer.totalRepayableMinor);

const { loan } = await client.lending.acceptOffer(offer.id);
console.log(loan.status, loan.outstandingMinor); // "ACTIVE" ...
```

### Dispatch a WhatsApp message

Register a template once, then dispatch it (rendered with variables) over WhatsApp — emitted to the outbox for Qeet Notify.

```ts
await client.messaging.upsertTemplate({
  templateKey: "payment_received",
  channel: "WHATSAPP",
  body: "Hi {{name}}, we received your payment of {{amount}}. Thank you!",
});

const dispatch = await client.messaging.dispatch({
  templateKey: "payment_received",
  channel: "WHATSAPP",
  recipient: "+919812345678",
  variables: { name: "Ada", amount: "₹1,499.00" },
  relatedRef: payment.id,
});
console.log(dispatch.status); // "QUEUED"
```

### Idempotency

Capture, approve, pay, mandate-debit, ledger-post, and settlement-ingest are idempotent. The SDK generates and reuses an `Idempotency-Key` across its own automatic retries; pin your own to make an outer, cross-process retry safe too.

```ts
await client.payouts.approve(payoutId, { idempotencyKey: `approve-${payoutId}` });
```

### Money and minor units

Every amount is an integer count of the currency's minor unit — **paise** for INR. Convert only at the display edge.

```ts
const rupees = 1499.0;
const amountMinor = Math.round(rupees * 100); // 149900
const back = (amountMinor / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" }); // "₹1,499.00"
```

### Webhooks

Qeet Pay signs each delivery with `X-QeetPay-Signature: sha256=<hmac>` and carries the event type in `X-QeetPay-Event`. Always verify against the **raw** request body — never a re-serialized one.

```ts
import express from "express";
import { constructEvent, WEBHOOK_SIGNATURE_HEADER, WEBHOOK_EVENT_HEADER } from "@qeet-pay/node";

app.post("/webhooks/qeetpay", express.raw({ type: "application/json" }), (req, res) => {
  try {
    const event = constructEvent(
      req.body, // a Buffer, thanks to express.raw()
      req.header(WEBHOOK_SIGNATURE_HEADER),
      req.header(WEBHOOK_EVENT_HEADER),
      process.env.QEETPAY_WEBHOOK_SECRET!, // the signingSecret you registered
    );
    console.log(event.eventType, event.payload);
    res.sendStatus(200);
  } catch {
    res.status(400).send("bad signature");
  }
});
```

Register endpoints with `client.webhooks.register({ url, signingSecret, events })`.

### Error handling

Every failed API call rejects with an `ApiError` carrying the parsed RFC-7807 problem document. Inspect `status`/`code`, or use the `is*` predicates:

```ts
import { ApiError } from "@qeet-pay/node";

try {
  await client.payments.get("missing");
} catch (err) {
  if (err instanceof ApiError) {
    if (err.isNotFound()) {
      /* 404 */
    }
    if (err.isBadRequest()) console.log(err.errors); // { amountMinor: "must be greater than 0" }
    if (err.isRateLimited()) await sleep((err.retryAfterSeconds ?? 1) * 1000);
    console.log(err.status, err.code, err.detail, err.requestId);
  }
}
```

`ValidationError` is thrown _synchronously_ before any request when a required argument is missing; `NetworkError` (a subclass of `ApiError`) covers DNS/TCP/TLS failures; `AuthError` covers a failed local webhook-signature check.

### Observability

`logger` is an optional hook invoked once per request, after retries settle, with method/path/status/duration/request-ID. The SDK core has zero logging dependencies.

```ts
const client = new QeetPay({
  apiKey: process.env.QEETPAY_API_KEY!,
  logger: {
    logRequest: ({ method, path, status, durationMs, requestId }) => console.log(`${method} ${path} → ${status} (${durationMs}ms) ${requestId ?? ""}`),
  },
});
```

## Architecture

The public API is one client whose resources are organized (for source hygiene) into `payments` / `payouts` / `billing` / `gst` / `tax` / `ledger` / `credit` / `commerce` / `operations` folders — but they're all flat properties on the client, one access away. A single shared `Transport` owns `X-Api-Key` injection, retry/backoff, JSON, and typed RFC-7807 errors.

## Testing your integration

The SDK doesn't ship a mock client — pass a `fetch` stub (or point `baseUrl` at a test server):

```ts
const client = new QeetPay({
  apiKey: "qp_test_key",
  fetch: async () => new Response(`{"id":"pay_1","amountMinor":149900,"currency":"INR","method":"UPI","status":"AUTHORIZED","providerPaymentId":null,"ledgerEntryId":null}`, {
    status: 201,
    headers: { "content-type": "application/json" },
  }),
});
```

## Examples

Runnable examples live in [`examples/`](./examples): `payment.ts`, `gst-invoice.ts`, `lending.ts`, `whatsapp.ts`, and `express-webhook.ts`.

## Versioning and compatibility

Follows [Semantic Versioning](https://semver.org/). Currently **pre-1.0** — minor versions may include breaking changes, documented in [CHANGELOG.md](./CHANGELOG.md). Supported Node versions: ≥ 18.17, tested against 18.17 / 20 / 22 / 24.

## Documentation and support

- **Guides & tutorials** — [docs.qeet.in/pay](https://docs.qeet.in/pay)
- **Full REST API reference** — [apis.qeet.in](https://apis.qeet.in)
- **Issues & questions** — [github.com/qeetgroup/qeet-pay-node/issues](https://github.com/qeetgroup/qeet-pay-node/issues)

## License

[MIT](./LICENSE)
