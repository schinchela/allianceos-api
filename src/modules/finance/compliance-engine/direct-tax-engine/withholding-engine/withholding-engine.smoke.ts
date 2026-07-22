import {
  DirectTaxWithholdingEngine,
} from "./engine";

const engine = new DirectTaxWithholdingEngine();

const result = engine.evaluate({
  tenantId: "ASSOC_ROWEPAL",
  financeTenantId: "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
  organizationId: "forg_c02f73cbd3d1465a89ad50b7138bee9d",
  financialYearId: "6c1a5600-a469-48e2-8d1c-b81bce848851",
  transactionDate: "2026-07-08",
  transactionAmount: 100000,
  aggregateFinancialYearAmount: 100000,
  sectionReference: "Section 194J",
  paymentNatureCode: "PROFESSIONAL_SERVICES",
  withholdingCode: "TDS_194J_PROFESSIONAL_SERVICES",
  taxDirection: "WITHHOLDING",
  currencyCode: "INR",
  threshold: {
    thresholdType: "AGGREGATE_FINANCIAL_YEAR",
    singleTransactionThreshold: null,
    aggregateFinancialYearThreshold: 50000,
    currencyCode: "INR",
    appliesOnGrossAmount: false,
    appliesOnTaxableAmount: true,
  },
});

console.log(JSON.stringify(result, null, 2));