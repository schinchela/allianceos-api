/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * voucherCapability.types.ts
 *
 * Package:
 * FIN-VCH-001
 */

import type {
  FinanceVoucherManifest,
  VoucherPipelineMode,
} from "../manifests";

export interface VoucherCapabilityResolution {
  eventCode: string;

  voucherCode: string;

  manifest: FinanceVoucherManifest;

  pipelines: FinanceVoucherManifest["pipelines"];

  lifecycle: FinanceVoucherManifest["lifecycle"];

  isEnabled: boolean;
}

export interface VoucherPipelineCheck {
  pipelineName: keyof FinanceVoucherManifest["pipelines"];

  mode: VoucherPipelineMode;

  shouldRun: boolean;
}