import type {
  FinancePipelineExecution,
} from "../../../entities";

import type {
  FinancePipelineExecutionContext,
} from "../../entities";

import type {
  FinancePipelineObservabilitySnapshot,
  FinancePipelineTimingEntry,
} from "../entities";

import {
  bootstrapFinancePipelineObservabilityRegistry,
  financePipelineObservabilityRegistry,
} from "../registry";

function nowIso(): string {
  return new Date().toISOString();
}

function durationMs(
  startedAt: string,
  finishedAt: string,
): number {
  return Math.max(
    0,
    new Date(finishedAt).getTime() -
      new Date(startedAt).getTime(),
  );
}

function buildTimings(
  execution: FinancePipelineExecution,
): FinancePipelineTimingEntry[] {
  return execution.results.map((result) => {
    const metadata =
      result.metadata as
        | Record<string, unknown>
        | undefined;

    const startedAt =
      typeof metadata?.startedAt === "string"
        ? metadata.startedAt
        : nowIso();

    const finishedAt =
      typeof metadata?.finishedAt === "string"
        ? metadata.finishedAt
        : startedAt;

    return {
      pipelineName: result.pipelineName,
      startedAt,
      finishedAt,
      durationMs:
        typeof metadata?.durationMs === "number"
          ? metadata.durationMs
          : durationMs(startedAt, finishedAt),
      success: result.success,
      executed: result.executed,
      message: result.message,
    };
  });
}

function buildSnapshot(
  context: FinancePipelineExecutionContext,
  execution: FinancePipelineExecution,
): FinancePipelineObservabilitySnapshot {
  const timings = buildTimings(execution);

  const startedAt =
    timings[0]?.startedAt ?? nowIso();

  const finishedAt =
    timings[timings.length - 1]?.finishedAt ??
    startedAt;

  return {
    eventCode: context.eventCode,
    voucherCode: context.voucherCode ?? null,
    sourceModule: context.sourceModule ?? null,
    sourceDocumentId:
      context.sourceDocumentId ?? null,
    sourceDocumentNumber:
      context.sourceDocumentNumber ?? null,
    success: execution.success,
    startedAt,
    finishedAt,
    durationMs: durationMs(startedAt, finishedAt),
    timings,
    failedPipelines: execution.results
      .filter((result) => !result.success)
      .map((result) => result.pipelineName),
    skippedPipelines: execution.results
      .filter((result) => !result.executed)
      .map((result) => result.pipelineName),
    metadata: {
      resultCount: execution.results.length,
      directTax: {
        hasDetermination:
          Boolean(execution.directTaxDetermination),
        certificates:
          execution.directTaxCertificates?.length ?? 0,
        withholding:
          execution.directTaxWithholding?.length ?? 0,
        collection:
          execution.directTaxCollection?.length ?? 0,
        challans:
          execution.directTaxChallans?.length ?? 0,
        returns:
          execution.directTaxReturns?.length ?? 0,
      },
    },
  };
}

export class FinancePipelineObservabilityEngine {
  async record(
    context: FinancePipelineExecutionContext,
    execution: FinancePipelineExecution,
  ): Promise<void> {
    bootstrapFinancePipelineObservabilityRegistry();

    const snapshot =
      buildSnapshot(context, execution);

    const recorders =
      financePipelineObservabilityRegistry.resolve(context);

    for (const recorder of recorders) {
      await recorder.record(
        context,
        execution,
        snapshot,
      );
    }
  }
}

export const financePipelineObservabilityEngine =
  new FinancePipelineObservabilityEngine();