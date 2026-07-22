import {
  DirectTaxService,
} from "../../../../compliance-engine/direct-tax-engine";

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
} from "../../entities";

import type {
  FinancePipelineProvider,
} from "../financePipelineProvider.types";

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function buildDirectTaxInput(
  context: FinancePipelineExecutionContext,
): unknown {
  const input =
    context.pipelinePayloads?.directTax;

  if (!isRecord(input)) {
    return input;
  }

  const metadata =
    isRecord(input.metadata)
      ? input.metadata
      : {};

  return {
    ...input,
    metadata: {
      ...metadata,

      sourceEngine:
        metadata.sourceEngine ??
        context.sourceModule ??
        "voucher-framework",

      sourceDocumentType:
        metadata.sourceDocumentType ??
        context.voucherCode ??
        context.eventCode,

      sourceDocumentId:
        metadata.sourceDocumentId ??
        context.sourceDocumentId,

      sourceDocumentNumber:
        metadata.sourceDocumentNumber ??
        context.sourceDocumentNumber ??
        null,

      sourceDocumentDate:
        metadata.sourceDocumentDate ??
        context.sourceDocumentDate ??
        null,
    },
  };
}

export class DirectTaxPipelineProvider
  implements FinancePipelineProvider
{
  readonly pipelineName = "directTax" as const;

  supports(): boolean {
    return true;
  }

  async execute(
    context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecutionResult> {
    const db =
      context.metadata?.db as D1Database | undefined;

    const input =
      buildDirectTaxInput(context);

    if (!input) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: true,
        message:
          "Direct Tax pipeline skipped because no direct tax payload was supplied.",
        output: {
          skipped: true,
          reason: "NO_DIRECT_TAX_PAYLOAD",
        },
      };
    }

    const service =
      new DirectTaxService(db);

    const result =
      await service.determinePipeline(
        input as Parameters<
          DirectTaxService["determinePipeline"]
        >[0],
      );

    return {
      pipelineName: this.pipelineName,
      executed: true,
      success: true,
      message:
        "Direct Tax pipeline executed.",
      output: {
        determination:
          result.determination,

        directTaxPipelineResult:
          result,

        certificates:
          result.certificates,

        withholding:
          result.withholding,

        collection:
          result.collection,

        challans:
          result.challans,

        returns:
          result.returns,

        metadata:
          result.metadata,
      },
    };
  }
}