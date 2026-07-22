/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * indiaDirectTaxMapping.provider.ts
 *
 * Package:
 * DTX-047B
 */

import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import type {
  DirectTaxProviderContext,
} from "../../../entities";

import {
  D1DirectTaxMappingRepository,
  DirectTaxMappingService,
} from "../..";

function metadataString(
  input: ComplianceCalculationInput,
  key: string,
): string | undefined {
  const value = input.metadata?.[key];

  return typeof value === "string"
    ? value
    : undefined;
}

function metadataNumber(
  input: ComplianceCalculationInput,
  key: string,
): number | undefined {
  const value = input.metadata?.[key];

  return typeof value === "number"
    ? value
    : undefined;
}

function transactionAmount(
  input: ComplianceCalculationInput,
): number {
  return input.lines.reduce(
    (total, line) =>
      total + line.taxableAmount,
    0,
  );
}

export class IndiaDirectTaxMappingProvider {
  
  canMap(
    input: ComplianceCalculationInput,
  ): boolean {
    return (
      input.context.countryCode === "IN" &&
      input.context.lawCode === "INDIA_DIRECT_TAX" &&
      input.context.lawVersion === "2025"
    );
  }

  async map(
  input: ComplianceCalculationInput,
  context: DirectTaxProviderContext,
): Promise<ComplianceCalculationInput> {
  if (!context.db) {
    return input;
  }
    const hasExplicitMapping =
      Boolean(
        metadataString(
          input,
          "paymentNatureCode",
        ),
      ) &&
      Boolean(
        metadataString(
          input,
          "withholdingCode",
        ),
      );

    if (hasExplicitMapping) {
      return input;
    }

    const service =
      new DirectTaxMappingService(
        new D1DirectTaxMappingRepository(
          context.db,
        ),
      );

    const mappingResult =
      await service.evaluate({
        tenantId:
          input.context.tenantId,
        financeTenantId:
          input.context.financeTenantId,
        organizationId:
          input.context.organizationId,

        transactionDate:
          input.context.transactionDate,
        transactionType:
          input.transactionType,
        taxDirection:
          input.taxDirection === "WITHHOLDING" ||
          input.taxDirection === "COLLECTION"
            ? input.taxDirection
            : undefined,

        ledgerId:
          metadataString(input, "ledgerId"),
        ledgerName:
          metadataString(input, "ledgerName"),
        ledgerGroupId:
          metadataString(input, "ledgerGroupId"),
        ledgerGroupName:
          metadataString(input, "ledgerGroupName"),

        vendorId:
          metadataString(input, "vendorId"),
        vendorName:
          metadataString(input, "vendorName"),
        customerId:
          metadataString(input, "customerId"),
        customerName:
          metadataString(input, "customerName"),

        partyId:
          metadataString(input, "partyId"),
        partyName:
          metadataString(input, "partyName"),

        expenseHead:
          metadataString(input, "expenseHead"),

        inventoryGroupId:
          metadataString(input, "inventoryGroupId"),
        inventoryGroupName:
          metadataString(input, "inventoryGroupName"),

        gstTaxability:
          metadataString(input, "gstTaxability"),
        gstHsn:
          metadataString(input, "gstHsn"),
        gstSac:
          metadataString(input, "gstSac"),

        pan:
          metadataString(input, "pan"),
        panStatus:
          metadataString(input, "panStatus"),
        panCategory:
          metadataString(input, "panCategory"),

        residency:
          metadataString(input, "residency"),

        narration:
          metadataString(input, "narration"),

        amount:
          metadataNumber(input, "amount") ??
          transactionAmount(input),

        metadata:
          input.metadata,
      });

    if (!mappingResult.matched) {
      return {
        ...input,
        metadata: {
          ...(input.metadata ?? {}),
          directTaxMappingResult:
            mappingResult,
        },
      };
    }

    return {
      ...input,
      taxDirection:
        mappingResult.taxDirection === "WITHHOLDING" ||
        mappingResult.taxDirection === "COLLECTION"
          ? mappingResult.taxDirection
          : input.taxDirection,
      metadata: {
        ...(input.metadata ?? {}),
        paymentNatureCode:
          mappingResult.paymentNatureCode,
        withholdingCode:
          mappingResult.withholdingCode,
        directTaxCategory:
          mappingResult.category,
        directTaxMappingResult:
          mappingResult,
      },
    };
  }
}