/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * registry.ts
 *
 * Package:
 * DTX-001
 */

import type {
  ComplianceCalculationInput,
} from "../../../entities";

import { IndiaDirectTaxProvider } from "./indiaDirectTax.provider";

const rulesProvider = new IndiaDirectTaxProvider();

/**
 * Returns the ordered list of providers available for
 * the India Direct Tax package.
 *
 * Additional providers (new Acts, Finance Acts,
 * notifications, sandbox providers, etc.) can simply
 * be added to this array later.
 */
export function getProviders() {
  return [rulesProvider];
}

/**
 * Resolves the highest priority provider capable of
 * handling the supplied compliance calculation input.
 */
export function resolveProvider(
  input: ComplianceCalculationInput,
): IndiaDirectTaxProvider {
  const provider = getProviders()
    .filter((candidate) => candidate.info.enabled)
    .filter(
      (candidate) =>
        candidate.info.effectiveFrom <=
        input.context.transactionDate,
    )
    .filter(
      (candidate) =>
        !candidate.info.effectiveTo ||
        candidate.info.effectiveTo >=
          input.context.transactionDate,
    )
    .filter((candidate) => candidate.supports(input))
    .sort(
      (left, right) =>
        right.info.priority -
        left.info.priority,
    )[0];

  if (!provider) {
    throw new Error(
      "No India Direct Tax provider found.",
    );
  }

  return provider;
}