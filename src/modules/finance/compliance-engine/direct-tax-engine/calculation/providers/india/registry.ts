/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * registry.ts
 *
 * Package:
 * DTX-019
 */

import {
  IndiaDirectTaxCalculationProvider,
} from "./indiaDirectTaxCalculation.provider";

let provider: IndiaDirectTaxCalculationProvider | null =
  null;

export function getIndiaDirectTaxCalculationProvider(): IndiaDirectTaxCalculationProvider {
  if (!provider) {
    provider =
      new IndiaDirectTaxCalculationProvider();
  }

  return provider;
}

export function registerIndiaDirectTaxCalculationProvider(): void {
  getIndiaDirectTaxCalculationProvider();
}