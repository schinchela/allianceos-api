import {
  DirectTaxRateEngine,
} from "./rate.engine";

const engine = new DirectTaxRateEngine();

const resident = engine.resolve({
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

console.log(JSON.stringify(resident, null, 2));