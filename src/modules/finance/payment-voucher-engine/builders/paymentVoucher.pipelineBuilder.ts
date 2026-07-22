import type {
  ReportingMappingResult,
} from "../../compliance-engine/reporting-mapping-engine";

import type {
  BusinessDecisionInput,
} from "../../decision-engine/entities";

import type {
  PaymentVoucher,
  PostPaymentVoucherInput,
} from "../entities";


function resolveSettlementInstruction(
  treatment: PostPaymentVoucherInput["settlementTreatment"],
  settlements: PostPaymentVoucherInput["settlements"],
): {
  settlementType: "PAYMENT" | "ADVANCE";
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
        settlementType: "PAYMENT",
        matchingStrategy: "MANUAL",
      };

    case "AUTO_DUE_DATE":
      return {
        settlementType: "PAYMENT",
        matchingStrategy: "DUE_DATE",
      };

    case "AUTO_REFERENCE":
      return {
        settlementType: "PAYMENT",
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
        settlementType: "PAYMENT",
        matchingStrategy: "FIFO",
      };
  }
}

export class PaymentVoucherPipelineBuilder {
  buildDecision(
    voucher: PaymentVoucher,
    input: PostPaymentVoucherInput,
  ): BusinessDecisionInput {
    return {
      organizationId: voucher.organizationId,
      financialYearId: voucher.financialYearId,
      eventType: "PAYMENT_VOUCHER_POSTED",
      sourceEngine: "payment-voucher-engine",
      sourceDocumentType: "PAYMENT_VOUCHER",
      sourceDocumentId: voucher.id,
      partyId: voucher.payeePartyId ?? undefined,
      accountId: voucher.paymentAccountId,
      documentDate: input.postingDate || voucher.voucherDate,
      grossAmount: voucher.totalAmount,
      netAmount: voucher.totalAmount,
      metadata: {
        tenantId: voucher.tenantId,
        financeTenantId: voucher.financeTenantId,
        voucherNumber: voucher.voucherNumber,
        referenceNumber: voucher.referenceNumber,
        paymentMode: voucher.paymentMode,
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
    voucher: PaymentVoucher,
    input: PostPaymentVoucherInput,
    userId?: string | null,
  ) {
    return {
      tenantId: voucher.tenantId,
      financeTenantId: voucher.financeTenantId,
      organizationId: voucher.organizationId,

      sourceEngine: "FINANCE" as const,
      sourceType: "PAYMENT" as const,
      sourceId: voucher.id,

      postingDate: input.postingDate || voucher.voucherDate,
      financialYearId: voucher.financialYearId,
      accountingPeriodId: null,

      referenceNumber: voucher.referenceNumber,
      narration: input.narration || voucher.narration,
      userId: userId ?? null,

      lines: [
        ...voucher.lines.map((line) => ({
          accountId: line.expenseAccountId,
          partyId: line.partyId,
          debit: line.amount,
          credit: 0,
          lineNarration: line.narration,
          sourceLineId: line.id,
          sequenceNumber: line.lineNumber,
        })),
        {
          accountId: voucher.paymentAccountId,
          partyId: voucher.payeePartyId,
          debit: 0,
          credit: voucher.totalAmount,
          lineNarration: voucher.narration,
          sourceLineId: voucher.id,
          sequenceNumber: voucher.lines.length + 1,
        },
      ],
    };
  }

  buildSettlement(
    voucher: PaymentVoucher,
    input: PostPaymentVoucherInput,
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

      ownerEngine: "payment-voucher-engine",
      ownerDocumentType: "PAYMENT_VOUCHER",
      ownerDocumentId: voucher.id,

      sourceEngine: "payment-voucher-engine",
      sourceDocumentType: "PAYMENT_VOUCHER",
      sourceDocumentId: voucher.id,

      settlementDate: input.postingDate || voucher.voucherDate,

      partyId: voucher.payeePartyId ?? null,
      accountId: voucher.paymentAccountId,

      currencyCode: "INR",
      exchangeRate: 1,

      grossAmount: voucher.totalAmount,

      remarks: input.narration || voucher.narration || undefined,

      metadata: {
        voucherNumber: voucher.voucherNumber,
        referenceNumber: voucher.referenceNumber,
        paymentMode: voucher.paymentMode,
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
    voucher: PaymentVoucher,
  ): ReportingMappingResult {
    return {
      mappingCode: "ACCOUNTING_PAYMENT_REPORTING_MAPPING",
      mappingName: "Accounting Payment Reporting Mapping",
      countryCode: "IN",
      lawCode: "ALLIANCEOS_ACCOUNTING",
      lawVersion: "1",
      explanation:
        "Payment voucher mapped to accounting receipts and payments reporting rows.",
      metadata: {
        sourceEngine: "payment-voucher-engine",
        sourceDocumentType: "PAYMENT_VOUCHER",
        sourceDocumentId: voucher.id,
        paymentMode: voucher.paymentMode,
      },
      mappings: [
        {
          reportCode: "RECEIPTS_AND_PAYMENTS",
          reportName: "Receipts and Payments",
          scheduleCode: "PAYMENTS",
          scheduleName: "Payments",
          bucketCode: voucher.paymentMode,
          bucketName: `${voucher.paymentMode} Payments`,
          lineCode: "PAYMENT_VOUCHER",
          lineName: "Payment Voucher",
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
            paymentAccountId: voucher.paymentAccountId,
            payeePartyId: voucher.payeePartyId,
          },
        },
      ],
    };
  }

  buildReportingPosting(
    voucher: PaymentVoucher,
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
        sourceEngine: "payment-voucher-engine",
        sourceDocumentType: "PAYMENT_VOUCHER",
        sourceDocumentId: voucher.id,
        sourceLineId: null,
        transactionDate: voucher.voucherDate,
        partyId: voucher.payeePartyId,
        partyType: "PAYEE",
        partyRole: "PAYEE",
      },

      mapping: this.buildReportingMapping(voucher),

      metadata: {
        voucherNumber: voucher.voucherNumber,
        referenceNumber: voucher.referenceNumber,
        paymentMode: voucher.paymentMode,
      },
    };
  }

  buildPipelinePayloads(
    voucher: PaymentVoucher,
    input: PostPaymentVoucherInput,
    userId?: string | null,
  ) {
    return {
      decision: this.buildDecision(voucher, input),

      obligation: null,

      settlement: this.buildSettlement(voucher, input),

      execution: {
        sourceEngine: "payment-voucher-engine",
        sourceDocumentType: "PAYMENT_VOUCHER",
        sourceDocumentId: voucher.id,
        paymentMode: voucher.paymentMode,
        paymentAccountId: voucher.paymentAccountId,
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