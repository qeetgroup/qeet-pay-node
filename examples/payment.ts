/**
 * Accept, capture, and partially refund a payment.
 *
 *   QEETPAY_API_KEY=qp_test_... npx tsx examples/payment.ts
 */
import { QeetPay } from "@qeet-pay/node";

const client = new QeetPay({ apiKey: process.env.QEETPAY_API_KEY! });

async function main() {
  // amountMinor is paise — ₹1,499.00.
  const payment = await client.payments.create({
    amountMinor: 149900,
    currency: "INR",
    method: "UPI",
    description: "Order #9001",
  });
  console.log("created:", payment.id, payment.status);

  const captured = await client.payments.capture(payment.id);
  console.log("captured:", captured.status, "ledger:", captured.ledgerEntryId);

  const refund = await client.payments.refund(payment.id, { amountMinor: 50000, reason: "partial return" });
  console.log("refunded:", refund.id, refund.amountMinor);

  for (const r of await client.payments.listRefunds(payment.id)) {
    console.log("  refund:", r.id, r.status);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
