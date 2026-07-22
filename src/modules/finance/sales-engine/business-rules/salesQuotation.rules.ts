import type {
  CreateSalesQuotationInput,
  SalesQuotationStatus,
} from "../entities";

export type SalesQuotationTransition =
  | "SEND"
  | "ACCEPT"
  | "REJECT"
  | "CANCEL"
  | "CONVERT_TO_ORDER";


export interface SalesQuotationRuleResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
  explanation: string[];
}

export class SalesQuotationRules {
  static evaluateCreate(input: CreateSalesQuotationInput): SalesQuotationRuleResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const explanation: string[] = [];

    const totalAmount = this.calculateTotal(input);

    if (totalAmount <= 0) {
      errors.push("Quotation total amount must be greater than zero.");
      explanation.push("A quotation cannot be commercially valid with zero or negative value.");
    }

    if (!input.validUntil) {
      warnings.push("Quotation does not have a validUntil date.");
      explanation.push("validUntil is optional because quotation expiry is configuration-driven.");
    }

    return {
      passed: errors.length === 0,
      errors,
      warnings,
      explanation,
    };
  }

  static validateTransition(
    currentStatus: SalesQuotationStatus,
    action: SalesQuotationTransition
  ): string | null {
    switch (currentStatus) {
      case "DRAFT":
        if (action === "SEND" || action === "CANCEL") return null;
        break;

      case "SENT":
        if (action === "ACCEPT" || action === "REJECT" || action === "CANCEL") {
          return null;
        }
        break;
      case "ACCEPTED":
  if (action === "CONVERT_TO_ORDER") return null;
  break;
    }

    return `Cannot ${action} a quotation in ${currentStatus} status.`;
  }

  static transitionStatus(action: SalesQuotationTransition): SalesQuotationStatus {
    switch (action) {
      case "SEND":
        return "SENT";
      case "ACCEPT":
        return "ACCEPTED";
      case "REJECT":
        return "REJECTED";
      case "CANCEL":
        return "CANCELLED";
      case "CONVERT_TO_ORDER":
  return "CONVERTED";
    }
  }

  static calculateTotal(input: CreateSalesQuotationInput): number {
    return input.lines.reduce((sum, line) => {
      return sum + line.quantity * line.rate;
    }, 0);
  }

  static calculateLineAmount(quantity: number, rate: number): number {
    return quantity * rate;
  }
}