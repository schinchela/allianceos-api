import type { CreateSalesQuotationInput } from "../entities";

export interface SalesAdapter {
  /**
   * Validate localization-specific rules.
   */
  validateQuotation?(
    quotation: CreateSalesQuotationInput
  ): Promise<string[]>;

  /**
   * Modify quotation before persistence.
   */
  beforeCreateQuotation?(
    quotation: CreateSalesQuotationInput
  ): Promise<CreateSalesQuotationInput>;

  /**
   * Hook after quotation creation.
   */
  afterCreateQuotation?(
    quotationId: string
  ): Promise<void>;
}