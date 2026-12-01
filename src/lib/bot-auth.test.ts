import { describe, expect, it } from "vitest";
import { hashToken } from "./secrets";
import { assertResortWebhookAuth } from "./bot-auth";

describe("assertResortWebhookAuth", () => {
  it("returns misconfigured when hash empty", () => {
    expect(assertResortWebhookAuth({ webhook_secret_hash: "" }, "x")).toBe(
      "misconfigured",
    );
  });

  it("accepts matching token", () => {
    const token = "secret-token-value";
    expect(
      assertResortWebhookAuth(
        { webhook_secret_hash: hashToken(token) },
        token,
      ),
    ).toBe("ok");
  });

  it("rejects bad token", () => {
    expect(
      assertResortWebhookAuth(
        { webhook_secret_hash: hashToken("a") },
        "b",
      ),
    ).toBe("unauthorized");
  });
});
