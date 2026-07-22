/**
 * AllianceOS Finance
 * Voucher Framework / Finance Processing Framework
 *
 * File:
 * financePipeline.engine.ts
 *
 * Package:
 * VF-010D
 */

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
  FinancePipelineName,
} from "../entities";

import type {
  FinancePipelineExecution,
} from "../../entities";

import type {
  FinancePipelineExecutionStage,
} from "../lifecycle";

import {
  financePipelineEventEngine,
} from "../events";

import {
  financePipelineLifecycleEngine,
} from "../lifecycle";

import {
  financePipelineObservabilityEngine,
} from "../observability";

import {
  financePipelineRegistry,
} from "../registry";

const PIPELINE_ORDER: FinancePipelineName[] = [
  "decision",
  "obligation",
  "settlement",
  "execution",
  "directTax",
  "indirectTax",
  "posting",
  "ledger",
  "reporting",
  "inventory",
];

const PIPELINE_STAGE_MAP: Record<
  FinancePipelineName,
  FinancePipelineExecutionStage
> = {
  decision: "DECISION",
  obligation: "OBLIGATION",
  settlement: "SETTLEMENT",
  execution: "EXECUTION",
  directTax: "DIRECT_TAX",
  indirectTax: "INDIRECT_TAX",
  posting: "POSTING",
  ledger: "LEDGER",
  reporting: "REPORTING",
  inventory: "PIPELINE",
};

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

function withTiming(
  result: FinancePipelineExecutionResult,
  startedAt: string,
  finishedAt: string,
): FinancePipelineExecutionResult {
  return {
    ...result,
    metadata: {
      ...(result.metadata ?? {}),
      startedAt,
      finishedAt,
      durationMs:
        durationMs(startedAt, finishedAt),
    },
  };
}

function shouldExecute(
  context: FinancePipelineExecutionContext,
  pipelineName: FinancePipelineName,
): boolean {
  if (
    context.executionMode === "PREVIEW" &&
    ["settlement", "execution", "posting", "ledger", "reporting", "inventory"].includes(pipelineName)
  ) {
    return false;
  }

  const mode =
    context.manifest.pipelines[pipelineName];

  if (mode === "ENABLED") {
    return true;
  }

  if (mode !== "CONFIGURABLE") {
    return false;
  }

  return Boolean(
    context.pipelinePayloads?.[pipelineName],
  );
}

function asArray(
  value: unknown,
): unknown[] | undefined {
  return Array.isArray(value)
    ? value
    : undefined;
}

function buildDirectTaxExecutionSurface(
  pipelineResults: Partial<
    Record<
      FinancePipelineName,
      FinancePipelineExecutionResult
    >
  >,
): Partial<FinancePipelineExecution> {
  const output =
    pipelineResults.directTax?.output;

  if (!output) {
    return {};
  }

  return {
    directTaxDetermination:
      output.determination,

    directTaxPipelineResult:
      output.directTaxPipelineResult,

    directTaxCertificates:
      asArray(output.certificates),

    directTaxWithholding:
      asArray(output.withholding),

    directTaxCollection:
      asArray(output.collection),

    directTaxChallans:
      asArray(output.challans),

    directTaxReturns:
      asArray(output.returns),
  };
}

function buildExecution(
  results: FinancePipelineExecutionResult[],
  pipelineResults: Partial<
    Record<
      FinancePipelineName,
      FinancePipelineExecutionResult
    >
  >,
): FinancePipelineExecution {
  return {
    success:
      results.every((result) => result.success),

    results,

    pipelineResults,

    ...buildDirectTaxExecutionSurface(
      pipelineResults,
    ),
  };
}

async function dispatchLifecycle(
  params: {
    phase: "AFTER" | "FAILURE";
    stage: FinancePipelineExecutionStage;
    context: FinancePipelineExecutionContext;
    results: FinancePipelineExecutionResult[];
  },
): Promise<void> {
  const execution =
    buildExecution(
      params.results,
      params.context.pipelineResults ?? {},
    );

  await financePipelineLifecycleEngine.run({
    phase: params.phase,
    stage: params.stage,
    context: params.context,
    execution,
  });
}

export class FinancePipelineEngine {
  async execute(
    context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecution> {
    const results: FinancePipelineExecutionResult[] = [];

    context.pipelineResults =
      context.pipelineResults ?? {};

    for (const pipelineName of PIPELINE_ORDER) {
      if (!shouldExecute(context, pipelineName)) {
        continue;
      }

      const startedAt = nowIso();

      const provider =
        financePipelineRegistry.resolve(
          pipelineName,
          context,
        );

      if (!provider) {
        const finishedAt = nowIso();

        const result =
          withTiming(
            {
              pipelineName,
              executed: false,
              success: false,
              message:
                `No provider registered for pipeline '${pipelineName}'.`,
            },
            startedAt,
            finishedAt,
          );

        results.push(result);
        context.pipelineResults[pipelineName] =
          result;

        await dispatchLifecycle({
          phase: "FAILURE",
          stage:
            PIPELINE_STAGE_MAP[pipelineName],
          context,
          results,
        });

        break;
      }

      const rawResult =
        await provider.execute(context);

      const finishedAt = nowIso();

      const result =
        withTiming(
          rawResult,
          startedAt,
          finishedAt,
        );

      results.push(result);

      context.pipelineResults[pipelineName] =
        result;

      await dispatchLifecycle({
        phase: result.success
          ? "AFTER"
          : "FAILURE",
        stage:
          PIPELINE_STAGE_MAP[pipelineName],
        context,
        results,
      });

      if (!result.success) {
        break;
      }
    }

    const execution = {
      ...buildExecution(
        results,
        context.pipelineResults ?? {},
      ),
      executionMode: context.executionMode,
      correlationId: context.correlationId,
      idempotencyKey: context.idempotencyKey,
    };

    if (execution.success) {
      await financePipelineLifecycleEngine.run({
        phase: "AFTER",
        stage: "PIPELINE",
        context,
        execution,
      });
    } else {
      await financePipelineLifecycleEngine.run({
        phase: "FAILURE",
        stage: "PIPELINE",
        context,
        execution,
      });
    }

    await financePipelineEventEngine.publish(
      context,
      execution,
    );

    await financePipelineObservabilityEngine.record(
      context,
      execution,
    );

    return execution;
  }
}

export const financePipelineEngine =
  new FinancePipelineEngine();