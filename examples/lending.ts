/**
 * Request a working-capital offer and accept it to disburse a loan.
 *
 *   QEETPAY_API_KEY=qp_test_... npx tsx examples/lending.ts
 */
import { QeetPay } from "@qeet-pay/node";

const client = new QeetPay({ apiKey: process.env.QEETPAY_API_KEY! });

async function main() {
  const offer = await client.lending.createOffer({ currency: "INR", avgMonthlyVolumeMinor: 250000000 });
  console.log("offer:", offer.id, "principal:", offer.principalMinor, "repayable:", offer.totalRepayableMinor);

  const { loan } = await client.lending.acceptOffer(offer.id);
  console.log("loan:", loan.id, loan.status, "outstanding:", loan.outstandingMinor);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
