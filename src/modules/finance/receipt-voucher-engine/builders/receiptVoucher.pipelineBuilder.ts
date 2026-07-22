import type {
  ReportingMappingResult,
} from "../../compliance-engine/reporting-mapping-engine";

import type {
  BusinessDecisionInput,
} from "../../decision-engine/entities";

import type {
  PostReceiptVoucherInput,
  ReceiptVoucher,
} from "../entities";


function resolveSettlementInstruction(
  treatment: PostReceiptVoucherInput["settlementTreatment"],
  settlements: PostReceiptVoucherInput["settlements"],
): {
  settlementType: "RECEIPT" | "ADVANCE";
  matchingStrategy:
    | "MANUAL"
    | "FIFO"
    | "DUE_DATE"
    | "REFERENCE_NUMBER";
} {
  const resolvedTreatment =
    treatment ??
    ((settlements ?? []).length > 0
      ? "MANUAL"
      : "AUTO_FIFO");

  switch (resolvedTreatment) {
    case "MANUAL":
      return {
        settlementType: "RECEIPT",
        matchingStrategy: "MANUAL",
      };

    case "AUTO_DUE_DATE":
      return {
        settlementType: "RECEIPT",
        matchingStrategy: "DUE_DATE",
      };

    case "AUTO_REFERENCE":
      return {
        settlementType: "RECEIPT",
        matchingStrategy: "REFERENCE_NUMBER",
      };

    case "ADVANCE":
      return {
        settlementType: "ADVANCE",
        matchingStrategy: "MANUAL",
      };

    case "AUTO_FIFO":
    default:
      return {
        settlementType: "RECEIPT",
        matchingStrategy: "FIFO",
      };
  }
}

export class ReceiptVoucherPipelineBuilder {
  buildDecision(
    voucher: ReceiptVoucher,
    input: PostReceiptVoucherInput,
  ): BusinessDecisionInput {
    return {
      organizationId: voucher.organizationId,
      financialYearId: voucher.financialYearId,
      eventType: "RECEIPT_VOUCHER_POSTED",
      sourceEngine: "receipt-voucher-engine",
      sourceDocumentType: "RECEIPT_VOUCHER",
      sourceDocumentId: voucher.id,
      partyId: voucher.payerPartyId ?? undefined,
      accountId: voucher.receiptAccountId,
      documentDate: input.postingDate || voucher.voucherDate,
      grossAmount: voucher.totalAmount,
      netAmount: voucher.totalAmount,
      metadata: {
        tenantId: voucher.tenantId,
        financeTenantId: voucher.financeTenantId,
        voucherNumber: voucher.voucherNumber,
        referenceNumber: voucher.referenceNumber,
        receiptMode: voucher.receiptMode,
        settlementTreatment:
          input.settlementTreatment ??
          ((input.settlements ?? []).length > 0
            ? "MANUAL"
            : "AUTO_FIFO"),
        settlements: input.settlements ?? [],
        lineCount: voucher.lines.length,
      },
    };
  }

  buildPostingRequest(
    voucher: ReceiptVoucher,
    input: PostReceiptVoucherInput,
    userId?: string | null,
  ) {
    return {
      tenantId: voucher.tenantId,
      financeTenantId: voucher.financeTenantId,
      organizationId: voucher.organizationId,

      sourceEngine: "FINANCE" as const,
      sourceType: "RECEIPT" as const,
      sourceId: voucher.id,

      postingDate: input.postingDate || voucher.voucherDate,
      financialYearId: voucher.financialYearId,
      accountingPeriodId: null,

      referenceNumber: voucher.referenceNumber,
      narration: input.narration || voucher.narration,
      userId: userId ?? null,

      lines: [
        {
          accountId: voucher.receiptAccountId,
          partyId: voucher.payerPartyId,
          debit: voucher.totalAmount,
          credit: 0,
          lineNarration: voucher.narration,
          sourceLineId: voucher.id,
          sequenceNumber: 1,
        },
        ...voucher.lines.map((line) => ({
          accountId: line.incomeAccountId,
          partyId: line.partyId,
          debit: 0,
          credit: line.amount,
          lineNarration: line.narration,
          sourceLineId: line.id,
          sequenceNumber: line.lineNumber + 1,
        })),
      ],
    };
  }

  buildSettlement(
    voucher: ReceiptVoucher,
    input: PostReceiptVoucherInput,
  ) {
    const instruction = resolveSettlementInstruction(
      input.settlementTreatment,
      input.settlements,
    );

    return {
      settlements:
        instruction.settlementType === "ADVANCE"
          ? []
          : input.settlements ?? [],

      settlementType: instruction.settlementType,
      matchingStrategy: instruction.matchingStrategy,

      organizationId: voucher.organizationId,
      financialYearId: voucher.financialYearId,

      ownerEngine: "receipt-voucher-engine",
      ownerDocumentType: "RECEIPT_VOUCHER",
      ownerDocumentId: voucher.id,

      sourceEngine: "receipt-voucher-engine",
      sourceDocumentType: "RECEIPT_VOUCHER",
      sourceDocumentId: voucher.id,

      settlementDate: input.postingDate || voucher.voucherDate,

      partyId: voucher.payerPartyId ?? null,
      accountId: voucher.receiptAccountId,

      currencyCode: "INR",
      exchangeRate: 1,

      grossAmount: voucher.totalAmount,

      remarks: input.narration || voucher.narration || undefined,

      metadata: {
        voucherNumber: voucher.voucherNumber,
        referenceNumber: voucher.referenceNumber,
        receiptMode: voucher.receiptMode,
        instrumentNumber: voucher.instrumentNumber,
        instrumentDate: voucher.instrumentDate,
        bankReferenceNumber: voucher.bankReferenceNumber,
        settlementTreatment:
          input.settlementTreatment ??
          ((input.settlements ?? []).length > 0
            ? "MANUAL"
            : "AUTO_FIFO"),
      },
    };
  }

  buildReportingMapping(
    voucher: ReceiptVoucher,
  ): ReportingMappingResult {
    return {
      mappingCode: "ACCOUNTING_RECEIPT_REPORTING_MAPPING",
      mappingName: "Accounting Receipt Reporting Mapping",
      countryCode: "IN",
      lawCode: "ALLIANCEOS_ACCOUNTING",
      lawVersion: "1",
      explanation:
        "Receipt voucher mapped to accounting receipts and payments reporting rows.",
      metadata: {
        sourceEngine: "receipt-voucher-engine",
        sourceDocumentType: "RECEIPT_VOUCHER",
        sourceDocumentId: voucher.id,
        receiptMode: voucher.receiptMode,
      },
      mappings: [
        {
          reportCode: "RECEIPTS_AND_PAYMENTS",
          reportName: "Receipts and Payments",
          scheduleCode: "RECEIPTS",
          scheduleName: "Receipts",
          bucketCode: voucher.receiptMode,
          bucketName: `${voucher.receiptMode} Receipts`,
          lineCode: "RECEIPT_VOUCHER",
          lineName: "Receipt Voucher",
          direction: "OTHER",
          amount: {
            taxableValue: 0,
            igstAmount: 0,
            cgstAmount: 0,
            sgstAmount: 0,
            utgstAmount: 0,
            cessAmount: 0,
            totalTaxAmount: 0,
            grossAmount: voucher.totalAmount,
          },
          legalReference: null,
          metadata: {
            voucherNumber: voucher.voucherNumber,
            referenceNumber: voucher.referenceNumber,
            receiptAccountId: voucher.receiptAccountId,
            payerPartyId: voucher.payerPartyId,
          },
        },
      ],
    };
  }

  buildReportingPosting(
    voucher: ReceiptVoucher,
    postingRequestId: string,
    userId?: string | null,
  ) {
    return {
      context: {
        tenantId: voucher.tenantId,
        financeTenantId: voucher.financeTenantId,
        organizationId: voucher.organizationId,
        financialYearId: voucher.financialYearId,
        userId: userId ?? null,
      },

      source: {
        postingRequestId,
        ledgerEntryId: null,
        sourceEngine: "receipt-voucher-engine",
        sourceDocumentType: "RECEIPT_VOUCHER",
        sourceDocumentId: voucher.id,
        sourceLineId: null,
        transactionDate: voucher.voucherDate,
        partyId: voucher.payerPartyId,
        partyType: "PAYER",
        partyRole: "PAYER",
      },

      mapping: this.buildReportingMapping(voucher),

      metadata: {
        voucherNumber: voucher.voucherNumber,
        referenceNumber: voucher.referenceNumber,
        receiptMode: voucher.receiptMode,
      },
    };
  }

  buildPipelinePayloads(
    voucher: ReceiptVoucher,
    input: PostReceiptVoucherInput,
    userId?: string | null,
  ) {
    return {
      decision: this.buildDecision(voucher, input),
      obligation: null,
      settlement: this.buildSettlement(voucher, input),

      execution: {
        sourceEngine: "receipt-voucher-engine",
        sourceDocumentType: "RECEIPT_VOUCHER",
        sourceDocumentId: voucher.id,
        receiptMode: voucher.receiptMode,
        receiptAccountId: voucher.receiptAccountId,
        amount: voucher.totalAmount,
      },

      directTax: null,
      indirectTax: null,

      posting: this.buildPostingRequest(
        voucher,
        input,
        userId,
      ),

      reporting: this.buildReportingMapping(voucher),
      ledger: null,
      inventory: null,
    };
  }
}