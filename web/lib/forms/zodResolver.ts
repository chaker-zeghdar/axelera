import type { FieldError, FieldErrors, FieldValues, Resolver } from "react-hook-form";
import type { ZodType } from "zod";

/**
 * A react-hook-form resolver for a zod schema. Small on purpose, so the app doesn't need
 * @hookform/resolvers: it keeps the first issue per field, nested by path.
 */
export function zodResolver<TIn extends FieldValues, TOut extends FieldValues = TIn>(
  schema: ZodType<TOut, TIn>,
): Resolver<TIn, unknown, TOut> {
  return async (values) => {
    const result = await schema.safeParseAsync(values);
    if (result.success) return { values: result.data, errors: {} };

    const errors: Record<string, unknown> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.map(String);
      if (path.length === 0) path.push("root");
      let node = errors;
      for (const key of path.slice(0, -1)) {
        node[key] ??= {};
        node = node[key] as Record<string, unknown>;
      }
      const last = path[path.length - 1];
      if (node[last] === undefined) {
        const error: FieldError = { type: issue.code, message: issue.message };
        node[last] = error;
      }
    }
    return { values: {}, errors: errors as FieldErrors<TIn> };
  };
}
