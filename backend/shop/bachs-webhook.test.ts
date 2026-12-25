import { createHmac } from "crypto";
import { describe, expect, it } from "vitest";
import { webhooks } from "@bachs/sdk";

function sign(secret: string, timestamp: number, raw: Buffer) {
  return createHmac("sha256", secret).update(`${timestamp}.`).update(raw).digest("hex");
}

describe("bachs webhook signatures", () => {
  it("accepts any matching v1 signature during rotation", () => {
    const secret = "whsec_test_secret";
    const previous = "whsec_previous_secret";
    const raw = Buffer.from(
      '{"id":"evt_1","type":"collection.succeeded","created_at":"2026-12-22T21:00:00.000Z","organization_id":"acct_platform","data":{"checkout_id":"chk_1"}}',
      "utf8",
    );
    const t = Math.floor(Date.now() / 1000);
    const current = sign(secret, t, raw);
    const old = sign(previous, t, raw);
    const headers = new Headers({
      "X-Bachs-Signature-V2": `t=${t},v1=${old},v1=${current}`,
    });
    const event = webhooks.constructEvent(raw, headers, secret) as { id?: string };
    expect(event.id).toBe("evt_1");
  });

  it("rejects a tampered body and an expired timestamp", () => {
    const secret = "whsec_test_secret";
    const raw = Buffer.from(
      '{"id":"evt_1","type":"collection.succeeded","created_at":"2026-12-22T21:00:00.000Z","organization_id":"acct_platform","data":{"checkout_id":"chk_1"}}',
      "utf8",
    );
    const t = Math.floor(Date.now() / 1000);
    const headers = new Headers({
      "X-Bachs-Signature-V2": `t=${t},v1=${sign(secret, t, raw)}`,
    });
    expect(() =>
      webhooks.constructEvent(
        Buffer.from(
          '{"id":"evt_2","type":"collection.succeeded","created_at":"2026-12-22T21:00:00.000Z","organization_id":"acct_platform","data":{"checkout_id":"chk_1"}}',
          "utf8",
        ),
        headers,
        secret,
      ),
    ).toThrow();
    const stale = new Headers({
      "X-Bachs-Signature-V2": `t=${t - 9999},v1=${sign(secret, t - 9999, raw)}`,
    });
    expect(() => webhooks.constructEvent(raw, stale, secret)).toThrow();
  });
});
