/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * registry.ts
 *
 * Package:
 * DTX-018
 */

import {
  IndiaDirectTaxRateProvider,
} from "./indiaDirectTaxRate.provider";

let provider: IndiaDirectTaxRateProvider | null =
  null;

export function getIndiaDirectTaxRateProvider(): IndiaDirectTaxRateProvider {
  if (!provider) {
    provider =
      new IndiaDirectTaxRateProvider();
  }

  return provider;
}

export function registerIndiaDirectTaxRateProvider(): void {
  getIndiaDirectTaxRateProvider();
}