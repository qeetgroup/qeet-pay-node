import { createHmac } from "node:crypto";
import { describe, it, expect } from "vitest";
import { constructEvent, verifyWebhookSignature, AuthError } from "@/index.js";

const SECRET = "whsec_test";

function sign(payload: string, secret = SECRET): string {
  return "sha256=" + createHmac("sha256", secret).update(payload).digest("hex");
}

describe("webhook signature verification", () => {
  it("accepts a valid signature", () => {
    const payload = `{"type":"payment.captured","id":"pay_1"}`;
    expect(() => verifyWebhookSignature(payload, sign(payload), SECRET)).not.toThrow();
  });

  it("rejects a tampered body", () => {
    const payload = `{"type":"payment.captured","id":"pay_1"}`;
    const sig = sign(payload);
    expect(() => verifyWebhookSignature(`{"type":"payment.captured","id":"pay_2"}`, sig, SECRET)).toThrow(AuthError);
  });

  it("rejects a missing sha256= prefix", () => {
    expect(() => verifyWebhookSignature("{}", "deadbeef", SECRET)).toThrow(AuthError);
  });

  it("constructEvent verifies and parses the payload", () => {
    const payload = `{"type":"payout.paid","id":"po_1"}`;
    const event = constructEvent<{ type: string; id: string }>(payload, sign(payload), "payout.paid", SECRET);
    expect(event.payload.id).toBe("po_1");
    expect(event.eventType).toBe("payout.paid");
    expect(event.rawPayload.toString("utf-8")).toBe(payload);
  });
});
