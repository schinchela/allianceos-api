import type {
  NoteAdjustmentControlInput,
  NoteAdjustmentControlResult,
} from "../entities/noteAdjustment.types";

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export class NoteAdjustmentRules {
  static validateOriginalDocument(
    input: NoteAdjustmentControlInput,
  ): NoteAdjustmentControlResult {
    const errors: string[] = [];
    const requestedAmount = round2(Number(input.noteAmount || 0));
    const originalAmount = round2(
      Number(input.originalDocumentAmount || 0),
    );
    const adjustedAmount = round2(
      Number(input.alreadyAdjustedAmount || 0),
    );
    const availableAmount = round2(
      Math.max(0, originalAmount - adjustedAmount),
    );

    if (input.originalDocumentStatus !== "POSTED") {
      errors.push(
        "The original document must be posted before an adjustment note can be posted.",
      );
    }

    if (requestedAmount <= 0) {
      errors.push("Adjustment amount must be greater than zero.");
    }

    if (requestedAmount > availableAmount) {
      errors.push(
        `Adjustment amount ${requestedAmount} exceeds the remaining adjustable amount ${availableAmount}.`,
      );
    }

    if (
      input.notePartyId &&
      input.originalDocumentPartyId &&
      input.notePartyId !== input.originalDocumentPartyId
    ) {
      errors.push(
        "The adjustment note party must match the original document party.",
      );
    }

    return {
      availableAmount,
      requestedAmount,
      valid: errors.length === 0,
      errors,
    };
  }

  static ensureCancellable(status: string): void {
    if (status !== "DRAFT" && status !== "VALIDATED") {
      throw new Error(
        "Only draft or validated adjustment notes can be cancelled.",
      );
    }
  }

  static ensureReversible(status: string): void {
    if (status !== "POSTED") {
      throw new Error(
        "Only posted adjustment notes can be reversed.",
      );
    }
  }
}
