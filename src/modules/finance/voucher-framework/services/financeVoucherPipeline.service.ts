/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * financeVoucherPipeline.service.ts
 *
 * Package:
 * FIN-VCH-003B
 */

import {
  findFinanceVoucherManifest,
} from "../manifests";

import {
  bootstrapFinancePipelineRegistry,
  financePipelineEngine,
} from "../pipeline";

import type {
  FinancePipelineExecution,
} from "../entities";

import type {
  FinancePipelineExecutionContext,
} from "../pipeline";

export interface ExecuteFinanceVoucherPipelineInput {
  eventCode: string;
  voucherCode?: string;
  executionMode?: "PREVIEW" | "EXECUTE";
  correlationId?: string;
  idempotencyKey?: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string;

  sourceModule?: string;
  sourceDocumentId?: string;
  sourceDocumentNumber?: string;
  sourceDocumentDate?: string;

  pipelinePayloads?: FinancePipelineExecutionContext["pipelinePayloads"];

  metadata?: Record<string, unknown>;
}

export class FinanceVoucherPipelineService {
  async execute(
    input: ExecuteFinanceVoucherPipelineInput,
  ): Promise<FinancePipelineExecution> {
    bootstrapFinancePipelineRegistry();

    const manifest =
      findFinanceVoucherManifest(input.eventCode);

    if (!manifest) {
      return {
        success: false,
        results: [
          {
            pipelineName: "decision",
            executed: false,
            success: false,
            message:
              `No Finance voucher manifest found for '${input.eventCode}'.`,
          },
        ],
        pipelineResults: {},
      };
    }

    if (!manifest.enabled) {
      return {
        success: false,
        results: [
          {
            pipelineName: "decision",
            executed: false,
            success: false,
            message:
              `Finance voucher manifest '${manifest.eventCode}' is disabled.`,
          },
        ],
        pipelineResults: {},
      };
    }

    const context: FinancePipelineExecutionContext = {
      eventCode: manifest.eventCode,
      executionMode: input.executionMode ?? "EXECUTE",
      correlationId: input.correlationId ?? crypto.randomUUID(),
      idempotencyKey: input.idempotencyKey,
      voucherCode: input.voucherCode ?? manifest.voucherCode,

      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,

      manifest,

      sourceModule: input.sourceModule,
      sourceDocumentId: input.sourceDocumentId,
      sourceDocumentNumber: input.sourceDocumentNumber,
      sourceDocumentDate: input.sourceDocumentDate,

      pipelinePayloads: input.pipelinePayloads,

      metadata: input.metadata,
    };

    return financePipelineEngine.execute(context);
  }
}

export const financeVoucherPipelineService =
  new FinanceVoucherPipelineService();