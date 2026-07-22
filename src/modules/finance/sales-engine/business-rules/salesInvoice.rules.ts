import type { CreateSalesInvoiceInput, SalesInvoiceStatus } from "../entities";

export type SalesInvoiceTransition = "POST" | "CANCEL" | "REVERSE";

export interface SalesInvoiceTotals {
  totalAmount: number;
  totalTaxAmount: number;
  netAmount: number;
}

export class SalesInvoiceRules {
  static evaluateCreate(input: CreateSalesInvoiceInput): string[] {
    const errors: string[] = [];
    const totals = this.calculateTotals(input);

    if (totals.totalAmount <= 0) {
      errors.push("Invoice total amount must be greater than zero.");
    }

    if (totals.netAmount <= 0) {
      errors.push("Invoice net amount must be greater than zero.");
    }

    return errors;
  }

  static validateTransition(
    currentStatus: SalesInvoiceStatus,
    action: SalesInvoiceTransition
  ): string | null {
    switch (currentStatus) {
      case "DRAFT":
        if (action === "POST" || action === "CANCEL") return null;
        break;

      case "POSTED":
        if (action === "REVERSE") return null;
        break;
    }

    return `Cannot ${action} a sales invoice in ${currentStatus} status.`;
  }

  static transitionStatus(action: SalesInvoiceTransition): SalesInvoiceStatus {
    switch (action) {
      case "POST":
        return "POSTED";
      case "CANCEL":
        return "CANCELLED";
      case "REVERSE":
        return "REVERSED";
    }
  }

  static calculateTotals(input: CreateSalesInvoiceInput): SalesInvoiceTotals {
    const totalAmount = input.lines.reduce((sum, line) => {
      return sum + this.calculateLineAmount(line.quantity, line.rate);
    }, 0);

    const totalTaxAmount = input.lines.reduce((sum, line) => {
      const amount = this.calculateLineAmount(line.quantity, line.rate);
      const taxRate = line.taxRate ?? 0;
      return sum + this.calculateTaxAmount(amount, taxRate);
    }, 0);

    return {
      totalAmount,
      totalTaxAmount,
      netAmount: totalAmount + totalTaxAmount,
    };
  }

  static calculateLineAmount(quantity: number, rate: number): number {
    return quantity * rate;
  }

  static calculateTaxAmount(amount: number, taxRate: number): number {
    return (amount * taxRate) / 100;
  }

  static calculateGrossAmount(amount: number, taxAmount: number): number {
    return amount + taxAmount;
  }
}