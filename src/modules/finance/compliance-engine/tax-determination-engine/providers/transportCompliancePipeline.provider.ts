import { TransportComplianceService } from "../../transport-compliance-engine";

import type { TaxDeterminationContext } from "../entities";
import type { TaxPipelineProvider } from "./taxPipeline.provider";

export class TransportCompliancePipelineProvider
  implements TaxPipelineProvider
{
  readonly providerCode = "TRANSPORT_COMPLIANCE_PIPELINE_PROVIDER";
  readonly stageCode = "100_TRANSPORT_COMPLIANCE";

  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {
    const input = context.input;
    const valuation = context.stages.valuation!;
    const calculation = context.stages.calculation!;

    const service = new TransportComplianceService();

    const transportCompliance = await service.prepare({
      countryCode: input.context.countryCode,
      lawCode: input.context.lawCode,
      lawVersion: input.context.lawVersion,
      transactionDate: input.context.transactionDate,

      documentType: String(input.metadata?.documentType ?? "TAX_INVOICE"),
      documentNumber: String(input.metadata?.invoiceNumber ?? "DRAFT-INVOICE"),
      documentDate: String(
        input.metadata?.invoiceDate ?? input.context.transactionDate,
      ),

      taxableValue: valuation.taxableValue,
      totalTaxAmount: calculation.totalTaxAmount,
      totalDocumentValue: calculation.totalGrossAmount,

      sourceStateCode: input.sourceStateCode ?? null,
      destinationStateCode: input.destinationStateCode ?? null,

      supplierGstin: input.supplier?.taxRegistrationNumber ?? null,
      recipientGstin: input.recipient?.taxRegistrationNumber ?? null,

      transporterId: String(input.metadata?.transporterId ?? ""),
      transporterName: String(input.metadata?.transporterName ?? ""),
      vehicleNumber: String(input.metadata?.vehicleNumber ?? ""),
      transportMode: String(input.metadata?.transportMode ?? "ROAD"),
      distanceKm: Number(input.metadata?.distanceKm ?? 0),

      metadata: {
        source: "TAX_DETERMINATION_PIPELINE",
      },
    });

    return {
      ...context,
      stages: {
        ...context.stages,
        transportCompliance,
      },
    };
  }
}