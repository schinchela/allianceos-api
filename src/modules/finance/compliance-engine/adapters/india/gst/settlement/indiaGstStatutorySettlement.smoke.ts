import { IndiaGstStatutorySettlementService } from "./indiaGstStatutorySettlement.service";

async function main() {
  const service = new IndiaGstStatutorySettlementService();

  const result = await service.generate({
    tenantId: "ASSOC_ROWEPAL",
    financeTenantId: "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    organizationId: "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    financialYearId: "6c1a5600-a469-48e2-8d1c-b81bce848851",
    sourceDocumentId: "gst_smoke_001",
    sourceDocumentType: "GST_RETURN",
    periodFrom: "2026-07-01",
    periodTo: "2026-07-31",
    dueDate: "2026-08-20",
    cgstAmount: 1000,
    sgstAmount: 1000,
    igstAmount: 0,
    cessAmount: 0,
    metadata: {
      source: "gst-settlement-smoke",
    },
    userId: "gst-test-user",
  });

  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});