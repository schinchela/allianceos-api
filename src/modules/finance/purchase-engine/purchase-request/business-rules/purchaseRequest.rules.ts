import type {
  CreatePurchaseRequestInput,
  PurchaseRequestStatus,
  PurchaseRequestTransition,
} from "../entities";

export interface PurchaseRequestRuleResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
  explanation: string[];
}

export class PurchaseRequestRules {
  static evaluateCreate(
    input: CreatePurchaseRequestInput
  ): PurchaseRequestRuleResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const explanation: string[] = [];

    const totalEstimatedAmount =
      this.calculateTotalEstimatedAmount(input.lines);

    if (totalEstimatedAmount === 0) {
      warnings.push(
        "Purchase Request estimated value is zero."
      );
      explanation.push(
        "Zero-value requests are allowed because commercial pricing may be determined only after sourcing."
      );
    }

    if (!input.requesterId) {
      warnings.push("requesterId is not provided.");
    }

    if (!input.requiredByDate) {
      warnings.push("requiredByDate is not provided.");
    }

    return {
      passed: errors.length === 0,
      errors,
      warnings,
      explanation,
    };
  }

  static validateTransition(
    currentStatus: PurchaseRequestStatus,
    action: PurchaseRequestTransition
  ): string | null {
    switch (currentStatus) {
      case "DRAFT":
        if (action === "SUBMIT" || action === "CANCEL") {
          return null;
        }
        break;

      case "RETURNED":
        if (action === "RESUBMIT" || action === "CANCEL") {
          return null;
        }
        break;

      case "SUBMITTED":
        if (
          action === "APPROVE" ||
          action === "RETURN" ||
          action === "REJECT" ||
          action === "CANCEL"
        ) {
          return null;
        }
        break;

      case "APPROVED":
        if (action === "CANCEL") {
          return null;
        }
        break;
    }

    return `Cannot ${action} a Purchase Request in ${currentStatus} status.`;
  }

  static transitionStatus(
    action: PurchaseRequestTransition
  ): PurchaseRequestStatus {
    switch (action) {
      case "SUBMIT":
      case "RESUBMIT":
        return "SUBMITTED";

      case "APPROVE":
        return "APPROVED";

      case "RETURN":
        return "RETURNED";

      case "REJECT":
        return "REJECTED";

      case "CANCEL":
        return "CANCELLED";
    }
  }

  static calculateTotalEstimatedAmount(
    lines: Array<{
      quantity: number;
      estimatedRate: number;
    }>
  ): number {
    return lines.reduce(
      (sum, line) =>
        sum +
        this.calculateLineEstimatedAmount(
          line.quantity,
          line.estimatedRate
        ),
      0
    );
  }

  static calculateLineEstimatedAmount(
    quantity: number,
    estimatedRate: number
  ): number {
    return quantity * estimatedRate;
  }
}
