export function normalizeWhitespace(
  value: string,
): string {
  return value
    .replace(/\u00a0/gu, " ")
    .replace(/[ \t]+/gu, " ")
    .replace(/\s*\n\s*/gu, "\n")
    .trim();
}

export function normalizeClassificationCode(
  value: string,
): string {
  return value.replace(/\D/gu, "");
}

export function splitNonEmptyLines(
  value: string,
): string[] {
  return value
    .split(/\r?\n/gu)
    .map((line) => normalizeWhitespace(line))
    .filter((line) => line.length > 0);
}
