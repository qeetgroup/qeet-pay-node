import { describe, it, expect } from "vitest";
import { recordingClient } from "../helpers/mock-transport.js";
import { ValidationError } from "@/index.js";

const PAYMENT = `{"id":"pay_1","amountMinor":149900,"currency":"INR","method":"UPI","status":"AUTHORIZED","providerPaymentId":"rz_1","ledgerEntryId":null}`;

describe("payments", () => {
  it("creates a payment with a JSON body", async () => {
    const { client, rec } = recordingClient(PAYMENT, { status: 201 });
    const payment = await client.payments.create({ amountMinor: 149900, currency: "INR", method: "UPI", description: "Order #9001" });
    expect(rec.method).toBe("POST");
    expect(rec.path).toBe("/v1/payments");
    expect(JSON.parse(rec.body)).toMatchObject({ amountMinor: 149900, currency: "INR", method: "UPI", description: "Order #9001" });
    expect(payment.id).toBe("pay_1");
    expect(payment.amountMinor).toBe(149900);
  });

  it("captures with an auto-generated Idempotency-Key", async () => {
    const { client, rec } = recordingClient(PAYMENT.replace("AUTHORIZED", "CAPTURED"));
    const payment = await client.payments.capture("pay_1");
    expect(rec.method).toBe("POST");
    expect(rec.path).toBe("/v1/payments/pay_1/capture");
    expect(rec.headers.get("idempotency-key")).toMatch(/^idem_/);
    expect(payment.status).toBe("CAPTURED");
  });

  it("pins a caller-supplied Idempotency-Key on refund", async () => {
    const { client, rec } = recordingClient(`{"id":"ref_1","paymentId":"pay_1","amountMinor":5000,"status":"PROCESSED","ledgerEntryId":"le_9"}`, { status: 201 });
    const refund = await client.payments.refund("pay_1", { amountMinor: 5000, reason: "customer request" }, { idempotencyKey: "refund-9001" });
    expect(rec.path).toBe("/v1/payments/pay_1/refund");
    expect(rec.headers.get("idempotency-key")).toBe("refund-9001");
    expect(refund.status).toBe("PROCESSED");
  });

  it("lists refunds as a bare array", async () => {
    const { client, rec } = recordingClient(`[{"id":"ref_1","paymentId":"pay_1","amountMinor":5000,"status":"PROCESSED","ledgerEntryId":"le_9"}]`);
    const refunds = await client.payments.listRefunds("pay_1");
    expect(rec.method).toBe("GET");
    expect(rec.path).toBe("/v1/payments/pay_1/refunds");
    expect(refunds).toHaveLength(1);
    expect(refunds[0]!.amountMinor).toBe(5000);
  });

  it("throws ValidationError synchronously on a missing id", () => {
    const { client } = recordingClient(PAYMENT);
    expect(() => client.payments.get("")).toThrow(ValidationError);
  });
});
