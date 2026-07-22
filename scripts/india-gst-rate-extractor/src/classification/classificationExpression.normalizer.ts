import { normalizeClassificationCode } from "../shared/text.js";

export function normalizeIndiaGstCode(
  value: string,
): string {
  return normalizeClassificationCode(value);
}

export function isPlausibleClassificationCode(
  value: string,
): boolean {
  return [2, 4, 6, 8].includes(value.length);
}
