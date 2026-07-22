export class PurchasePaymentRules {
  static calculateTotal(lines: any[]) {
    return lines.reduce((sum, l) => sum + l.paymentAmount, 0);
  }
}