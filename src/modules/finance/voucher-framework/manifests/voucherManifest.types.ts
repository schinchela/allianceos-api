/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * voucherManifest.types.ts
 *
 * Package:
 * FIN-VCH-001
 */

import type {
  FinanceEventDomain,
} from "../event-catalog";

export type VoucherPipelineMode =
  | "ENABLED"
  | "DISABLED"
  | "OPTIONAL"
  | "CONFIGURABLE";

export type FinanceVoucherCategory =
  | "ACCOUNTING"
  | "PURCHASE"
  | "SALES"
  | "BANKING"
  | "TREASURY"
  | "TAX"
  | "PAYROLL"
  | "ASSET"
  | "INVENTORY"
  | "MANUFACTURING"
  | "INVESTMENT"
  | "SYSTEM";

export interface VoucherPipelineConfig {
  decision: VoucherPipelineMode;
  obligation: VoucherPipelineMode;
  settlement: VoucherPipelineMode;
  execution: VoucherPipelineMode;
  directTax: VoucherPipelineMode;
  indirectTax: VoucherPipelineMode;
  posting: VoucherPipelineMode;
  ledger: VoucherPipelineMode;
  reporting: VoucherPipelineMode;
  inventory: VoucherPipelineMode;
}

export interface VoucherLifecycleConfig {
  createsObligation: boolean;
  settlesObligation: boolean;
  adjustsObligation: boolean;
  reversesObligation: boolean;
  createsExecution: boolean;
  createsPosting: boolean;
}

export interface FinanceVoucherManifest {
  eventCode: string;
  eventName: string;
  domain: FinanceEventDomain;
  category: FinanceVoucherCategory;

  voucherCode: string;
  voucherName: string;
  description?: string;

  pipelines: VoucherPipelineConfig;
  lifecycle: VoucherLifecycleConfig;

  enabled: boolean;
  metadata?: Record<string, unknown>;
}