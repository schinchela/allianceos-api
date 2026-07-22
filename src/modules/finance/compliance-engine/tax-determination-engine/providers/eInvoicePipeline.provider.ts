import { EInvoiceService } from "../../e-invoice-engine";

import type { TaxDeterminationContext } from "../entities";
import type { TaxPipelineProvider } from "./taxPipeline.provider";

export class EInvoicePipelineProvider implements TaxPipelineProvider {
  readonly providerCode = "E_INVOICE_PIPELINE_PROVIDER";
  readonly stageCode = "090_E_INVOICE";

  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {
    const input = context.input;
    const valuation = context.stages.valuation!;
    const calculation = context.stages.calculation!;
    const reporting = context.stages.reporting!;

    const service = new EInvoiceService();

    const eInvoice = await service.prepare({
      countryCode: input.context.countryCode,
      lawCode: input.context.lawCode,
      lawVersion: input.context.lawVersion,
      transactionDate: input.context.transactionDate,

      invoiceNumber:
        typeof input.metadata
          ?.invoiceNumber ===
          "string"
          ? input.metadata
              .invoiceNumber
          : "",
      invoiceDate:
        typeof input.metadata
          ?.invoiceDate ===
          "string"
          ? input.metadata
              .invoiceDate
          : input.context
              .transactionDate,

      supplierGstin: String(input.supplier?.taxRegistrationNumber ?? ""),
      recipientGstin: input.recipient?.taxRegistrationNumber ?? null,

      documentType: String(input.metadata?.documentType ?? "TAX_INVOICE"),

      taxableValue: valuation.taxableValue,
      totalTaxAmount: calculation.totalTaxAmount,
      totalInvoiceValue: calculation.totalGrossAmount,

      reportingCode: reporting.mappings[0]?.reportCode ?? null,

      metadata: {
        source: "TAX_DETERMINATION_PIPELINE",
      },
    });

    return {
      ...context,
      stages: {
        ...context.stages,
        eInvoice,
      },
    };
  }
}