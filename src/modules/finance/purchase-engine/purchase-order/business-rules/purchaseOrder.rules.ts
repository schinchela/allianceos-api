import type {
  CreatePurchaseOrderInput,
  PurchaseOrderStatus,
  PurchaseOrderTransition,
} from "../entities";

export interface PurchaseOrderRuleResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
  explanation: string[];
}

export class PurchaseOrderRules {
  static evaluateCreate(input: CreatePurchaseOrderInput): PurchaseOrderRuleResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const explanation: string[] = [];

    const totalAmount = this.calculateTotal(input);

    if (totalAmount <= 0) {
      errors.push("Purchase order total amount must be greater than zero.");
      explanation.push("A purchase order cannot be commercially valid with zero or negative value.");
    }

    return {
      passed: errors.length === 0,
      errors,
      warnings,
      explanation,
    };
  }

  static validateTransition(
    currentStatus: PurchaseOrderStatus,
    action: PurchaseOrderTransition
  ): string | null {
    switch (currentStatus) {
      case "DRAFT":
        if (action === "APPROVE" || action === "CANCEL") return null;
        break;

      case "APPROVED":
        if (
          action === "MARK_PARTIALLY_RECEIVED" ||
          action === "MARK_RECEIVED" ||
          action === "CLOSE" ||
          action === "CANCEL"
        ) {
          return null;
        }
        break;

      case "PARTIALLY_RECEIVED":
        if (action === "MARK_RECEIVED" || action === "CLOSE" || action === "CANCEL") {
          return null;
        }
        break;

      case "RECEIVED":
        if (action === "CLOSE") return null;
        break;
    }

    return `Cannot ${action} a purchase order in ${currentStatus} status.`;
  }

  static transitionStatus(action: PurchaseOrderTransition): PurchaseOrderStatus {
    switch (action) {
      case "APPROVE":
        return "APPROVED";

      case "MARK_PARTIALLY_RECEIVED":
        return "PARTIALLY_RECEIVED";

      case "MARK_RECEIVED":
        return "RECEIVED";

      case "CLOSE":
        return "CLOSED";

      case "CANCEL":
        return "CANCELLED";
    }
  }

  static calculateTotal(input: CreatePurchaseOrderInput): number {
    return input.lines.reduce((sum, line) => {
      return sum + this.calculateLineAmount(line.quantity, line.rate);
    }, 0);
  }

  static calculateLineAmount(quantity: number, rate: number): number {
    return quantity * rate;
  }
}