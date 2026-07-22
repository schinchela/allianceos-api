import {
  DirectTaxCertificateEngine,
} from "./engine";

const engine = new DirectTaxCertificateEngine();

const result = engine.resolve({
  transactionAmount: 100000,
  statutoryRatePercent: 10,
  transactionDate: "2026-07-08",
  certificate: {
    id: "cert_001",
    tenantId: "ASSOC_ROWEPAL",
    financeTenantId: "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    organizationId: "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    financialYearId: "6c1a5600-a469-48e2-8d1c-b81bce848851",
    certificateNumber: "LOWER-001",
    certificateType: "LOWER",
    partyName: "Direct Tax Smoke Vendor",
    withholdingCode: "TDS_194J_PROFESSIONAL_SERVICES",
    paymentNatureCode: "PROFESSIONAL_SERVICES",
    taxMechanism: "WITHHOLDING",
    effectiveFrom: "2026-04-01",
    effectiveTo: "2027-03-31",
    approvedRatePercent: 5,
    approvedAmountLimit: 1000000,
    currencyCode: "INR",
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
});

console.log(JSON.stringify(result, null, 2));