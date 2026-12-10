/**
 * A wa.me link for an Algerian number, however it was typed:
 * "0555 12 34 56", "+213 555 123 456", "00213555123456" and "213555123456" all give
 * https://wa.me/213555123456. Null when there are not enough digits to be a number.
 */
export function whatsappLink(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  // International form: the national number follows 213. Local form: drop the trunk 0.
  if (digits.startsWith("213")) digits = digits.slice(3);
  else if (digits.startsWith("0")) digits = digits.slice(1);
  // Algerian national numbers are 9 digits (mobiles) or 8 (some landlines).
  if (digits.length < 8 || digits.length > 9) return null;
  return `https://wa.me/213${digits}`;
}
