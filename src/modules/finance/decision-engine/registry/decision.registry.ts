import type {
  BusinessDecisionInput,
  DecisionEventType,
  DecisionPlan,
} from "../entities";
import {
  ContraVoucherDecisionProvider,
  CreditNoteDecisionProvider,
  DebitNoteDecisionProvider,
  PaymentVoucherDecisionProvider,
  PurchaseInvoiceDecisionProvider,
  ReceiptVoucherDecisionProvider,
  SalesInvoiceDecisionProvider,
  SalesQuotationDecisionProvider,
  PurchasePaymentDecisionProvider,
  type DecisionProvider,
} from "../providers";

export class DecisionRegistry {
  private readonly providers = new Map<DecisionEventType, DecisionProvider>();

  constructor() {
    this.register(new SalesInvoiceDecisionProvider());
    this.register(new PurchaseInvoiceDecisionProvider());
    this.register(new ReceiptVoucherDecisionProvider());
    this.register(new PaymentVoucherDecisionProvider());
    this.register(new ContraVoucherDecisionProvider());
    this.register(new DebitNoteDecisionProvider());
    this.register(new CreditNoteDecisionProvider());
    this.register(new SalesQuotationDecisionProvider());
    this.register(new PurchasePaymentDecisionProvider());
  }

  register(provider: DecisionProvider): void {
    this.providers.set(provider.eventType, provider);
  }

  evaluate(input: BusinessDecisionInput): DecisionPlan {
    const provider = this.providers.get(input.eventType);

    if (!provider) {
      return {
        mandatoryInstructions: [],
        optionalInstructions: [],
        warnings: [
          `No decision provider registered for ${input.eventType}.`,
        ],
        metadata: {},
      };
    }

    return provider.evaluate(input);
  }
}