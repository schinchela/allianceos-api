import {
  StatutorySettlementService,
} from "./services";

import type {
  StatutoryLiability,
} from "./entities";

const service =
  new StatutorySettlementService();

const liability: StatutoryLiability = {
  id: "settle_liab_001",

  tenantId: "ASSOC_ROWEPAL",
  financeTenantId:
    "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
  organizationId:
    "forg_c02f73cbd3d1465a89ad50b7138bee9d",
  financialYearId:
    "6c1a5600-a469-48e2-8d1c-b81bce848851",

  countryCode: "IN",
  regime: "DIRECT_TAX_TDS",
  adapterCode: "IN_DIRECT_TAX_TDS",
  jurisdictionCode: null,

  liabilityCode: "TDS_194J_PROFESSIONAL_SERVICES",
  liabilityName: "TDS - Professional Services",

  periodFrom: "2026-07-01",
  periodTo: "2026-07-31",
  dueDate: "2026-08-07",

  status: "OPEN",

  totalTaxableAmount: 100000,
  totalTaxAmount: 20000,
  totalInterestAmount: 0,
  totalPenaltyAmount: 0,
  totalFeeAmount: 0,
  totalAmount: 20000,

  allocatedAmount: 0,
  outstandingAmount: 20000,

  currencyCode: "INR",

  metadata: {
    sectionReference: "393",
    legacySectionReference: "194J(b)",
    challanCode: "1027",
    source: "statutory-settlement-smoke",
  },

  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  createdBy: "direct-tax-test-user",
  updatedBy: "direct-tax-test-user",
};

async function main() {
  const result =
    await service.generate({
      tenantId: liability.tenantId,
      financeTenantId: liability.financeTenantId,
      organizationId: liability.organizationId,
      financialYearId: liability.financialYearId,
      liabilities: [liability],
      metadata: {
        source: "statutory-settlement-smoke",
      },
    });

  console.log(
    JSON.stringify(
      result,
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});