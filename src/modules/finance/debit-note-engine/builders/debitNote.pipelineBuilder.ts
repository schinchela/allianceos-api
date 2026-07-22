import type {
  ReportingMappingResult,
} from "../../compliance-engine/reporting-mapping-engine";

import type {
  BusinessDecisionInput,
} from "../../decision-engine/entities";

import type {
  DebitNote,
  PostDebitNoteInput,
} from "../entities";

export class DebitNotePipelineBuilder {
  buildDecision(
    note: DebitNote,
    input: PostDebitNoteInput,
  ): BusinessDecisionInput {
    return {
      organizationId: note.organizationId,
      financialYearId: note.financialYearId,
      eventType: "DEBIT_NOTE_POSTED",
      sourceEngine: "debit-note-engine",
      sourceDocumentType: "DEBIT_NOTE",
      sourceDocumentId: note.id,
      partyId: note.partyId ?? undefined,
      accountId: note.debitAccountId,
      documentDate: input.postingDate || note.debitNoteDate,
      grossAmount: note.totalAmount,
      netAmount: note.totalAmount,
      metadata: {
        tenantId: note.tenantId,
        financeTenantId: note.financeTenantId,
        debitNoteNumber: note.debitNoteNumber,
        referenceNumber: note.referenceNumber,
        settlements: input.settlements ?? [],
        lineCount: note.lines.length,
      },
    };
  }

  buildPostingRequest(
    note: DebitNote,
    input: PostDebitNoteInput,
    userId?: string | null,
  ) {
    return {
      tenantId: note.tenantId,
      financeTenantId: note.financeTenantId,
      organizationId: note.organizationId,

      sourceEngine: "FINANCE" as const,
      sourceType: "MANUAL" as const,
      sourceId: note.id,

      postingDate: input.postingDate || note.debitNoteDate,
      financialYearId: note.financialYearId,
      accountingPeriodId: null,

      referenceNumber: note.referenceNumber,
      narration: input.narration || note.narration,
      userId: userId ?? null,

      lines: [
        {
          accountId: note.debitAccountId,
          partyId: note.partyId,
          debit: note.totalAmount,
          credit: 0,
          lineNarration: note.narration,
          sourceLineId: note.id,
          sequenceNumber: 1,
        },
        ...note.lines.map((line) => ({
          accountId: line.creditAccountId,
          partyId: line.partyId ?? note.partyId,
          debit: 0,
          credit: line.grossAmount || line.amount,
          lineNarration: line.narration,
          sourceLineId: line.id,
          sequenceNumber: line.lineNumber + 1,
        })),
      ],
    };
  }

  buildSettlement(
    note: DebitNote,
    input: PostDebitNoteInput,
  ) {
    return {
      settlements: input.settlements ?? [],

      settlementType: "DEBIT_NOTE" as const,
      matchingStrategy:
        (input.settlements ?? []).length > 0
          ? "MANUAL"
          : "FIFO",

      organizationId: note.organizationId,
      financialYearId: note.financialYearId,

      ownerEngine: "debit-note-engine",
      ownerDocumentType: "DEBIT_NOTE",
      ownerDocumentId: note.id,

      sourceEngine: "debit-note-engine",
      sourceDocumentType: "DEBIT_NOTE",
      sourceDocumentId: note.id,

      settlementDate: input.postingDate || note.debitNoteDate,

      partyId: note.partyId ?? null,
      accountId: note.debitAccountId,

      currencyCode: "INR",
      exchangeRate: 1,

      grossAmount: note.totalAmount,

      remarks: input.narration || note.narration || undefined,

      metadata: {
        debitNoteNumber: note.debitNoteNumber,
        referenceNumber: note.referenceNumber,
        debitAccountId: note.debitAccountId,
      },
    };
  }

  buildReportingMapping(
    note: DebitNote,
  ): ReportingMappingResult {
    return {
      mappingCode: "ACCOUNTING_DEBIT_NOTE_REPORTING_MAPPING",
      mappingName: "Accounting Debit Note Reporting Mapping",
      countryCode: "IN",
      lawCode: "ALLIANCEOS_ACCOUNTING",
      lawVersion: "1",
      explanation:
        "Debit note mapped to accounting adjustment reporting rows.",
      metadata: {
        sourceEngine: "debit-note-engine",
        sourceDocumentType: "DEBIT_NOTE",
        sourceDocumentId: note.id,
      },
      mappings: [
        {
          reportCode: "ACCOUNTING_ADJUSTMENTS",
          reportName: "Accounting Adjustments",
          scheduleCode: "DEBIT_NOTES",
          scheduleName: "Debit Notes",
          bucketCode: "DEBIT_NOTE",
          bucketName: "Debit Notes",
          lineCode: "DEBIT_NOTE",
          lineName: "Debit Note",
          direction: "OTHER",
          amount: {
            taxableValue: 0,
            igstAmount: 0,
            cgstAmount: 0,
            sgstAmount: 0,
            utgstAmount: 0,
            cessAmount: 0,
            totalTaxAmount: 0,
            grossAmount: note.totalAmount,
          },
          legalReference: null,
          metadata: {
            debitNoteNumber: note.debitNoteNumber,
            referenceNumber: note.referenceNumber,
            debitAccountId: note.debitAccountId,
            partyId: note.partyId,
          },
        },
      ],
    };
  }

  buildReportingPosting(
    note: DebitNote,
    postingRequestId: string,
    userId?: string | null,
  ) {
    return {
      context: {
        tenantId: note.tenantId,
        financeTenantId: note.financeTenantId,
        organizationId: note.organizationId,
        financialYearId: note.financialYearId,
        userId: userId ?? null,
      },

      source: {
        postingRequestId,
        ledgerEntryId: null,
        sourceEngine: "debit-note-engine",
        sourceDocumentType: "DEBIT_NOTE",
        sourceDocumentId: note.id,
        sourceLineId: null,
        transactionDate: note.debitNoteDate,
        partyId: note.partyId,
        partyType: "PARTY",
        partyRole: "PARTY",
      },

      mapping: this.buildReportingMapping(note),

      metadata: {
        debitNoteNumber: note.debitNoteNumber,
        referenceNumber: note.referenceNumber,
      },
    };
  }

  buildPipelinePayloads(
    note: DebitNote,
    input: PostDebitNoteInput,
    userId?: string | null,
  ) {
    return {
      decision: this.buildDecision(note, input),
      obligation: null,
      settlement: this.buildSettlement(note, input),
      execution: null,
      directTax: null,
      indirectTax: null,

      posting: this.buildPostingRequest(
        note,
        input,
        userId,
      ),

      reporting: this.buildReportingMapping(note),
      ledger: null,
      inventory: null,
    };
  }
}