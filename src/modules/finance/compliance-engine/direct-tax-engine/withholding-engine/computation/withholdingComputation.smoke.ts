import {
  DirectTaxThresholdEngine,
} from "../threshold";

import {
  DirectTaxRateEngine,
} from "../rate";

import {
  DirectTaxPanEngine,
} from "../pan-engine";

import {
  DirectTaxCertificateEngine,
} from "../certificate-engine";

import {
  DirectTaxEffectiveRateEngine,
} from "../effective-rate";

import {
  DirectTaxCalculationEngine,
} from "../tax-calculator";

const thresholdEngine =
  new DirectTaxThresholdEngine();

const rateEngine =
  new DirectTaxRateEngine();

const panEngine =
  new DirectTaxPanEngine();

const certificateEngine =
  new DirectTaxCertificateEngine();

const effectiveRateEngine =
  new DirectTaxEffectiveRateEngine();

const calculationEngine =
  new DirectTaxCalculationEngine();

const threshold =
  thresholdEngine.evaluate({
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
      aggregateFinancialYearThreshold: 50000,
      singleTransactionThreshold: null,
      currencyCode: "INR",
      appliesOnGrossAmount: false,
      appliesOnTaxableAmount: true,
    },
  });

const rate =
  rateEngine.resolve({
    resident: true,
    isCompany: true,
    transactionDate: "2026-07-08",
    definition: {
      sectionReference: "Section 194J",
      withholdingCode: "TDS_194J_PROFESSIONAL_SERVICES",
      paymentNatureCode: "PROFESSIONAL_SERVICES",
      residentRate: 10,
      nonResidentRate: 20,
      companyRate: null,
      nonCompanyRate: null,
      effectiveFrom: "2025-04-01",
      effectiveTo: null,
      currencyCode: "INR",
    },
  });

const pan =
  panEngine.evaluate({
    statutoryRatePercent: rate.rate,
    definition: {
      pan: "ABCDE1234F",
      status: "VALID",
      resident: true,
      minimumRatePercent: 20,
      section206AAApplicable: true,
      section206ABApplicable: false,
    },
  });

const certificate =
  certificateEngine.resolve({
    certificate: null,
    statutoryRatePercent: rate.rate,
    transactionAmount: threshold.amountSubjectToTax,
    transactionDate: "2026-07-08",
  });

const effectiveRate =
  effectiveRateEngine.resolve({
    rate,
    pan,
    certificate,
  });

const calculation =
  calculationEngine.calculate({
    transactionAmount: 100000,
    taxableAmount: threshold.amountSubjectToTax,
    effectiveRatePercent:
      effectiveRate.effectiveRatePercent,
    currencyCode: "INR",
  });

console.log(
  JSON.stringify(
    {
      threshold,
      rate,
      pan,
      certificate,
      effectiveRate,
      calculation,
    },
    null,
    2,
  ),
);