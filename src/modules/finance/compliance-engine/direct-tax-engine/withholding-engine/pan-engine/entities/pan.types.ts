export type DirectTaxPanStatus =
  | "VALID"
  | "INVALID"
  | "INOPERATIVE"
  | "NOT_AVAILABLE"
  | "UNKNOWN";

export interface DirectTaxPanDefinition {
  pan: string | null;

  status: DirectTaxPanStatus;

  resident: boolean;

  minimumRatePercent: number;

  section206AAApplicable: boolean;

  section206ABApplicable: boolean;

  metadata?: Record<string, unknown>;
}