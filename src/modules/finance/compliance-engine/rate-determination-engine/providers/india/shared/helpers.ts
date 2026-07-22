import type {
  ComplianceCalculationInput,
} from "../../../../entities";

export function transaction(
  input: ComplianceCalculationInput,
): Record<string, unknown> {
  return (
    (input as ComplianceCalculationInput & {
      transaction?: Record<string, unknown>;
    }).transaction ?? {}
  );
}

export function bool(
  input: ComplianceCalculationInput,
  key: string,
): boolean {
  return transaction(input)[key] === true;
}

export function str(
  input: ComplianceCalculationInput,
  key: string,
): string | null {
  const value = transaction(input)[key];

  return typeof value === "string"
    ? value.trim()
    : null;
}