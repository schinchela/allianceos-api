/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * basicEligibility.strategy.ts
 *
 * Package:
 * DTX-037
 */

import type {
  IndiaDirectTaxWithholdingCode,
} from "../../providers/india/data";

import type {
  EligibilityResult,
} from "../eligibility.result";

import type {
  EligibilityStrategy,
} from "../eligibility.strategy";

import type {
  EligibilityContext,
} from "../eligibility.types";

export class BasicEligibilityStrategy
  implements EligibilityStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: EligibilityContext,
  ): EligibilityResult {

    // Tax mechanism (TDS vs TCS)

    if (
      legislation.taxMechanism !==
      context.taxDirection
    ) {
      return {
        status: "NOT_ELIGIBLE",
        eligible: false,
        reason:
          "Tax mechanism does not match legislative definition.",
        metadata: {
          expected:
            legislation.taxMechanism,
          actual:
            context.taxDirection,
        },
      };
    }

    // Residency

    if (
      legislation.residency !== "BOTH" &&
      context.residency &&
      legislation.residency !==
        context.residency
    ) {
      return {
        status: "NOT_ELIGIBLE",
        eligible: false,
        reason:
          "Residency requirement not satisfied.",
        metadata: {
          expected:
            legislation.residency,
          actual:
            context.residency,
        },
      };
    }

    // Payer type

    if (
      legislation.payerTypes.length > 0 &&
      context.payerType &&
      !legislation.payerTypes.includes(
        context.payerType,
      )
    ) {
      return {
        status: "NOT_ELIGIBLE",
        eligible: false,
        reason:
          "Payer type not eligible.",
        metadata: {
          expected:
            legislation.payerTypes,
          actual:
            context.payerType,
        },
      };
    }

    // Payee type

    if (
      legislation.payeeTypes.length > 0 &&
      !legislation.payeeTypes.includes(
        "ALL",
      ) &&
      context.payeeType &&
      !legislation.payeeTypes.includes(
        context.payeeType,
      )
    ) {
      return {
        status: "NOT_ELIGIBLE",
        eligible: false,
        reason:
          "Payee type not eligible.",
        metadata: {
          expected:
            legislation.payeeTypes,
          actual:
            context.payeeType,
        },
      };
    }

    return {
      status: "ELIGIBLE",
      eligible: true,
      reason:
        "Legislative eligibility conditions satisfied.",
      metadata: {
        packageCode:
          "DTX-037",
      },
    };
  }
}