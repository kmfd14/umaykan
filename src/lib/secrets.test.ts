import { describe, expect, it } from "vitest";
import { generateToken, hashToken, verifyToken } from "./secrets";

describe("secrets", () => {
  it("verifies hashed tokens", () => {
    const token = generateToken();
    const hash = hashToken(token);
    expect(verifyToken(token, hash)).toBe(true);
    expect(verifyToken("nope", hash)).toBe(false);
  });
});
