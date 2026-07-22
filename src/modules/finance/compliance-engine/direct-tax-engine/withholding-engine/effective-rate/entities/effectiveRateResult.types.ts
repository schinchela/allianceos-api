import type {
  DirectTaxEffectiveRateComponent,
  DirectTaxEffectiveRateSource,
} from "./effectiveRate.types";

export interface DirectTaxEffectiveRateResult {
  resolved: boolean;

  statutoryRatePercent: number;

  panAdjustedRatePercent: number | null;

  certificateRatePercent: number | null;

  effectiveRatePercent: number;

  effectiveRateSource: DirectTaxEffectiveRateSource;

  components: DirectTaxEffectiveRateComponent[];

  reason: string;

  metadata?: Record<string, unknown>;
}