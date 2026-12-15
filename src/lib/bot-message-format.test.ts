import { describe, expect, it } from "vitest";
import {
  normalizeMessengerMarkup,
  parseMessengerBold,
} from "./bot-message-format";

describe("normalizeMessengerMarkup", () => {
  it("converts Markdown double-asterisk bold to Messenger single-asterisk", () => {
    expect(normalizeMessengerMarkup("Total **₱9,000** due")).toBe(
      "Total *₱9,000* due",
    );
    expect(normalizeMessengerMarkup("**Hold created.** Deposit next.")).toBe(
      "*Hold created.* Deposit next.",
    );
  });

  it("leaves Messenger *bold* unchanged", () => {
    expect(normalizeMessengerMarkup("Reply *YES* to confirm.")).toBe(
      "Reply *YES* to confirm.",
    );
  });
});

describe("parseMessengerBold", () => {
  it("splits *bold* spans", () => {
    expect(parseMessengerBold("Pay *₱4,500* now")).toEqual([
      { type: "text", value: "Pay " },
      { type: "bold", value: "₱4,500" },
      { type: "text", value: " now" },
    ]);
  });

  it("keeps plain text as one part", () => {
    expect(parseMessengerBold("Hello guest")).toEqual([
      { type: "text", value: "Hello guest" },
    ]);
  });
});
