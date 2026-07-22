import type {
  DirectTaxPanStatus,
} from "./pan.types";

export interface DirectTaxPanResult {
  evaluated: boolean;

  pan: string | null;

  panStatus: DirectTaxPanStatus;

  panAvailable: boolean;

  higherRateApplicable: boolean;

  applicableMinimumRatePercent: number | null;

  section206AAApplied: boolean;

  section206ABApplied: boolean;

  reason: string;

  metadata?: Record<string, unknown>;
}