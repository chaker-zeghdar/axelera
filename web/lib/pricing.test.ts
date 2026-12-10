import { describe, expect, it } from "vitest";
import {
  formatPriceDa,
  monthlyEquivalent,
  PRO_MONTHLY_DA,
  PRO_YEARLY_DA,
  signupHref,
  yearlySaving,
} from "./pricing";

const digits = (text: string) => text.replace(/\D/g, "");

describe("pricing maths", () => {
  it("yearly saving is 12 × 4,990 − 55,000 = 4,880", () => {
    expect(PRO_MONTHLY_DA * 12).toBe(59_880);
    expect(yearlySaving()).toBe(59_880 - 55_000);
    expect(yearlySaving()).toBe(4880);
  });

  it("monthly equivalent of the yearly price is 4,583", () => {
    expect(monthlyEquivalent()).toBe(4583);
    expect(monthlyEquivalent(PRO_YEARLY_DA)).toBe(Math.floor(55_000 / 12));
  });

  it("formats dinars with fr-DZ grouping and a DA suffix", () => {
    expect(digits(formatPriceDa(4990))).toBe("4990");
    expect(formatPriceDa(4990)).toMatch(/^4\s990 DA$/u);
    expect(formatPriceDa(0)).toBe("0 DA");
  });

  it("builds sign-up links per plan and billing", () => {
    expect(signupHref("free", "yearly")).toBe("/signup?plan=free");
    expect(signupHref("pro", "monthly")).toBe("/signup?plan=pro&billing=monthly");
    expect(signupHref("pro", "yearly")).toBe("/signup?plan=pro&billing=yearly");
  });
});
