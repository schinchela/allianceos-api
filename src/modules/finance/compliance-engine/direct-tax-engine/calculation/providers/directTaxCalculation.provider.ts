/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxCalculation.provider.ts
 *
 * Package:
 * DTX-019
 */

import type {
  DirectTaxCalculationInput,
  DirectTaxCalculationResult,
} from "../entities";

export type {
  DirectTaxCalculationInput,
  DirectTaxCalculationResult,
};

export interface DirectTaxCalculationProviderInfo {
  providerCode: string;
  providerName: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  priority: number;
  enabled: boolean;
}

export interface DirectTaxCalculationProvider {
  readonly info: DirectTaxCalculationProviderInfo;

  supports(
    input: DirectTaxCalculationInput,
  ): boolean;

  calculate(
    input: DirectTaxCalculationInput,
  ): DirectTaxCalculationResult;
}