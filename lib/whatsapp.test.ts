import { describe, expect, it } from "vitest";
import { whatsappLink } from "./whatsapp";

describe("whatsappLink", () => {
  it("normalises the ways sellers type Algerian numbers", () => {
    for (const typed of ["0555 12 34 56", "+213 555 123 456", "00213555123456", "213555123456"]) {
      expect(whatsappLink(typed)).toBe("https://wa.me/213555123456");
    }
  });

  it("returns null for missing or impossible numbers", () => {
    expect(whatsappLink(null)).toBeNull();
    expect(whatsappLink("")).toBeNull();
    expect(whatsappLink("12345")).toBeNull();
  });
});
