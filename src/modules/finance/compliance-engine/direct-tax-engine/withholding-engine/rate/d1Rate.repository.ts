import type {
  DirectTaxRateDefinition,
} from "./rate.types";

import type {
  DirectTaxRateQuery,
  DirectTaxRateRepository,
} from "./rate.repository";

export class D1DirectTaxRateRepository
  implements DirectTaxRateRepository
{
  constructor(
    private readonly db: D1Database,
  ) {}

  async resolveRate(
    query: DirectTaxRateQuery,
  ): Promise<DirectTaxRateDefinition | null> {
    void this.db;

    return {
      sectionReference: query.sectionReference,
      withholdingCode: query.withholdingCode,
      paymentNatureCode: query.paymentNatureCode,
      residentRate: 10,
      nonResidentRate: 10,
      companyRate: null,
      nonCompanyRate: null,
      effectiveFrom: null,
      effectiveTo: null,
      currencyCode: "INR",
      metadata: {
        source: "placeholder",
        transactionDate: query.transactionDate,
      },
    };
  }
}