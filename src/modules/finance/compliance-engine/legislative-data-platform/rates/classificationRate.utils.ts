export function normalizeRateClassificationCode(
  value: string,
): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function clampRateSearchLimit(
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

export function clampRateSearchOffset(
  value: number | undefined,
): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.trunc(value as number));
}

export function validateRatePercentage(
  value: number,
  field: string,
): void {
  if (
    !Number.isFinite(value) ||
    value < 0 ||
    value > 100
  ) {
    throw new Error(
      `${field} must be between 0 and 100.`,
    );
  }
}

export function validateRateComponents(
  input: {
    totalGstRate: number;
    cgstRate: number;
    sgstRate: number;
    igstRate: number;
    utgstRate: number;
  },
): void {
  validateRatePercentage(
    input.totalGstRate,
    "totalGstRate",
  );
  validateRatePercentage(
    input.cgstRate,
    "cgstRate",
  );
  validateRatePercentage(
    input.sgstRate,
    "sgstRate",
  );
  validateRatePercentage(
    input.igstRate,
    "igstRate",
  );
  validateRatePercentage(
    input.utgstRate,
    "utgstRate",
  );

  const tolerance = 0.000001;

  if (
    input.sgstRate > tolerance &&
    input.utgstRate > tolerance
  ) {
    throw new Error(
      "SGST and UTGST rates cannot both be positive for the same rate entry.",
    );
  }

  const intraStateRate =
    input.cgstRate +
    input.sgstRate +
    input.utgstRate;

  const hasAnyComponent =
    input.cgstRate > tolerance ||
    input.sgstRate > tolerance ||
    input.igstRate > tolerance ||
    input.utgstRate > tolerance;

  if (
    hasAnyComponent &&
    input.totalGstRate <= tolerance
  ) {
    throw new Error(
      "totalGstRate must be positive when GST component rates are supplied.",
    );
  }

  if (
    input.totalGstRate > tolerance &&
    input.igstRate > tolerance &&
    Math.abs(
      input.igstRate - input.totalGstRate,
    ) > tolerance
  ) {
    throw new Error(
      "IGST rate must equal the total GST rate when supplied.",
    );
  }

  if (
    input.totalGstRate > tolerance &&
    intraStateRate > tolerance &&
    Math.abs(
      intraStateRate - input.totalGstRate,
    ) > tolerance
  ) {
    throw new Error(
      "CGST plus SGST/UTGST must equal the total GST rate.",
    );
  }
}
