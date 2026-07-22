import type {
  DirectTaxCertificateResolutionResult,
} from "../../certificate-engine";

import type {
  DirectTaxPanResult,
} from "../../pan-engine";

import type {
  DirectTaxRateResult,
} from "../../rate";

import type {
  DirectTaxEffectiveRateResult,
} from "../entities";

import {
  DirectTaxEffectiveRateEngine,
} from "../engine";

export interface ResolveDirectTaxEffectiveRateInput {
  rate: DirectTaxRateResult;

  pan: DirectTaxPanResult;

  certificate: DirectTaxCertificateResolutionResult;

  metadata?: Record<string, unknown>;
}

export class DirectTaxEffectiveRateService {
  private readonly engine =
    new DirectTaxEffectiveRateEngine();

  resolve(
    input: ResolveDirectTaxEffectiveRateInput,
  ): DirectTaxEffectiveRateResult {
    return this.engine.resolve(input);
  }
}