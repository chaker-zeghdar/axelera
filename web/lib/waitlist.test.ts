import { describe, expect, it } from "vitest";
import { fieldErrors, normalizePhone, waitlistSchema } from "./waitlist";

describe("waitlistSchema", () => {
  it("accepts an email alone and normalises it", () => {
    const r = waitlistSchema.safeParse({ email: "  Seller@Example.COM " });
    expect(r.success).toBe(true);
    expect(r.success && r.data).toMatchObject({
      email: "seller@example.com",
      phone: "",
      wilaya: "",
    });
  });

  it("requires a valid email", () => {
    const r = waitlistSchema.safeParse({ email: "not-an-email" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).email).toBe("email");
  });

  it.each(["0550123456", "0661 23 45 67", "07-71-23-45-67"])(
    "accepts Algerian mobile %s",
    (phone) => {
      expect(waitlistSchema.safeParse({ email: "a@b.dz", phone }).success).toBe(true);
    },
  );

  it.each(["0450123456", "055012345", "+213550123456", "05501234567"])("rejects %s", (phone) => {
    const r = waitlistSchema.safeParse({ email: "a@b.dz", phone });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).phone).toBe("phone");
  });

  it("only accepts known wilayas", () => {
    expect(waitlistSchema.safeParse({ email: "a@b.dz", wilaya: "Sétif" }).success).toBe(true);
    expect(waitlistSchema.safeParse({ email: "a@b.dz", wilaya: "Atlantis" }).success).toBe(false);
    // Decomposed "é" (NFD) is normalised before matching.
    expect(waitlistSchema.safeParse({ email: "a@b.dz", wilaya: "Se\u0301tif" }).success).toBe(true);
  });
});

describe("normalizePhone", () => {
  it("strips separators", () => {
    expect(normalizePhone("(0550) 12.34-56")).toBe("0550123456");
  });
});

describe("waitlistSchema source", () => {
  it("defaults to the landing list", () => {
    const r = waitlistSchema.safeParse({ email: "a@b.dz" });
    expect(r.success && r.data.source).toBe("landing");
  });

  it("accepts the wholesaler list", () => {
    const r = waitlistSchema.safeParse({ email: "a@b.dz", source: "wholesaler" });
    expect(r.success && r.data.source).toBe("wholesaler");
  });

  it.each(["seller", "", "WHOLESALER", 5])("rejects source %j", (source) => {
    expect(waitlistSchema.safeParse({ email: "a@b.dz", source }).success).toBe(false);
  });
});
