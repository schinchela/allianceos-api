import {
  ReportingPostingService,
} from "../../../../reporting-posting-engine";

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
} from "../../entities";

import type {
  FinancePipelineProvider,
} from "../financePipelineProvider.types";

type ReportingInputBuilder = (input: {
  postingRequestId: string;
  taxDetermination: unknown;
  reportingPayload: unknown;
}) => unknown;

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function enrichReportingInput(
  reportingInput: unknown,
  context: FinancePipelineExecutionContext,
): unknown {
  if (!isRecord(reportingInput)) {
    return reportingInput;
  }

  const existingMetadata =
    isRecord(reportingInput.metadata)
      ? reportingInput.metadata
      : {};

  const directTaxOutput =
    context.pipelineResults?.directTax?.output;

  return {
    ...reportingInput,
    metadata: {
      ...existingMetadata,
      directTax: directTaxOutput
        ? {
            determination:
              directTaxOutput.determination ?? null,
            pipelineResult:
              directTaxOutput.directTaxPipelineResult ?? null,
            certificates:
              directTaxOutput.certificates ?? [],
            withholding:
              directTaxOutput.withholding ?? [],
            collection:
              directTaxOutput.collection ?? [],
            challans:
              directTaxOutput.challans ?? [],
            returns:
              directTaxOutput.returns ?? [],
            metadata:
              directTaxOutput.metadata ?? {},
          }
        : null,
    },
  };
}

export class ReportingPipelineProvider
  implements FinancePipelineProvider
{
  readonly pipelineName = "reporting" as const;

  supports(): boolean {
    return true;
  }

  async execute(
    context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecutionResult> {
    const db =
      context.metadata?.db as D1Database | undefined;

    if (!db) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Reporting pipeline skipped because database context is missing.",
      };
    }

    const postingRequestId =
      context.pipelineResults?.posting?.output
        ?.postingRequestId as string | undefined;

    const taxDetermination =
      context.pipelineResults?.indirectTax?.output
        ?.determination;

    const reportingPayload =
      context.pipelinePayloads?.reporting;

    const buildReportingInput =
      context.metadata?.buildReportingInput as
        | ReportingInputBuilder
        | undefined;

    if (!postingRequestId) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Reporting pipeline skipped because posting request id is missing.",
      };
    }

    if (!taxDetermination && !reportingPayload) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Reporting pipeline skipped because neither tax determination nor reporting payload is available.",
      };
    }

    if (!buildReportingInput) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Reporting pipeline skipped because reporting input builder is missing.",
      };
    }

    const reportingInput =
      enrichReportingInput(
        buildReportingInput({
          postingRequestId,
          taxDetermination,
          reportingPayload,
        }),
        context,
      );

    const service =
      new ReportingPostingService(db);

    await service.post(reportingInput as Parameters<
      ReportingPostingService["post"]
    >[0]);

    return {
      pipelineName: this.pipelineName,
      executed: true,
      success: true,
      message:
        "Reporting pipeline executed.",
      output: {
        postingRequestId,
        directTax:
          context.pipelineResults?.directTax?.output ??
          null,
      },
    };
  }
}