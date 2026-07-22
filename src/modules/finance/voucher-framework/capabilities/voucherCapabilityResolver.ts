/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * voucherCapabilityResolver.ts
 *
 * Package:
 * FIN-VCH-001
 */

import {
  findFinanceVoucherManifest,
} from "../manifests";

import type {
  FinanceVoucherManifest,
  VoucherPipelineMode,
} from "../manifests";

import type {
  VoucherCapabilityResolution,
  VoucherPipelineCheck,
} from "./voucherCapability.types";

function shouldRunPipeline(
  mode: VoucherPipelineMode,
): boolean {
  return mode === "ENABLED";
}

export function resolveVoucherCapabilities(
  eventOrVoucherCode: string,
): VoucherCapabilityResolution | null {
  const manifest =
    findFinanceVoucherManifest(eventOrVoucherCode);

  if (!manifest) {
    return null;
  }

  return {
    eventCode: manifest.eventCode,
    voucherCode: manifest.voucherCode,
    manifest,
    pipelines: manifest.pipelines,
    lifecycle: manifest.lifecycle,
    isEnabled: manifest.enabled,
  };
}

export function checkVoucherPipeline(
  eventOrVoucherCode: string,
  pipelineName: keyof FinanceVoucherManifest["pipelines"],
): VoucherPipelineCheck | null {
  const resolution =
    resolveVoucherCapabilities(eventOrVoucherCode);

  if (!resolution) {
    return null;
  }

  const mode =
    resolution.pipelines[pipelineName];

  return {
    pipelineName,
    mode,
    shouldRun:
      shouldRunPipeline(mode),
  };
}