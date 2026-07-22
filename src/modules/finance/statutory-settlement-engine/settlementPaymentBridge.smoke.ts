import { StatutorySettlementService } from "./services/statutorySettlement.service";
import { SettlementPaymentBridgeService } from "./services/settlementPaymentBridge.service";

const DB = undefined as unknown as D1Database;

async function main() {
  const settlement = await new StatutorySettlementService().generate({
    tenantId: "ASSOC_ROWEPAL",
    financeTenantId: "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    organizationId: "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    financialYearId: "6c1a5600-a469-48e2-8d1c-b81bce848851",
    liabilities: [
      {
        id: "gst_bridge_smoke_001",
        tenantId: "ASSOC_ROWEPAL",
        financeTenantId: "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
        organizationId: "forg_c02f73cbd3d1465a89ad50b7138bee9d",
        financialYearId: "6c1a5600-a469-48e2-8d1c-b81bce848851",
        countryCode: "IN",
        regime: "GST",
        adapterCode: "IN_GST",
        jurisdictionCode: null,
        liabilityCode: "IN_GST_NET_PAYABLE",
        liabilityName: "India GST Net Payable",
        periodFrom: "2026-07-01",
        periodTo: "2026-07-31",
        dueDate: "2026-08-20",
        status: "OPEN",
        totalTaxableAmount: 0,
        totalTaxAmount: 2000,
        totalInterestAmount: 0,
        totalPenaltyAmount: 0,
        totalFeeAmount: 0,
        totalAmount: 2000,
        allocatedAmount: 0,
        outstandingAmount: 2000,
        currencyCode: "INR",
        metadata: { source: "settlement-payment-bridge-smoke" },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: "smoke",
        updatedBy: "smoke",
      },
    ],
  });

  console.log(JSON.stringify(settlement, null, 2));

  // This smoke only proves settlement instruction generation.
  // Creating the payment voucher needs a real D1 DB binding from route/runtime.
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});