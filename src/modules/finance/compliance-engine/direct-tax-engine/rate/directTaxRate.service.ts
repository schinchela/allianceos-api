/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxRate.service.ts
 *
 * Package:
 * DTX-018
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
} from "./entities";

import {
  registerIndiaDirectTaxRateProvider,
  getIndiaDirectTaxRateProvider,
} from "./providers";

import {
  directTaxRateRegistry,
} from "./registry";

export class DirectTaxRateService {
  constructor() {
    registerIndiaDirectTaxRateProvider();

    const provider =
      getIndiaDirectTaxRateProvider();

    if (
      !directTaxRateRegistry
        .list()
        .some(
          (registered) =>
            registered.info.providerCode ===
            provider.info.providerCode,
        )
    ) {
      directTaxRateRegistry.register(
        provider,
      );
    }
  }

  determine(
    input: ComplianceCalculationInput,
    classification?: DirectTaxClassification,
    threshold?: DirectTaxThresholdResult,
  ): DirectTaxRateResult {
    const provider =
      directTaxRateRegistry.resolve({
        input,
        classification,
        threshold,
      });

    return provider.determine({
      input,
      classification,
      threshold,
    });
  }

  listProviders() {
    return directTaxRateRegistry
      .list()
      .map((provider) => provider.info);
  }
}