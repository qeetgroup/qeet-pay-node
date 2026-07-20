import { describe, it, expect } from "vitest";
import { scriptedClient } from "../helpers/mock-transport.js";
import { ApiError } from "@/index.js";

describe("transport retry + RFC-7807 errors", () => {
  it("retries on 429 then succeeds", async () => {
    const { client, calls } = scriptedClient([
      { status: 429, body: `{"title":"Too Many Requests","status":429}`, headers: { "retry-after": "0" } },
      { status: 200, body: `{"mrrMinor":500000,"arrMinor":6000000}` },
    ]);
    const arr = await client.analytics.arr();
    expect(calls.length).toBe(2);
    expect(arr.arrMinor).toBe(6000000);
  });

  it("does not retry a non-idempotent 5xx (create payment)", async () => {
    const { client, calls } = scriptedClient([{ status: 502, body: `{"title":"Bad Gateway","status":502}` }]);
    await expect(client.payments.create({ amountMinor: 1000, currency: "INR", method: "UPI" })).rejects.toBeInstanceOf(ApiError);
    expect(calls.length).toBe(1);
  });

  it("retries an idempotent mutation (capture) on 5xx and reuses the idempotency key", async () => {
    const { client, calls } = scriptedClient([
      { status: 503, body: `{"title":"Service Unavailable","status":503}` },
      { status: 200, body: `{"id":"pay_1","amountMinor":1000,"currency":"INR","method":"UPI","status":"CAPTURED","providerPaymentId":"rz_1","ledgerEntryId":"le_1"}` },
    ]);
    const payment = await client.payments.capture("pay_1");
    expect(payment.status).toBe("CAPTURED");
    expect(calls.length).toBe(2);
    const k0 = calls[0]!.headers.get("idempotency-key");
    const k1 = calls[1]!.headers.get("idempotency-key");
    expect(k0).toBeTruthy();
    expect(k1).toBe(k0);
  });

  it("parses an RFC-7807 problem document (detail + validation errors)", async () => {
    const body = JSON.stringify({
      type: "about:blank",
      title: "Validation failed",
      status: 400,
      detail: "amountMinor must be greater than 0",
      errors: { amountMinor: "must be greater than 0" },
    });
    const { client } = scriptedClient([{ status: 400, body, headers: { "content-type": "application/problem+json" } }]);
    await expect(client.payments.create({ amountMinor: 0, currency: "INR", method: "UPI" })).rejects.toMatchObject({
      status: 400,
      message: "amountMinor must be greater than 0",
      title: "Validation failed",
      errors: { amountMinor: "must be greater than 0" },
    });
  });

  it("derives a code from a non-blank problem type URI", async () => {
    const body = JSON.stringify({ type: "https://qeet.in/problems/insufficient-balance", title: "Insufficient balance", status: 409 });
    const { client } = scriptedClient([{ status: 409, body }]);
    try {
      await client.payouts.approve("po_1");
      throw new Error("expected rejection");
    } catch (e) {
      const err = e as ApiError;
      expect(err.status).toBe(409);
      expect(err.code).toBe("insufficient-balance");
      expect(err.isConflict()).toBe(true);
    }
  });

  it("parses a non-JSON error body as the message", async () => {
    const { client } = scriptedClient([{ status: 401, body: "missing X-Api-Key\n" }]);
    await expect(client.analytics.arr()).rejects.toMatchObject({ status: 401, message: "missing X-Api-Key" });
  });
});
