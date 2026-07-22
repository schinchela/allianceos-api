/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * financeVoucherExecutionResult.types.ts
 *
 * Package:
 * DTX-046D
 */

import type {
  FinancePipelineExecution,
} from "./financePipelineExecution.types";

export interface FinanceVoucherExecutionResult<TDocument> {
  document: TDocument;

  decision?: unknown;

  frameworkExecution?: FinancePipelineExecution;

  directTaxDetermination?: unknown;

  directTaxPipelineResult?: unknown;

  directTaxCertificates?: unknown[];

  directTaxWithholding?: unknown[];

  directTaxCollection?: unknown[];

  directTaxChallans?: unknown[];

  directTaxReturns?: unknown[];

  metadata?: Record<string, unknown>;
}