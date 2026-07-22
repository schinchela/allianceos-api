import type {
  ReportingMappingResult,
} from "../../compliance-engine/reporting-mapping-engine";

import type {
  BusinessDecisionInput,
} from "../../decision-engine/entities";

import type {
  ContraVoucher,
  PostContraVoucherInput,
} from "../entities";

export class ContraVoucherPipelineBuilder {
  buildDecision(
    voucher: ContraVoucher,
    input: PostContraVoucherInput,
  ): BusinessDecisionInput {
    return {
      organizationId: voucher.organizationId,
      financialYearId: voucher.financialYearId,
      eventType: "CONTRA_VOUCHER_POSTED",
      sourceEngine: "contra-voucher-engine",
      sourceDocumentType: "CONTRA_VOUCHER",
      sourceDocumentId: voucher.id,
      documentDate: input.postingDate || voucher.voucherDate,
      grossAmount: voucher.amount,
      netAmount: voucher.amount,
      metadata: {
        tenantId: voucher.tenantId,
        financeTenantId: voucher.financeTenantId,
        voucherNumber: voucher.voucherNumber,
        referenceNumber: voucher.referenceNumber,
        transferMode: voucher.transferMode,
        fromAccountId: voucher.fromAccountId,
        toAccountId: voucher.toAccountId,
        instrumentNumber: voucher.instrumentNumber,
        instrumentDate: voucher.instrumentDate,
        bankReferenceNumber: voucher.bankReferenceNumber,
      },
    };
  }

  buildPostingRequest(
    voucher: ContraVoucher,
    input: PostContraVoucherInput,
    userId?: string | null,
  ) {
    return {
      tenantId: voucher.tenantId,
      financeTenantId: voucher.financeTenantId,
      organizationId: voucher.organizationId,

      sourceEngine: "FINANCE" as const,
      sourceType: "MANUAL" as const,
      sourceId: voucher.id,

      postingDate: input.postingDate || voucher.voucherDate,
      financialYearId: voucher.financialYearId,
      accountingPeriodId: null,

      referenceNumber: voucher.referenceNumber,
      narration: input.narration || voucher.narration,
      userId: userId ?? null,

      lines: [
        {
          accountId: voucher.toAccountId,
          partyId: null,
          debit: voucher.amount,
          credit: 0,
          lineNarration: voucher.narration,
          sourceLineId: voucher.id,
          sequenceNumber: 1,
        },
        {
          accountId: voucher.fromAccountId,
          partyId: null,
          debit: 0,
          credit: voucher.amount,
          lineNarration: voucher.narration,
          sourceLineId: voucher.id,
          sequenceNumber: 2,
        },
      ],
    };
  }

  buildReportingMapping(
    voucher: ContraVoucher,
  ): ReportingMappingResult {
    return {
      mappingCode: "ACCOUNTING_CONTRA_REPORTING_MAPPING",
      mappingName: "Accounting Contra Reporting Mapping",
      countryCode: "IN",
      lawCode: "ALLIANCEOS_ACCOUNTING",
      lawVersion: "1",
      explanation:
        "Contra voucher mapped to cash and bank transfer reporting rows.",
      metadata: {
        sourceEngine: "contra-voucher-engine",
        sourceDocumentType: "CONTRA_VOUCHER",
        sourceDocumentId: voucher.id,
        transferMode: voucher.transferMode,
      },
      mappings: [
        {
          reportCode: "CASH_AND_BANK",
          reportName: "Cash and Bank",
          scheduleCode: "CONTRA_TRANSFERS",
          scheduleName: "Contra Transfers",
          bucketCode: voucher.transferMode,
          bucketName: `${voucher.transferMode} Contra Transfers`,
          lineCode: "CONTRA_VOUCHER",
          lineName: "Contra Voucher",
          direction: "OTHER",
          amount: {
            taxableValue: 0,
            igstAmount: 0,
            cgstAmount: 0,
            sgstAmount: 0,
            utgstAmount: 0,
            cessAmount: 0,
            totalTaxAmount: 0,
            grossAmount: voucher.amount,
          },
          legalReference: null,
          metadata: {
            voucherNumber: voucher.voucherNumber,
            referenceNumber: voucher.referenceNumber,
            transferMode: voucher.transferMode,
            fromAccountId: voucher.fromAccountId,
            toAccountId: voucher.toAccountId,
            instrumentNumber: voucher.instrumentNumber,
            instrumentDate: voucher.instrumentDate,
            bankReferenceNumber: voucher.bankReferenceNumber,
          },
        },
      ],
    };
  }

  buildReportingPosting(
    voucher: ContraVoucher,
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
        sourceEngine: "contra-voucher-engine",
        sourceDocumentType: "CONTRA_VOUCHER",
        sourceDocumentId: voucher.id,
        sourceLineId: null,
        transactionDate: voucher.voucherDate,
        partyId: null,
        partyType: null,
        partyRole: null,
      },

      mapping: this.buildReportingMapping(voucher),

      metadata: {
        voucherNumber: voucher.voucherNumber,
        referenceNumber: voucher.referenceNumber,
        transferMode: voucher.transferMode,
      },
    };
  }

  buildPipelinePayloads(
    voucher: ContraVoucher,
    input: PostContraVoucherInput,
    userId?: string | null,
  ) {
    return {
      decision: this.buildDecision(voucher, input),

      obligation: null,

      settlement: null,

      execution: {
        sourceEngine: "contra-voucher-engine",
        sourceDocumentType: "CONTRA_VOUCHER",
        sourceDocumentId: voucher.id,
        transferMode: voucher.transferMode,
        fromAccountId: voucher.fromAccountId,
        toAccountId: voucher.toAccountId,
        amount: voucher.amount,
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