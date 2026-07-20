# Changelog

All notable changes to `@qeet-pay/node` are documented here. This project follows
[Semantic Versioning](https://semver.org/). Pre-1.0, minor versions may include breaking changes.

## 0.1.0

Initial release. One typed client (`QeetPay`) covering the full Qeet Pay REST surface:

- **Payments** — acceptance (create/get/capture/refund + list refunds), payment-links, provider orchestration.
- **Payouts** — single payouts and bulk batches (JSON or CSV), maker-checker approval.
- **Billing** — plans, subscriptions (upgrade/downgrade/pause/resume/cancel), invoices, usage metering, mandates, dunning (+ AI classification).
- **GST & tax** — GST invoices, credit/debit notes, e-invoice IRN, GSTR returns filing, ITC reconciliation, TDS/TCS.
- **Ledger & treasury** — the double-entry ledger, settlements + reconciliation, revenue recognition (IndAS 115).
- **Credit & embedded finance** — lending, BNPL, cards, insurance, escrow.
- **Commerce** — virtual accounts, cross-border export invoices, marketplace splits, WhatsApp-native messaging, ESG.
- **Operations** — analytics (TPV/MRR/ARR/success-rate/cash-flow-forecast), KYB, webhooks, merchant onboarding + identity.

Built-in: `X-Api-Key` auth, idempotency-aware mutations, automatic retries with backoff on 429/5xx,
typed RFC-7807 (`problem+json`) errors, and outbound-webhook signature verification. Zero third-party
runtime dependencies.
