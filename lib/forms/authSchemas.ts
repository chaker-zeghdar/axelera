import { z } from "zod";
import type { Messages } from "@/messages";

/** Our minimum (Supabase's default is 6; set the same in Auth → Policies). */
export const PASSWORD_MIN = 8;

type V = Messages["auth"]["validation"];

const email = (v: V) =>
  z
    .string()
    .trim()
    .min(1, { error: v.required })
    .pipe(z.email({ error: v.email }));

export const loginSchema = (v: V) =>
  z.object({
    email: email(v),
    password: z.string().min(1, { error: v.required }),
  });
export type LoginValues = z.infer<ReturnType<typeof loginSchema>>;

const newPassword = (v: V) => z.string().min(PASSWORD_MIN, { error: v.passwordMin(PASSWORD_MIN) });

export const signupSchema = (v: V) =>
  z.object({
    email: email(v),
    password: newPassword(v),
  });
export type SignupValues = z.infer<ReturnType<typeof signupSchema>>;

export const resetRequestSchema = (v: V) => z.object({ email: email(v) });
export type ResetRequestValues = z.infer<ReturnType<typeof resetRequestSchema>>;

export const newPasswordSchema = (v: V) =>
  z
    .object({ password: newPassword(v), confirm: z.string().min(1, { error: v.required }) })
    .refine((values) => values.password === values.confirm, {
      error: v.passwordMatch,
      path: ["confirm"],
    });
export type NewPasswordValues = z.infer<ReturnType<typeof newPasswordSchema>>;

type O = Messages["onboarding"];

export const onboardingSchema = (o: O) =>
  z.object({
    full_name: z
      .string()
      .trim()
      .min(1, { error: o.name.required })
      .max(80, { error: o.name.tooLong }),
    // Null until picked: the form starts empty, the refine turns that into "required".
    home_wilaya_id: z
      .number()
      .int()
      .positive()
      .nullable()
      .refine((id) => id !== null, { error: o.wilaya.required }),
    category_ids: z.array(z.number().int().positive()).min(1, { error: o.categories.required }),
  });
export type OnboardingValues = z.output<ReturnType<typeof onboardingSchema>>;
/** What the form holds while editing (the wilaya can still be empty). */
export type OnboardingInput = z.input<ReturnType<typeof onboardingSchema>>;
