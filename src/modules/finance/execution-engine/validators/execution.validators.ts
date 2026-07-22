import type { ExecuteDecisionPlanInput } from "../entities";

export class ExecutionValidator {
  static validate(input: ExecuteDecisionPlanInput): void {
    if (!input.organizationId) {
      throw new Error("Organization is required.");
    }

    if (!input.financialYearId) {
      throw new Error("Financial year is required.");
    }

    if (!input.sourceEngine) {
      throw new Error("Source engine is required.");
    }

    if (!input.sourceDocumentType) {
      throw new Error("Source document type is required.");
    }

    if (!input.sourceDocumentId) {
      throw new Error("Source document id is required.");
    }

    if (!input.plan) {
      throw new Error("Decision plan is required.");
    }
  }
}