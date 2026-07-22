/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTax.provider.ts
 *
 * Package:
 * DTX-001
 */

import type {
  ComplianceCalculationInput,
} from "../../entities";

import type {
  DirectTaxProvider,
  DirectTaxProviderInfo,
  DirectTaxResult,
} from "../entities";

/**
 * Base contract for all Direct Tax providers.
 *
 * Providers are responsible for:
 *  - determining applicability
 *  - orchestrating rule execution
 *  - producing a DirectTaxResult
 *
 * Providers MUST NOT:
 *  - post accounting entries
 *  - calculate ledger impact
 *  - write reporting rows
 *  - persist transactions
 */
export interface DirectTaxEngineProvider
  extends DirectTaxProvider {}

export type {
  DirectTaxProvider,
  DirectTaxProviderInfo,
  DirectTaxResult,
  ComplianceCalculationInput,
};