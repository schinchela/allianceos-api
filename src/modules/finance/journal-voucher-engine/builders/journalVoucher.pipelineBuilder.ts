import type {
  ReportingMappingResult,
} from "../../compliance-engine/reporting-mapping-engine";

import type {
  BusinessDecisionInput,
} from "../../decision-engine/entities";

import type {
  JournalVoucher,
  PostJournalVoucherInput,
} from "../entities";

export class JournalVoucherPipelineBuilder {
  buildDecision(
    voucher: JournalVoucher,
    input: PostJournalVoucherInput,
  ): BusinessDecisionInput {
    return {
      organizationId: voucher.organizationId,
      financialYearId: voucher.financialYearId,
      eventType: "JOURNAL_VOUCHER_POSTED",
      sourceEngine: "journal-voucher-engine",
      sourceDocumentType: "JOURNAL_VOUCHER",
      sourceDocumentId: voucher.id,
      documentDate: input.postingDate || voucher.voucherDate,
      grossAmount: voucher.totalDebit,
      netAmount: voucher.totalDebit,
      metadata: {
        tenantId: voucher.tenantId,
        financeTenantId: voucher.financeTenantId,
        voucherNumber: voucher.voucherNumber,
        referenceNumber: voucher.referenceNumber,
        lineCount: voucher.lines.length,
        totalDebit: voucher.totalDebit,
        totalCredit: voucher.totalCredit,
        difference: voucher.difference,
      },
    };
  }

  buildPostingRequest(
    voucher: JournalVoucher,
    input: PostJournalVoucherInput,
    userId?: string | null,
  ) {
    return {
      tenantId: voucher.tenantId,
      financeTenantId: voucher.financeTenantId,
      organizationId: voucher.organizationId,

      sourceEngine: "FINANCE" as const,
      sourceType: "JOURNAL" as const,
      sourceId: voucher.id,

      postingDate: input.postingDate || voucher.voucherDate,
      financialYearId: voucher.financialYearId,
      accountingPeriodId: null,

      referenceNumber: voucher.referenceNumber,
      narration: input.narration || voucher.narration,
      userId: userId ?? null,

      lines: voucher.lines.map((line) => ({
        accountId: line.accountId,
        partyId: line.partyId,
        debit: line.debit,
        credit: line.credit,
        lineNarration: line.narration,
        sourceLineId: line.id,
        sequenceNumber: line.lineNumber,
      })),
    };
  }

  buildReportingMapping(
    voucher: JournalVoucher,
  ): ReportingMappingResult {
    return {
      mappingCode: "ACCOUNTING_JOURNAL_REPORTING_MAPPING",
      mappingName: "Accounting Journal Reporting Mapping",
      countryCode: "IN",
      lawCode: "ALLIANCEOS_ACCOUNTING",
      lawVersion: "1",
      explanation:
        "Journal voucher mapped to accounting adjustment reporting rows.",
      metadata: {
        sourceEngine: "journal-voucher-engine",
        sourceDocumentType: "JOURNAL_VOUCHER",
        sourceDocumentId: voucher.id,
      },
      mappings: [
        {
          reportCode: "ACCOUNTING_ADJUSTMENTS",
          reportName: "Accounting Adjustments",
          scheduleCode: "JOURNAL_VOUCHERS",
          scheduleName: "Journal Vouchers",
          bucketCode: "JOURNAL",
          bucketName: "Journal Vouchers",
          lineCode: "JOURNAL_VOUCHER",
          lineName: "Journal Voucher",
          direction: "OTHER",
          amount: {
            taxableValue: 0,
            igstAmount: 0,
            cgstAmount: 0,
            sgstAmount: 0,
            utgstAmount: 0,
            cessAmount: 0,
            totalTaxAmount: 0,
            grossAmount: voucher.totalDebit,
          },
          legalReference: null,
          metadata: {
            voucherNumber: voucher.voucherNumber,
            referenceNumber: voucher.referenceNumber,
            totalDebit: voucher.totalDebit,
            totalCredit: voucher.totalCredit,
            difference: voucher.difference,
          },
        },
      ],
    };
  }
  buildReportingPosting(
    voucher: JournalVoucher,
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
        sourceEngine: "journal-voucher-engine",
        sourceDocumentType: "JOURNAL_VOUCHER",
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
        totalDebit: voucher.totalDebit,
        totalCredit: voucher.totalCredit,
      },
    };
  }
  buildPipelinePayloads(
    voucher: JournalVoucher,
    input: PostJournalVoucherInput,
    userId?: string | null,
  ) {
    return {
      decision: this.buildDecision(voucher, input),
      obligation: null,
      settlement: null,

      execution: {
        sourceEngine: "journal-voucher-engine",
        sourceDocumentType: "JOURNAL_VOUCHER",
        sourceDocumentId: voucher.id,
        voucherNumber: voucher.voucherNumber,
        referenceNumber: voucher.referenceNumber,
        totalDebit: voucher.totalDebit,
        totalCredit: voucher.totalCredit,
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