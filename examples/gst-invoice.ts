/**
 * Create a GST invoice (with the CGST/SGST/IGST breakup computed) and generate
 * its e-invoice IRN.
 *
 *   QEETPAY_API_KEY=qp_test_... npx tsx examples/gst-invoice.ts
 */
import { QeetPay } from "@qeet-pay/node";

const client = new QeetPay({ apiKey: process.env.QEETPAY_API_KEY! });

async function main() {
  const invoice = await client.gst.invoices.create({
    supplierGstin: "29ABCDE1234F1Z5",
    buyerGstin: "27PQRSX6789L1Z2",
    placeOfSupply: "27",
    currency: "INR",
    lines: [{ description: "Annual subscription", hsnSac: "998314", quantity: 1, unitPriceMinor: 1200000, gstRate: 18 }],
  });
  console.log("invoice:", invoice.invoiceNumber, "total:", invoice.totalMinor, "gst:", invoice.totalGstMinor);

  const irn = await client.gst.einvoice.generate(invoice.id);
  console.log("IRN:", irn.irn, "status:", irn.irnStatus);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
