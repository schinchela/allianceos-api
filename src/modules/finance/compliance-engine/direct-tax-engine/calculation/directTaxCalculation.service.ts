/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxCalculation.service.ts
 *
 * Package:
 * DTX-019
 */

import type {
  ComplianceCalculationInput,
} from "../../entities";

import type {
  DirectTaxClassification,
  DirectTaxThresholdResult,
} from "../entities";

import type {
  DirectTaxRateResult,
} from "../rate";

import type {
  DirectTaxCalculationResult,
} from "./entities";

import {
  registerIndiaDirectTaxCalculationProvider,
  getIndiaDirectTaxCalculationProvider,
} from "./providers";

import {
  directTaxCalculationRegistry,
} from "./registry";

export class DirectTaxCalculationService {
  constructor() {
    registerIndiaDirectTaxCalculationProvider();

    const provider =
      getIndiaDirectTaxCalculationProvider();

    if (
      !directTaxCalculationRegistry
        .list()
        .some(
          (registered) =>
            registered.info.providerCode ===
            provider.info.providerCode,
        )
    ) {
      directTaxCalculationRegistry.register(
        provider,
      );
    }
  }

  calculate(
    input: ComplianceCalculationInput,
    classification?: DirectTaxClassification,
    threshold?: DirectTaxThresholdResult,
    rate?: DirectTaxRateResult,
  ): DirectTaxCalculationResult {
    const provider =
      directTaxCalculationRegistry.resolve({
        input,
        classification,
        threshold,
        rate,
      });

    return provider.calculate({
      input,
      classification,
      threshold,
      rate,
    });
  }

  listProviders() {
    return directTaxCalculationRegistry
      .list()
      .map((provider) => provider.info);
  }
}