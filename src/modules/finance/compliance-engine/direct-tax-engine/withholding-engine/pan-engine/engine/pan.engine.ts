import type {
  DirectTaxPanDefinition,
  DirectTaxPanResult,
} from "../entities";

export interface DirectTaxPanEngineInput {
  definition: DirectTaxPanDefinition;

  statutoryRatePercent: number;

  metadata?: Record<string, unknown>;
}

export class DirectTaxPanEngine {
  evaluate(
    input: DirectTaxPanEngineInput,
  ): DirectTaxPanResult {
    const definition = input.definition;

    const panAvailable =
      definition.status === "VALID";

    const section206AAApplied =
      definition.section206AAApplicable &&
      (
        definition.status === "NOT_AVAILABLE" ||
        definition.status === "INVALID" ||
        definition.status === "INOPERATIVE"
      );

    const section206ABApplied =
      definition.section206ABApplicable;

    const higherRateApplicable =
      section206AAApplied ||
      section206ABApplied;

    const applicableMinimumRatePercent =
      higherRateApplicable
        ? Math.max(
            input.statutoryRatePercent,
            definition.minimumRatePercent,
          )
        : null;

    return {
      evaluated: true,

      pan:
        definition.pan,

      panStatus:
        definition.status,

      panAvailable,

      higherRateApplicable,

      applicableMinimumRatePercent,

      section206AAApplied,

      section206ABApplied,

      reason:
        higherRateApplicable
          ? "Higher rate applicable due to PAN / specified person rules."
          : "Valid PAN available. No higher rate applied.",

      metadata: {
        ...(definition.metadata ?? {}),
        ...(input.metadata ?? {}),
        statutoryRatePercent:
          input.statutoryRatePercent,
      },
    };
  }
}