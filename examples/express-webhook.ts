/**
 * Verify inbound Qeet Pay webhooks in an Express handler. Always verify against
 * the RAW request body (express.raw), never a re-serialized one.
 *
 *   npm i express && npx tsx examples/express-webhook.ts
 */
import express from "express";
import { constructEvent, AuthError, WEBHOOK_SIGNATURE_HEADER, WEBHOOK_EVENT_HEADER } from "@qeet-pay/node";

const app = express();

app.post("/webhooks/qeetpay", express.raw({ type: "application/json" }), (req, res) => {
  try {
    const event = constructEvent(
      req.body as Buffer,
      req.header(WEBHOOK_SIGNATURE_HEADER),
      req.header(WEBHOOK_EVENT_HEADER),
      process.env.QEETPAY_WEBHOOK_SECRET!,
    );
    console.log("event:", event.eventType, event.payload);
    res.sendStatus(200);
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(400).send("bad signature");
      return;
    }
    res.status(500).send("handler error");
  }
});

app.listen(3300, () => console.log("listening on :3300"));
