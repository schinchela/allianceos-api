/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * indiaDirectTaxLegislativeResolver.ts
 *
 * Package:
 * DTX-030
 */

import type {
  DirectTaxMechanism,
  DirectTaxPaymentNatureCode,
} from "../../../entities";

import {
  findIndiaDirectTaxWithholdingCodeByCode,
  findIndiaDirectTaxWithholdingCodesByPaymentNature,
  type IndiaDirectTaxWithholdingCode,
} from "../data";

export interface ResolveLegislativeDefinitionOptions {
  withholdingCode?: string;
  paymentNatureCode?: DirectTaxPaymentNatureCode;
  taxMechanism?: DirectTaxMechanism;
  residency?: "RESIDENT" | "NON_RESIDENT" | "BOTH";
}

export class IndiaDirectTaxLegislativeResolver {
  resolve(
    options: ResolveLegislativeDefinitionOptions,
  ): IndiaDirectTaxWithholdingCode {
    if (options.withholdingCode) {
      const result =
        findIndiaDirectTaxWithholdingCodeByCode(
          options.withholdingCode,
        );

      if (result) {
        return result;
      }
    }

    if (options.paymentNatureCode) {
      let results =
        findIndiaDirectTaxWithholdingCodesByPaymentNature(
          options.paymentNatureCode,
        );

      if (options.taxMechanism) {
        results = results.filter(
          (item) =>
            item.taxMechanism ===
            options.taxMechanism,
        );
      }

      if (options.residency) {
        results = results.filter(
          (item) =>
            item.residency === options.residency ||
            item.residency === "BOTH",
        );
      }

      if (results.length === 1) {
        return results[0];
      }

      if (results.length > 1) {
        return results.sort(
          (left, right) =>
            left.serialNumber -
            right.serialNumber,
        )[0];
      }
    }

    throw new Error(
      "Unable to resolve India Direct Tax legislative definition.",
    );
  }
}

export const indiaDirectTaxLegislativeResolver =
  new IndiaDirectTaxLegislativeResolver();