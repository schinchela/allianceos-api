export function normalizeClassificationCode(
  value: string,
): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function normalizeClassificationSearchText(
  values: Array<string | null | undefined>,
): string {
  return values
    .filter(
      (value): value is string =>
        typeof value === "string" &&
        value.trim().length > 0,
    )
    .join(" ")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function clampClassificationLimit(
  value: number | undefined,
): number {
  if (!Number.isFinite(value)) {
    return 50;
  }

  return Math.max(
    1,
    Math.min(250, Math.trunc(value as number)),
  );
}

export function clampClassificationOffset(
  value: number | undefined,
): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.trunc(value as number));
}
