/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * registry.ts
 *
 * Package:
 * DTX-013
 */

import {
  IndiaDirectTaxThresholdProvider,
} from "./indiaDirectTaxThreshold.provider";

let provider: IndiaDirectTaxThresholdProvider | null =
  null;

export function getIndiaDirectTaxThresholdProvider(): IndiaDirectTaxThresholdProvider {
  if (!provider) {
    provider =
      new IndiaDirectTaxThresholdProvider();
  }

  return provider;
}

export function registerIndiaDirectTaxThresholdProvider(): void {
  getIndiaDirectTaxThresholdProvider();
}