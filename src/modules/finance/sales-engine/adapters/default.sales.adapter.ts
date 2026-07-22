import type { CreateSalesQuotationInput } from "../entities";
import type { SalesAdapter } from "./sales.adapter";

export class DefaultSalesAdapter implements SalesAdapter {
  async validateQuotation(): Promise<string[]> {
    return [];
  }

  async beforeCreateQuotation(
    quotation: CreateSalesQuotationInput
  ): Promise<CreateSalesQuotationInput> {
    return quotation;
  }

  async afterCreateQuotation(): Promise<void> {
    // No-op
  }
}

export const defaultSalesAdapter = new DefaultSalesAdapter();