import { describe, it, expect } from "vitest";
import { recordingClient } from "../helpers/mock-transport.js";
import { ApiError, QeetPay } from "@/index.js";

describe("client", () => {
  it("injects the X-Api-Key and prepends the User-Agent", async () => {
    const { client, rec } = recordingClient(`{"mrrMinor":0,"arrMinor":0}`, {
      configOverrides: { userAgent: "myapp/1.0" },
    });
    await client.analytics.arr();
    expect(rec.headers.get("x-api-key")).toBe("qp_test_key");
    expect(rec.headers.get("user-agent")).toMatch(/^myapp\/1\.0 qeet-pay-node\//);
  });

  it("defaults the base URL to localhost:4201 and trims a trailing slash", () => {
    const def = new QeetPay({ apiKey: "qp_test_key" });
    expect(def.getBaseUrl()).toBe("http://localhost:4201");
    const custom = new QeetPay({ apiKey: "qp_test_key", baseUrl: "https://pay.api.qeet.in/" });
    expect(custom.getBaseUrl()).toBe("https://pay.api.qeet.in");
  });

  it("rejects with an ApiError parsed from a problem document", async () => {
    const { client } = recordingClient(`{"title":"Not Found","status":404,"detail":"payment not found"}`, { status: 404 });
    await expect(client.payments.get("missing")).rejects.toBeInstanceOf(ApiError);
    try {
      await client.payments.get("missing");
    } catch (e) {
      const err = e as ApiError;
      expect(err.status).toBe(404);
      expect(err.message).toBe("payment not found");
      expect(err.isNotFound()).toBe(true);
    }
  });
});
