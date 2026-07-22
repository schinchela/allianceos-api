import {
  DirectTaxChallanRepository,
} from "./repositories";

import {
  DirectTaxChallanGenerationService,
} from "./services";

const mockRepository =
  {
    create: async (challan: unknown) => challan,
  } as DirectTaxChallanRepository;

const service =
  new DirectTaxChallanGenerationService(
    mockRepository,
  );

async function main() {
  const challan =
    await service.generateDraft({
      tenantId: "ASSOC_ROWEPAL",
      financeTenantId:
        "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
      organizationId:
        "forg_c02f73cbd3d1465a89ad50b7138bee9d",
      financialYearId:
        "6c1a5600-a469-48e2-8d1c-b81bce848851",

      sourceDocumentId:
        "piv_smoke_001",
      sourceDocumentType:
        "PURCHASE_INVOICE",

      partyId:
        "dtx-smoke-party-001",
      partyName:
        "Direct Tax Smoke Vendor",
      pan:
        "ABCDE1234F",

      challanCode:
        "1027",
      sectionReference:
        "393",
      legacySectionReference:
        "194J(b)",

      paymentNatureCode:
        "PROFESSIONAL_SERVICES",
      withholdingCode:
        "INDIA_DTX_WHT_PROFESSIONAL_SERVICES",

      taxableAmount:
        100000,
      taxAmount:
        20000,

      taxPeriodFrom:
        "2026-07-01",
      taxPeriodTo:
        "2026-07-31",
      dueDate:
        "2026-08-07",

      assessmentYear:
        "2027-28",

      metadata: {
        source:
          "challan-generation-smoke",
      },

      userId:
        "direct-tax-test-user",
    });

  console.log(
    JSON.stringify(
      challan,
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});