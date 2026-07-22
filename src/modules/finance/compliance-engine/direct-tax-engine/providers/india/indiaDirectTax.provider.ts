/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * indiaDirectTax.provider.ts
 *
 * Package:
 * DTX-047D
 */

import type {
  ComplianceCalculationInput,
} from "../../../entities";

import type {
  DirectTaxProvider,
  DirectTaxProviderContext,
  DirectTaxProviderInfo,
  DirectTaxResult,
} from "../../entities";

import {
  directTaxPipelineEngine,
} from "../../pipeline";

export class IndiaDirectTaxProvider
  implements DirectTaxProvider
{
  readonly info: DirectTaxProviderInfo = {
    providerCode: "INDIA_DIRECT_TAX_2025",
    providerName: "India Direct Tax Provider",
    countryCode: "IN",
    lawCode: "INDIA_DIRECT_TAX",
    lawVersion: "2025",
    effectiveFrom: "2025-04-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(
    input: ComplianceCalculationInput,
  ): boolean {
    return (
      input.context.countryCode === "IN" &&
      input.context.lawCode === "INDIA_DIRECT_TAX" &&
      input.context.lawVersion === "2025"
    );
  }

  async determine(
    input: ComplianceCalculationInput,
    context: DirectTaxProviderContext,
  ): Promise<DirectTaxResult> {
    return directTaxPipelineEngine.determine(
      input,
      this.info,
      context,
    );
  }
}