import type {
  CreateTaxNoteInput,
  CreateTaxNoteLineInput,
  TaxNote,
  TaxNoteReportingReadinessResult,
  TaxNoteStatus,
  TaxNoteType,
  TaxNoteValidationResult,
  UpdateTaxNoteInput,
} from "../entities";

const MONEY_TOLERANCE = 0.01;

export class TaxNoteRules {
  public static validateCreate(
    input: CreateTaxNoteInput,
  ): TaxNoteValidationResult {
    return this.validateDocument(
      input.taxNoteType,
      input.lines,
    );
  }

  public static validateUpdate(params: {
    taxNoteType: TaxNoteType;
    input: UpdateTaxNoteInput;
  }): TaxNoteValidationResult | null {
    if (!params.input.lines) {
      return null;
    }

    return this.validateDocument(
      params.taxNoteType,
      params.input.lines,
    );
  }

  public static validateDocument(
    taxNoteType: TaxNoteType,
    lines: CreateTaxNoteLineInput[],
  ): TaxNoteValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!Array.isArray(lines) || lines.length === 0) {
      errors.push(
        "At least one Tax Note line is required.",
      );
    }

    const totals = {
      originalTaxableAmount: 0,
      revisedTaxableAmount: 0,
      originalTaxAmount: 0,
      revisedTaxAmount: 0,
      originalGrossAmount: 0,
      revisedGrossAmount: 0,
    };

    lines.forEach((line, index) => {
      const lineNumber = index + 1;

      const originalTaxable =
        Number(line.originalTaxableAmount || 0);

      const revisedTaxable =
        Number(line.revisedTaxableAmount || 0);

      const originalTax =
        Number(line.originalTaxAmount || 0);

      const revisedTax =
        Number(line.revisedTaxAmount || 0);

      const originalGross =
        Number(line.originalGrossAmount || 0);

      const revisedGross =
        Number(line.revisedGrossAmount || 0);

      this.validateFiniteNonNegative(
        originalTaxable,
        `Line ${lineNumber}: original taxable amount is invalid.`,
        errors,
      );

      this.validateFiniteNonNegative(
        revisedTaxable,
        `Line ${lineNumber}: revised taxable amount is invalid.`,
        errors,
      );

      this.validateFiniteNonNegative(
        originalTax,
        `Line ${lineNumber}: original tax amount is invalid.`,
        errors,
      );

      this.validateFiniteNonNegative(
        revisedTax,
        `Line ${lineNumber}: revised tax amount is invalid.`,
        errors,
      );

      this.validateFiniteNonNegative(
        originalGross,
        `Line ${lineNumber}: original gross amount is invalid.`,
        errors,
      );

      this.validateFiniteNonNegative(
        revisedGross,
        `Line ${lineNumber}: revised gross amount is invalid.`,
        errors,
      );

      if (
        Math.abs(
          originalGross -
          (originalTaxable + originalTax),
        ) > MONEY_TOLERANCE
      ) {
        errors.push(
          `Line ${lineNumber}: original gross amount must equal original taxable amount plus original tax amount.`,
        );
      }

      if (
        Math.abs(
          revisedGross -
          (revisedTaxable + revisedTax),
        ) > MONEY_TOLERANCE
      ) {
        errors.push(
          `Line ${lineNumber}: revised gross amount must equal revised taxable amount plus revised tax amount.`,
        );
      }

      const taxableDifference =
        revisedTaxable - originalTaxable;

      const taxDifference =
        revisedTax - originalTax;

      const grossDifference =
        revisedGross - originalGross;

      if (taxNoteType === "TAX_DEBIT_NOTE") {
        if (
          taxableDifference < -MONEY_TOLERANCE ||
          taxDifference < -MONEY_TOLERANCE ||
          grossDifference < -MONEY_TOLERANCE
        ) {
          errors.push(
            `Line ${lineNumber}: a Tax Debit Note cannot reduce taxable value, tax, or gross value.`,
          );
        }

        if (
          taxableDifference <= MONEY_TOLERANCE &&
          taxDifference <= MONEY_TOLERANCE &&
          grossDifference <= MONEY_TOLERANCE
        ) {
          errors.push(
            `Line ${lineNumber}: a Tax Debit Note must increase taxable value, tax, or gross value.`,
          );
        }
      }

      if (taxNoteType === "TAX_CREDIT_NOTE") {
        if (
          taxableDifference > MONEY_TOLERANCE ||
          taxDifference > MONEY_TOLERANCE ||
          grossDifference > MONEY_TOLERANCE
        ) {
          errors.push(
            `Line ${lineNumber}: a Tax Credit Note cannot increase taxable value, tax, or gross value.`,
          );
        }

        if (
          taxableDifference >= -MONEY_TOLERANCE &&
          taxDifference >= -MONEY_TOLERANCE &&
          grossDifference >= -MONEY_TOLERANCE
        ) {
          errors.push(
            `Line ${lineNumber}: a Tax Credit Note must reduce taxable value, tax, or gross value.`,
          );
        }
      }

      if (
        line.itemType === "GOODS" &&
        line.classificationSystem &&
        line.classificationSystem !== "HSN" &&
        line.classificationSystem !==
          "CUSTOMS_TARIFF"
      ) {
        errors.push(
          `Line ${lineNumber}: goods must use HSN or Customs Tariff classification.`,
        );
      }

      if (
        line.itemType === "SERVICE" &&
        line.classificationSystem &&
        line.classificationSystem !== "SAC"
      ) {
        errors.push(
          `Line ${lineNumber}: services must use SAC classification.`,
        );
      }

      if (
        (line.itemType === "GOODS" ||
          line.itemType === "SERVICE") &&
        !line.classificationCode
      ) {
        warnings.push(
          `Line ${lineNumber}: HSN/SAC classification is missing.`,
        );
      }

      if (
        !line.determinationSnapshotId
      ) {
        warnings.push(
          `Line ${lineNumber}: tax determination snapshot is missing.`,
        );
      }

      if (
        !line.legislativeVersionId
      ) {
        warnings.push(
          `Line ${lineNumber}: legislative version reference is missing.`,
        );
      }

      if (
        line.taxComponents &&
        line.taxComponents.length > 0
      ) {
        const originalComponentTotal =
          line.taxComponents.reduce(
            (sum, component) =>
              sum +
              Number(
                component.originalAmount || 0,
              ),
            0,
          );

        const revisedComponentTotal =
          line.taxComponents.reduce(
            (sum, component) =>
              sum +
              Number(
                component.revisedAmount || 0,
              ),
            0,
          );

        if (
          Math.abs(
            originalComponentTotal -
            originalTax,
          ) > MONEY_TOLERANCE
        ) {
          errors.push(
            `Line ${lineNumber}: original tax components do not equal the original tax amount.`,
          );
        }

        if (
          Math.abs(
            revisedComponentTotal -
            revisedTax,
          ) > MONEY_TOLERANCE
        ) {
          errors.push(
            `Line ${lineNumber}: revised tax components do not equal the revised tax amount.`,
          );
        }

        const componentCodes =
          line.taxComponents.map(
            (component) =>
              component.componentCode,
          );

        if (
          new Set(componentCodes).size !==
          componentCodes.length
        ) {
          errors.push(
            `Line ${lineNumber}: duplicate tax component codes are not allowed.`,
          );
        }
      } else if (
        originalTax > MONEY_TOLERANCE ||
        revisedTax > MONEY_TOLERANCE
      ) {
        warnings.push(
          `Line ${lineNumber}: tax component breakup is missing.`,
        );
      }

      totals.originalTaxableAmount +=
        originalTaxable;

      totals.revisedTaxableAmount +=
        revisedTaxable;

      totals.originalTaxAmount +=
        originalTax;

      totals.revisedTaxAmount +=
        revisedTax;

      totals.originalGrossAmount +=
        originalGross;

      totals.revisedGrossAmount +=
        revisedGross;
    });

    const taxableAmountDifference =
      totals.revisedTaxableAmount -
      totals.originalTaxableAmount;

    const taxAmountDifference =
      totals.revisedTaxAmount -
      totals.originalTaxAmount;

    const grossAmountDifference =
      totals.revisedGrossAmount -
      totals.originalGrossAmount;

    if (
      taxNoteType === "TAX_DEBIT_NOTE" &&
      grossAmountDifference <= MONEY_TOLERANCE
    ) {
      errors.push(
        "A Tax Debit Note must have a positive total gross adjustment.",
      );
    }

    if (
      taxNoteType === "TAX_CREDIT_NOTE" &&
      grossAmountDifference >= -MONEY_TOLERANCE
    ) {
      errors.push(
        "A Tax Credit Note must have a negative total gross adjustment.",
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      lineCount:
        Array.isArray(lines) ? lines.length : 0,
      originalTaxableAmount:
        totals.originalTaxableAmount,
      revisedTaxableAmount:
        totals.revisedTaxableAmount,
      taxableAmountDifference,
      originalTaxAmount:
        totals.originalTaxAmount,
      revisedTaxAmount:
        totals.revisedTaxAmount,
      taxAmountDifference,
      originalGrossAmount:
        totals.originalGrossAmount,
      revisedGrossAmount:
        totals.revisedGrossAmount,
      grossAmountDifference,
    };
  }

  public static ensureValid(
    result: TaxNoteValidationResult,
  ): void {
    if (!result.isValid) {
      throw new Error(
        result.errors.join("; "),
      );
    }
  }

  public static ensureDraft(
    status: TaxNoteStatus,
  ): void {
    if (status !== "DRAFT") {
      throw new Error(
        "Only draft Tax Notes can be validated or updated.",
      );
    }
  }

  public static ensureApprovable(
    status: TaxNoteStatus,
  ): void {
    if (status !== "VALIDATED") {
      throw new Error(
        "Only validated Tax Notes can be approved.",
      );
    }
  }

  public static ensurePostable(
    status: TaxNoteStatus,
  ): void {
    if (status !== "APPROVED") {
      throw new Error(
        "Only approved Tax Notes can be posted.",
      );
    }
  }

  public static ensureCancellable(
    status: TaxNoteStatus,
  ): void {
    if (status === "CANCELLED") {
      throw new Error(
        "Tax Note is already cancelled.",
      );
    }

    if (status === "POSTED") {
      throw new Error(
        "A posted Tax Note must be reversed before cancellation.",
      );
    }
  }

  public static ensureStatusTransition(
    from: TaxNoteStatus,
    to: TaxNoteStatus,
  ): void {
    const transitions:
      Record<TaxNoteStatus, TaxNoteStatus[]> = {
        DRAFT: [
          "VALIDATED",
          "CANCELLED",
        ],
        VALIDATED: [
          "DRAFT",
          "APPROVED",
          "CANCELLED",
        ],
        APPROVED: [
          "VALIDATED",
          "POSTED",
          "CANCELLED",
        ],
        POSTED: [],
        CANCELLED: [],
      };

    if (!transitions[from].includes(to)) {
      throw new Error(
        `Tax Note status cannot move from ${from} to ${to}.`,
      );
    }
  }

  public static evaluateReportingReadiness(
    taxNote: TaxNote,
  ): TaxNoteReportingReadinessResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (taxNote.status !== "POSTED") {
      errors.push(
        "Only posted Tax Notes can become ready for statutory reporting.",
      );
    }

    if (!taxNote.taxNoteNumber) {
      errors.push(
        "Tax Note number is required for statutory reporting.",
      );
    }

    if (!taxNote.originalDocumentId) {
      errors.push(
        "Original taxable document linkage is required.",
      );
    }

    if (!taxNote.statutoryReasonCode) {
      errors.push(
        "Statutory reason code is required.",
      );
    }

    if (!taxNote.returnPeriodId) {
      warnings.push(
        "Return period has not been assigned.",
      );
    }

    if (!taxNote.determinationSnapshotId) {
      warnings.push(
        "Header tax determination snapshot is missing.",
      );
    }

    if (!taxNote.legislativeVersionId) {
      warnings.push(
        "Header legislative version reference is missing.",
      );
    }

    for (const line of taxNote.lines) {
      if (
        (line.itemType === "GOODS" ||
          line.itemType === "SERVICE") &&
        !line.classificationCode
      ) {
        errors.push(
          `Line ${line.lineNumber}: HSN/SAC classification is required for statutory reporting.`,
        );
      }

      if (!line.determinationSnapshotId) {
        errors.push(
          `Line ${line.lineNumber}: tax determination snapshot is required for statutory reporting.`,
        );
      }

      if (!line.legislativeVersionId) {
        errors.push(
          `Line ${line.lineNumber}: legislative version reference is required for statutory reporting.`,
        );
      }

      if (
        line.taxAmountDifference !== 0 &&
        line.taxComponents.length === 0
      ) {
        errors.push(
          `Line ${line.lineNumber}: tax component breakup is required for statutory reporting.`,
        );
      }
    }

    return {
      isReady: errors.length === 0,
      errors,
      warnings,
    };
  }

  private static validateFiniteNonNegative(
    value: number,
    message: string,
    errors: string[],
  ): void {
    if (
      !Number.isFinite(value) ||
      value < 0
    ) {
      errors.push(message);
    }
  }
}
