import type {
  CreateSalesReceiptInput,
  SalesReceiptStatus,
  SalesReceiptTransition,
} from "../entities";

export class SalesReceiptRules {
  static evaluateCreate(input: CreateSalesReceiptInput): string[] {
    const errors: string[] = [];

    const totalAmount = this.calculateTotal(input);

    if (totalAmount <= 0) {
      errors.push("Receipt total amount must be greater than zero.");
    }

    return errors;
  }

  static validateTransition(
    currentStatus: SalesReceiptStatus,
    action: SalesReceiptTransition
  ): string | null {
    switch (currentStatus) {
      case "DRAFT":
        if (action === "POST" || action === "CANCEL") return null;
        break;

      case "POSTED":
        if (action === "CANCEL") return null;
        break;
    }

    return `Cannot ${action} a sales receipt in ${currentStatus} status.`;
  }

  static transitionStatus(action: SalesReceiptTransition): SalesReceiptStatus {
    switch (action) {
      case "POST":
        return "POSTED";
      case "CANCEL":
        return "CANCELLED";
    }
  }

  static calculateTotal(input: CreateSalesReceiptInput): number {
    return input.lines.reduce((sum, line) => {
      return sum + line.receiptAmount;
    }, 0);
  }
}