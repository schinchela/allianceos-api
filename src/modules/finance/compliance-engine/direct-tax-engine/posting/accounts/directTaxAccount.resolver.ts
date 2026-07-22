import type {
  DirectTaxAccountResolutionInput,
  DirectTaxResolvedAccount,
} from "./directTaxAccount.types";

function metadataString(
  metadata: Record<string, unknown> | undefined,
  key: string,
): string | null {
  const value = metadata?.[key];

  return typeof value === "string" &&
    value.trim().length > 0
    ? value.trim()
    : null;
}

export class DirectTaxAccountResolver {
  resolvePayableAccount(
    input: DirectTaxAccountResolutionInput,
  ): DirectTaxResolvedAccount {
    const metadataAccountId =
      metadataString(
        input.metadata,
        "directTaxPayableAccountId",
      ) ??
      metadataString(
        input.metadata,
        "tdsPayableLedgerCode",
      );

    const metadataAccountName =
      metadataString(
        input.metadata,
        "directTaxPayableAccountName",
      ) ??
      metadataString(
        input.metadata,
        "tdsPayableLedgerName",
      );

    if (metadataAccountId) {
      return {
        role:
          input.taxMechanism === "COLLECTION"
            ? "TCS_PAYABLE"
            : "TDS_PAYABLE",
        accountId: metadataAccountId,
        accountName:
          metadataAccountName ??
          (
            input.taxMechanism === "COLLECTION"
              ? "TCS Payable"
              : "TDS Payable"
          ),
        source: "METADATA",
        metadata: input.metadata,
      };
    }

    return {
      role:
        input.taxMechanism === "COLLECTION"
          ? "TCS_PAYABLE"
          : "TDS_PAYABLE",
      accountId:
        input.taxMechanism === "COLLECTION"
          ? "TCS_PAYABLE"
          : "TDS_PAYABLE",
      accountName:
        input.taxMechanism === "COLLECTION"
          ? "TCS Payable"
          : "TDS Payable",
      source: "DEFAULT",
      metadata: {
        reason:
          "No Direct Tax payable account mapping found. Default account used.",
        withholdingCode:
          input.withholdingCode,
        sectionReference:
          input.sectionReference,
        paymentNatureCode:
          input.paymentNatureCode,
      },
    };
  }
}