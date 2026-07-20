/**
 * Register a WhatsApp template and dispatch a rendered message.
 *
 *   QEETPAY_API_KEY=qp_test_... npx tsx examples/whatsapp.ts
 */
import { QeetPay } from "@qeet-pay/node";

const client = new QeetPay({ apiKey: process.env.QEETPAY_API_KEY! });

async function main() {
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
  });
  console.log("dispatched:", dispatch.id, dispatch.status);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
