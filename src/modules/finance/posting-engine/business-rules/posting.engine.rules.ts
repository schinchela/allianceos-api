import type {
  PostingLine,
  PostingRequest,
  PostingStatus,
} from "../entities/posting.types";
import type {
  PostingContext,
  PostingDecision,
  PostingSummary,
  PostingValidationResult,
} from "./postingDecision.types";

const BALANCE_TOLERANCE = 0.005;

export class PostingEngineRules {
  static summarize(lines: PostingLine[]): PostingSummary {
    const totalDebit = lines.reduce(
      (sum, line) => sum + Number(line.debit || 0),
      0,
    );

    const totalCredit = lines.reduce(
      (sum, line) => sum + Number(line.credit || 0),
      0,
    );

    return {
      totalDebit,
      totalCredit,
      difference: totalDebit - totalCredit,
      lineCount: lines.length,
    };
  }

  static validateLines(lines: PostingLine[]): PostingValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (lines.length < 2) {
      errors.push("A posting request must have at least two lines.");
    }

    for (const [index, line] of lines.entries()) {
      const debit = Number(line.debit || 0);
      const credit = Number(line.credit || 0);

      if (!line.accountId) {
        errors.push(`Line ${index + 1}: account is required.`);
      }

      if (debit < 0 || credit < 0) {
        errors.push(`Line ${index + 1}: debit and credit cannot be negative.`);
      }

      if (debit === 0 && credit === 0) {
        warnings.push(`Line ${index + 1}: zero amount line will not affect posting.`);
      }

      if (debit > 0 && credit > 0) {
        errors.push(`Line ${index + 1}: cannot contain both debit and credit.`);
      }
    }

    const summary = this.summarize(lines);

    if (Math.abs(summary.difference) > BALANCE_TOLERANCE) {
      errors.push("Posting request is not balanced. Total debit must equal total credit.");
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static canEdit(request: PostingRequest): boolean {
    return request.status === "DRAFT" || request.status === "FAILED";
  }

  static canDelete(request: PostingRequest): boolean {
    return request.status === "DRAFT" || request.status === "FAILED";
  }

  static canValidate(request: PostingRequest): boolean {
    return request.status === "DRAFT" || request.status === "FAILED";
  }

  static canPost(request: PostingRequest): boolean {
    return request.status === "VALIDATED";
  }

  static canReverse(request: PostingRequest): boolean {
    return request.status === "POSTED";
  }

  static decide(context: PostingContext): PostingDecision {
    const validation = this.validateLines(context.lines);

    return {
      canValidate: this.canValidate(context.request) && validation.valid,
      canPost: this.canPost(context.request) && validation.valid,
      canReverse: this.canReverse(context.request),
      canDelete: this.canDelete(context.request),
      canEdit: this.canEdit(context.request),
      validation,
    };
  }

  static nextStatusAfterValidation(
    validation: PostingValidationResult,
  ): PostingStatus {
    return validation.valid ? "VALIDATED" : "FAILED";
  }
}