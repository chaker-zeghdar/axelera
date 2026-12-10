import { describe, expect, it } from "vitest";
import { authErrorCode } from "@/lib/data/auth";
import { safeNext } from "@/lib/safeNext";
import { fr } from "@/messages/fr";
import { loginSchema, newPasswordSchema, onboardingSchema, signupSchema } from "./authSchemas";
import { zodResolver } from "./zodResolver";

const v = fr.auth.validation;
const options = { fields: {}, shouldUseNativeValidation: false } as const;

describe("auth schemas", () => {
  it("trims and accepts a valid login", () => {
    const parsed = loginSchema(v).parse({ email: "  a@b.dz ", password: "x" });
    expect(parsed.email).toBe("a@b.dz");
  });

  it("says 'required' for an empty email, 'invalid' for a bad one", () => {
    const empty = loginSchema(v).safeParse({ email: "", password: "x" });
    const bad = loginSchema(v).safeParse({ email: "nope", password: "x" });
    expect(empty.error?.issues[0].message).toBe(v.required);
    expect(bad.error?.issues[0].message).toBe(v.email);
  });

  it("asks for 8+ characters on sign-up", () => {
    const short = signupSchema(v).safeParse({ email: "a@b.dz", password: "1234567" });
    expect(short.error?.issues[0].message).toBe(v.passwordMin(8));
  });

  it("puts a password mismatch on the confirm field", () => {
    const result = newPasswordSchema(v).safeParse({ password: "12345678", confirm: "1234567x" });
    expect(result.error?.issues[0].path).toEqual(["confirm"]);
  });

  it("requires a wilaya and at least one category in onboarding", () => {
    const result = onboardingSchema(fr.onboarding).safeParse({
      full_name: "Amine",
      home_wilaya_id: null,
      category_ids: [],
    });
    const messages = result.error?.issues.map((i) => i.message);
    expect(messages).toContain(fr.onboarding.wilaya.required);
    expect(messages).toContain(fr.onboarding.categories.required);
  });
});

describe("zodResolver", () => {
  it("returns parsed values on success", async () => {
    const resolve = zodResolver(loginSchema(v));
    const result = await resolve({ email: " a@b.dz", password: "x" }, undefined, options);
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ email: "a@b.dz", password: "x" });
  });

  it("keeps the first error per field", async () => {
    const resolve = zodResolver(loginSchema(v));
    const result = await resolve({ email: "", password: "" }, undefined, options);
    expect(result.errors.email?.message).toBe(v.required);
    expect(result.errors.password?.message).toBe(v.required);
  });
});

describe("safeNext", () => {
  it("keeps same-site paths and rejects other origins", () => {
    expect(safeNext("/app/search?x=1")).toBe("/app/search?x=1");
    expect(safeNext("//evil.example")).toBe("/app");
    expect(safeNext("/\\evil.example")).toBe("/app");
    expect(safeNext("https://evil.example")).toBe("/app");
    expect(safeNext(null)).toBe("/app");
  });
});

describe("authErrorCode", () => {
  it("maps Supabase codes and statuses to plain-word codes", () => {
    expect(authErrorCode({ code: "invalid_credentials" })).toBe("invalid_credentials");
    expect(authErrorCode({ code: "email_exists" })).toBe("user_already_exists");
    expect(authErrorCode({ code: "over_email_send_rate_limit" })).toBe("rate_limited");
    expect(authErrorCode({ status: 429 })).toBe("rate_limited");
    expect(authErrorCode({ name: "AuthRetryableFetchError" })).toBe("network");
    expect(authErrorCode({ code: "something_new" })).toBe("unknown");
  });
});
