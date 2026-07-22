/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * financePipeline.types.ts
 *
 * Package:
 * FIN-VCH-001A
 */

import type {
  FinanceVoucherManifest,
  VoucherPipelineConfig,
} from "../../manifests";

import type {
    FinancePipelinePayloads,
} from "./financePipelinePayloads.types";

export type FinancePipelineName =
  keyof VoucherPipelineConfig;

export type FinancePipelineExecutionMode = "PREVIEW" | "EXECUTE";

export interface FinancePipelineExecutionContext {
  eventCode: string;
  voucherCode?: string;

  executionMode: FinancePipelineExecutionMode;
  correlationId: string;
  idempotencyKey?: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string;

  manifest: FinanceVoucherManifest;

  sourceModule?: string;
  sourceDocumentId?: string;
  sourceDocumentNumber?: string;
  sourceDocumentDate?: string;

  pipelinePayloads?: FinancePipelinePayloads;

  pipelineResults?: Partial<
  Record<
    FinancePipelineName,
    FinancePipelineExecutionResult
  >
>;

  metadata?: Record<string, unknown>;
}

export interface FinancePipelineExecutionResult {
  pipelineName: FinancePipelineName;
  executed: boolean;
  success: boolean;
  message: string;
  output?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}