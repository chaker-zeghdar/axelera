import { describe, expect, it } from "vitest";
import { parseSignupPlan } from "./signupPlan";

const parse = (query: string) => parseSignupPlan(new URLSearchParams(query));

describe("parseSignupPlan", () => {
  it("reads the free plan", () => {
    expect(parse("plan=free")).toEqual({ plan: "free", billing: null });
    expect(parse("plan=free&billing=yearly")).toEqual({ plan: "free", billing: null });
  });

  it("reads pro with a billing period", () => {
    expect(parse("plan=pro&billing=monthly")).toEqual({ plan: "pro", billing: "monthly" });
    expect(parse("plan=pro&billing=yearly")).toEqual({ plan: "pro", billing: "yearly" });
  });

  it("ignores an unknown billing period", () => {
    expect(parse("plan=pro&billing=weekly")).toEqual({ plan: "pro", billing: null });
    expect(parse("plan=pro")).toEqual({ plan: "pro", billing: null });
  });

  it.each(["", "plan=", "plan=enterprise", "plan=PRO", "plan=beta", "plan=<script>"])(
    "ignores %j",
    (query) => {
      expect(parse(query)).toBeNull();
    },
  );
});
