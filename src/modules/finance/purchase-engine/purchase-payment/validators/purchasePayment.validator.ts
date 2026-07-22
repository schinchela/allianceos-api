import type { CreatePurchasePaymentInput } from "../entities";

export class PurchasePaymentValidator {
  static validate(input: CreatePurchasePaymentInput): string[] {
    const errors: string[] = [];

    if (!input.vendorId) errors.push("vendorId required");
    if (!input.bankAccountId) errors.push("bankAccountId required");
    if (!input.paymentDate) errors.push("paymentDate required");

    if (!input.lines?.length) {
      errors.push("At least one payment line required");
    }

    for (const [i, line] of input.lines.entries()) {
      if (!line.obligationId) {
        errors.push(`Line ${i + 1}: obligationId required`);
      }
      if (line.paymentAmount <= 0) {
        errors.push(`Line ${i + 1}: paymentAmount must be > 0`);
      }
    }

    return errors;
  }
}