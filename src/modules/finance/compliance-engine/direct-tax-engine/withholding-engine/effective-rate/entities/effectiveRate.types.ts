export type DirectTaxEffectiveRateSource =
  | "STATUTORY_RATE"
  | "PAN_HIGHER_RATE"
  | "SPECIFIED_PERSON_HIGHER_RATE"
  | "LOWER_DEDUCTION_CERTIFICATE"
  | "NIL_DEDUCTION_CERTIFICATE";

export interface DirectTaxEffectiveRateComponent {
  source: DirectTaxEffectiveRateSource;

  ratePercent: number;

  applied: boolean;

  reason: string;

  metadata?: Record<string, unknown>;
}