import { describe, it, expect } from "vitest";
import { recordingClient } from "../helpers/mock-transport.js";

describe("gst invoices", () => {
  it("creates a GST invoice under client.gst.invoices", async () => {
    const body = `{"id":"gi_1","invoiceNumber":"INV-1","supplyType":"INTRA_STATE","status":"ISSUED","taxableMinor":100000,"cgstMinor":9000,"sgstMinor":9000,"igstMinor":0,"totalGstMinor":18000,"totalMinor":118000,"ledgerEntryId":null,"lines":[]}`;
    const { client, rec } = recordingClient(body, { status: 201 });
    const inv = await client.gst.invoices.create({
      supplierGstin: "29ABCDE1234F1Z5",
      placeOfSupply: "29",
      currency: "INR",
      lines: [{ description: "Widget", hsnSac: "8471", quantity: 1, unitPriceMinor: 100000, gstRate: 18 }],
    });
    expect(rec.method).toBe("POST");
    expect(rec.path).toBe("/v1/gst/invoices");
    expect(inv.totalMinor).toBe(118000);
    expect(inv.cgstMinor).toBe(9000);
  });

  it("generates an IRN under client.gst.einvoice", async () => {
    const body = `{"invoiceId":"gi_1","invoiceNumber":"INV-1","irnStatus":"GENERATED","irn":"abc123","ackNo":"1","ackDate":"2026-07-16T00:00:00Z","signedQrCode":"qr","generatedAt":"2026-07-16T00:00:00Z","cancelledAt":null,"cancelReason":null}`;
    const { client, rec } = recordingClient(body);
    const irn = await client.gst.einvoice.generate("gi_1");
    expect(rec.path).toBe("/v1/gst/invoices/gi_1/irn");
    expect(irn.irnStatus).toBe("GENERATED");
  });
});

describe("lending", () => {
  it("requests then accepts an offer", async () => {
    const offer = `{"id":"off_1","currency":"INR","principalMinor":50000000,"feeBps":150,"feeMinor":750000,"totalRepayableMinor":50750000,"repaymentPercentBps":1200,"status":"OFFERED","expiresAt":"2026-08-01T00:00:00Z","createdAt":"2026-07-16T00:00:00Z"}`;
    const { client: c1, rec: r1 } = recordingClient(offer);
    const created = await c1.lending.createOffer({ currency: "INR", avgMonthlyVolumeMinor: 250000000 });
    expect(r1.path).toBe("/v1/lending/offers");
    expect(created.principalMinor).toBe(50000000);

    const loan = `{"loan":{"id":"loan_1","offerId":"off_1","currency":"INR","principalMinor":50000000,"feeMinor":750000,"totalRepayableMinor":50750000,"outstandingMinor":50750000,"repaymentPercentBps":1200,"status":"ACTIVE","disbursedEntryId":"le_1","disbursedAt":"2026-07-16T00:00:00Z","repaidAt":null},"repayments":[]}`;
    const { client: c2, rec: r2 } = recordingClient(loan);
    const accepted = await c2.lending.acceptOffer("off_1");
    expect(r2.method).toBe("POST");
    expect(r2.path).toBe("/v1/lending/offers/off_1/accept");
    expect(accepted.loan.status).toBe("ACTIVE");
  });
});

describe("messaging", () => {
  it("dispatches a WhatsApp message with variables", async () => {
    const body = `{"id":"disp_1","templateKey":"payment_received","channel":"WHATSAPP","recipient":"+919812345678","renderedBody":"Received ₹1499","status":"QUEUED","providerRef":null,"relatedRef":"pay_1","failureReason":null,"createdAt":"2026-07-16T00:00:00Z","sentAt":null}`;
    const { client, rec } = recordingClient(body, { status: 201 });
    const dispatch = await client.messaging.dispatch({
      templateKey: "payment_received",
      channel: "WHATSAPP",
      recipient: "+919812345678",
      variables: { amount: "₹1,499.00" },
      relatedRef: "pay_1",
    });
    expect(rec.method).toBe("POST");
    expect(rec.path).toBe("/v1/messaging/dispatch");
    expect(JSON.parse(rec.body)).toMatchObject({ channel: "WHATSAPP", recipient: "+919812345678", variables: { amount: "₹1,499.00" } });
    expect(dispatch.channel).toBe("WHATSAPP");
  });
});

describe("query params", () => {
  it("passes a TDS summary quarter as a query param", async () => {
    const { client, rec } = recordingClient(`{"quarter":"2026-Q1","count":3,"totalGrossMinor":900000,"totalTaxMinor":9000,"taxBySection":{"194C":9000}}`);
    await client.tds.summary("2026-Q1");
    expect(rec.path).toBe("/v1/tds/summary");
    expect(rec.query).toBe("?quarter=2026-Q1");
  });

  it("sends analytics granularity + window as query params", async () => {
    const { client, rec } = recordingClient(`[]`);
    await client.analytics.tpv({ from: "2026-06-01T00:00:00Z", to: "2026-07-01T00:00:00Z" }, "WEEK");
    expect(rec.path).toBe("/v1/analytics/tpv");
    const q = new URLSearchParams(rec.query);
    expect(q.get("granularity")).toBe("WEEK");
    expect(q.get("from")).toBe("2026-06-01T00:00:00Z");
  });
});
