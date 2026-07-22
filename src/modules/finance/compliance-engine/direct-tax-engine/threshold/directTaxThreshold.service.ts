/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxThreshold.service.ts
 *
 * Package:
 * DTX-013
 */

import type {
  ComplianceCalculationInput,
} from "../../entities";

import type {
  DirectTaxClassification,
  DirectTaxThresholdResult,
} from "../entities";

import {
  registerIndiaDirectTaxThresholdProvider,
  getIndiaDirectTaxThresholdProvider,
} from "./providers";

import {
  directTaxThresholdRegistry,
} from "./registry";

export class DirectTaxThresholdService {
  constructor() {
    registerIndiaDirectTaxThresholdProvider();

    const provider =
      getIndiaDirectTaxThresholdProvider();

    if (
      !directTaxThresholdRegistry
        .list()
        .some(
          (registered) =>
            registered.info.providerCode ===
            provider.info.providerCode,
        )
    ) {
      directTaxThresholdRegistry.register(
        provider,
      );
    }
  }

  evaluate(
    input: ComplianceCalculationInput,
    classification?: DirectTaxClassification,
  ): DirectTaxThresholdResult {
    const provider =
      directTaxThresholdRegistry.resolve({
        input,
        classification,
      });

    return provider.evaluate({
      input,
      classification,
    });
  }

  listProviders() {
    return directTaxThresholdRegistry
      .list()
      .map((provider) => provider.info);
  }
}