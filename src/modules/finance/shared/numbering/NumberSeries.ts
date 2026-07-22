export interface NumberSeries {
  prefix?: string | null;
  suffix?: string | null;
  separator?: string | null;

  currentNumber: number;
  incrementBy: number;
  paddingLength: number;
}

function validateWholeNumber(
  value: number,
  field: string,
  minimum: number,
): void {
  if (
    !Number.isFinite(value) ||
    !Number.isInteger(value) ||
    value < minimum
  ) {
    throw new RangeError(
      `${field} must be a whole number greater than or equal to ${minimum}.`,
    );
  }
}

function normalizeOptionalPart(
  value: string | null | undefined,
): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const normalized = value.trim();

  return normalized || null;
}

export function validateNumberSeries(
  series: NumberSeries,
): void {
  validateWholeNumber(
    series.currentNumber,
    "Current Number",
    0,
  );

  validateWholeNumber(
    series.incrementBy,
    "Increment By",
    1,
  );

  validateWholeNumber(
    series.paddingLength,
    "Padding Length",
    1,
  );

  if (series.paddingLength > 20) {
    throw new RangeError(
      "Padding Length cannot exceed 20.",
    );
  }

  if (
    series.separator !== null &&
    series.separator !== undefined &&
    series.separator.length > 10
  ) {
    throw new RangeError(
      "Separator cannot exceed 10 characters.",
    );
  }

  if (
    series.prefix !== null &&
    series.prefix !== undefined &&
    series.prefix.length > 40
  ) {
    throw new RangeError(
      "Prefix cannot exceed 40 characters.",
    );
  }

  if (
    series.suffix !== null &&
    series.suffix !== undefined &&
    series.suffix.length > 40
  ) {
    throw new RangeError(
      "Suffix cannot exceed 40 characters.",
    );
  }
}

export function formatNumberSeries(
  series: NumberSeries,
): string {
  validateNumberSeries(series);

  const prefix =
    normalizeOptionalPart(series.prefix);

  const suffix =
    normalizeOptionalPart(series.suffix);

  const separator =
    series.separator ?? "-";

  const formattedNumber = String(
    series.currentNumber,
  ).padStart(
    series.paddingLength,
    "0",
  );

  return [
    prefix,
    formattedNumber,
    suffix,
  ]
    .filter(
      (
        part,
      ): part is string =>
        part !== null &&
        part.length > 0,
    )
    .join(separator);
}