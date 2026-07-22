import type {
  ComplianceCalculationInput,
} from "../../../entities";

import type {
  DirectTaxClassification,
} from "../../entities";

import {
  DirectTaxAccountResolver,
  DirectTaxPostingService,
  type DirectTaxPostingResult,
} from "../../posting";

import type {
  DirectTaxWithholdingComputationResult,
} from "../../withholding-engine";

function stringValue(
  value: unknown,
  fallback: string,
): string {
  return typeof value === "string" &&
    value.trim().length > 0
    ? value.trim()
    : fallback;
}
function requiredMetadataString(
  metadata: Record<string, unknown>,
  primaryKey: string,
  fallbackKey?: string,
): string {
  const primary = metadata[primaryKey];

  if (
    typeof primary === "string" &&
    primary.trim().length > 0
  ) {
    return primary.trim();
  }

  if (fallbackKey) {
    const fallback = metadata[fallbackKey];

    if (
      typeof fallback === "string" &&
      fallback.trim().length > 0
    ) {
      return fallback.trim();
    }
  }

  throw new Error(
    `${primaryKey} is required for Direct Tax posting. ` +
      "Resolve the account through the originating transaction " +
      "or Direct Tax Account Mapping before generating the posting instruction.",
  );
}


export function generateDirectTaxPostingInstruction(params: {
  input: ComplianceCalculationInput;
  classification: DirectTaxClassification;
  withholdingComputation:
    | DirectTaxWithholdingComputationResult
    | null;
  legislation: Record<string, unknown>;
}): DirectTaxPostingResult {
  const service =
    new DirectTaxPostingService();

  const accountResolver =
    new DirectTaxAccountResolver();

  const input = params.input;
  const metadata = input.metadata ?? {};
  const computation =
    params.withholdingComputation;

  const grossAmount =
    computation?.calculation.taxableAmount ??
    input.lines.reduce(
      (total, line) =>
        total + Number(line.taxableAmount ?? 0),
      0,
    );

  const taxAmount =
    computation?.calculation.roundedTaxAmount ?? 0;

  const payableAccount =
    accountResolver.resolvePayableAccount({
      tenantId: input.context.tenantId,
      financeTenantId: input.context.financeTenantId,
      organizationId: input.context.organizationId,
      taxMechanism:
        params.classification.taxMechanism,
      withholdingCode:
        params.classification.withholdingCode,
      sectionReference:
        stringValue(
          params.legislation.sectionReference,
          "UNKNOWN",
        ),
      paymentNatureCode:
        params.classification.paymentNatureCode,
      metadata,
    });

  return service.generate({
    applicable:
      Boolean(computation?.applicable) &&
      taxAmount > 0,

    voucherType:
      stringValue(
        metadata.sourceDocumentType,
        input.transactionType,
      ),

    sourceDocumentId:
      stringValue(
        metadata.sourceDocumentId,
        "UNKNOWN",
      ),

    grossAmount,

    taxAmount,

    expenseLedgerCode:
      requiredMetadataString(
        metadata,
        "expenseLedgerCode",
        "ledgerId",
      ),

    expenseLedgerName:
      requiredMetadataString(
        metadata,
        "expenseLedgerName",
        "ledgerName",
      ),

    partyLedgerCode:
      stringValue(
        metadata.partyLedgerCode,
        "SUNDRY_CREDITORS",
      ),

    partyLedgerName:
      stringValue(
        metadata.partyLedgerName,
        stringValue(
          metadata.partyName,
          "Vendor",
        ),
      ),

    tdsPayableLedgerCode:
      payableAccount.accountId,

    tdsPayableLedgerName:
      payableAccount.accountName,

    withholdingCode:
      params.classification.withholdingCode,

    sectionReference:
      stringValue(
        params.legislation.sectionReference,
        "UNKNOWN",
      ),

    paymentNatureCode:
      params.classification.paymentNatureCode,

    currencyCode:
      input.currencyCode ?? "INR",

    metadata: {
      ...metadata,
      withholdingComputation: computation,
      legislation: params.legislation,
      directTaxPayableAccount:
        payableAccount,
      source: "DTX-061_POSTING_INSTRUCTION",
    },
  });
}