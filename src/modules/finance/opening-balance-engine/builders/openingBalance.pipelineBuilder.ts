import type {
  ReportingMappingResult,
} from "../../compliance-engine/reporting-mapping-engine";

import type {
  OpeningBalanceBatch,
  OpeningBalanceLine,
} from "../entities/openingBalance.types";

export class OpeningBalancePipelineBuilder {
  buildPostingRequest(
    batch: OpeningBalanceBatch,
    lines: OpeningBalanceLine[],
    financeTenantId: string,
    userId?: string | null,
  ) {
    return {
      tenantId: batch.tenantId,
      financeTenantId,
      organizationId: batch.organizationId,

      sourceEngine: "FINANCE" as const,
      sourceType: "OPENING_BALANCE" as const,
      sourceId: batch.id,

      postingDate: batch.openingDate ?? batch.createdAt.slice(0, 10),
      financialYearId: batch.financialYearId,
      accountingPeriodId: null,

      referenceNumber: batch.batchNumber,
      narration:
        batch.remarks ??
        "Opening Balance",

      userId: userId ?? null,

      lines: lines.map((line, index) => ({
        accountId: line.accountId,
        partyId: line.partyId,
        debit: line.debit,
        credit: line.credit,
        lineNarration: line.remarks,
        sourceLineId: line.id,
        sequenceNumber: index + 1,
      })),
    };
  }

  buildReportingMapping(
    batch: OpeningBalanceBatch,
  ): ReportingMappingResult {
    return {
      mappingCode: "ACCOUNTING_OPENING_BALANCE_REPORTING_MAPPING",
      mappingName: "Accounting Opening Balance Reporting Mapping",
      countryCode: "IN",
      lawCode: "ALLIANCEOS_ACCOUNTING",
      lawVersion: "1",
      explanation:
        "Opening balance batch mapped to accounting opening balance reporting rows.",
      metadata: {
        sourceEngine: "opening-balance-engine",
        sourceDocumentType: "OPENING_BALANCE",
        sourceDocumentId: batch.id,
      },
      mappings: [
        {
          reportCode: "TRIAL_BALANCE",
          reportName: "Trial Balance",
          scheduleCode: "OPENING_BALANCES",
          scheduleName: "Opening Balances",
          bucketCode: "OPENING_BALANCE",
          bucketName: "Opening Balance",
          lineCode: "OPENING_BALANCE",
          lineName: "Opening Balance",
          direction: "OTHER",
          amount: {
            taxableValue: 0,
            igstAmount: 0,
            cgstAmount: 0,
            sgstAmount: 0,
            utgstAmount: 0,
            cessAmount: 0,
            totalTaxAmount: 0,
            grossAmount: batch.totalDebit,
          },
          legalReference: null,
          metadata: {
            batchNumber: batch.batchNumber,
            totalDebit: batch.totalDebit,
            totalCredit: batch.totalCredit,
            difference: batch.difference,
          },
        },
      ],
    };
  }

  buildReportingPosting(
    batch: OpeningBalanceBatch,
    postingRequestId: string,
    userId?: string | null,
  ) {
    return {
      context: {
        tenantId: batch.tenantId,
        financeTenantId: "",
        organizationId: batch.organizationId,
        financialYearId: batch.financialYearId,
        userId: userId ?? null,
      },

      source: {
        postingRequestId,
        ledgerEntryId: null,
        sourceEngine: "opening-balance-engine",
        sourceDocumentType: "OPENING_BALANCE",
        sourceDocumentId: batch.id,
        sourceLineId: null,
        transactionDate: batch.openingDate ?? batch.createdAt.slice(0, 10),
        partyId: null,
        partyType: null,
        partyRole: null,
      },

      mapping: this.buildReportingMapping(batch),

      metadata: {
        batchNumber: batch.batchNumber,
      },
    };
  }

  buildPipelinePayloads(
    batch: OpeningBalanceBatch,
    lines: OpeningBalanceLine[],
    financeTenantId: string,
    userId?: string | null,
  ) {
    return {
      decision: null,

      obligation: null,

      settlement: null,

      execution: null,

      directTax: null,

      indirectTax: null,

      posting: this.buildPostingRequest(
        batch,
        lines,
        financeTenantId,
        userId,
      ),

      reporting: this.buildReportingMapping(batch),

      ledger: null,

      inventory: null,
    };
  }
}