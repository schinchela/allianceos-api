import type {
  ReportingMappingResult,
} from "../../compliance-engine/reporting-mapping-engine";

import type {
  BusinessDecisionInput,
} from "../../decision-engine/entities";

import type {
  CreditNote,
  PostCreditNoteInput,
} from "../entities";

export class CreditNotePipelineBuilder {
  buildDecision(
    note: CreditNote,
    input: PostCreditNoteInput,
  ): BusinessDecisionInput {
    return {
      organizationId: note.organizationId,
      financialYearId: note.financialYearId,
      eventType: "CREDIT_NOTE_POSTED",
      sourceEngine: "credit-note-engine",
      sourceDocumentType: "CREDIT_NOTE",
      sourceDocumentId: note.id,
      partyId: note.partyId ?? undefined,
      accountId: note.creditAccountId,
      documentDate: input.postingDate || note.creditNoteDate,
      grossAmount: note.totalAmount,
      netAmount: note.totalAmount,
      metadata: {
        tenantId: note.tenantId,
        financeTenantId: note.financeTenantId,
        creditNoteNumber: note.creditNoteNumber,
        referenceNumber: note.referenceNumber,
        creditNoteType: note.creditNoteType,
        settlements: input.settlements ?? [],
        lineCount: note.lines.length,
      },
    };
  }

  buildPostingRequest(
    note: CreditNote,
    input: PostCreditNoteInput,
    userId?: string | null,
  ) {
    return {
      tenantId: note.tenantId,
      financeTenantId: note.financeTenantId,
      organizationId: note.organizationId,

      sourceEngine: "FINANCE" as const,
      sourceType: "MANUAL" as const,
      sourceId: note.id,

      postingDate: input.postingDate || note.creditNoteDate,
      financialYearId: note.financialYearId,
      accountingPeriodId: null,

      referenceNumber: note.referenceNumber,
      narration: input.narration || note.narration,
      userId: userId ?? null,

      lines: [
        ...note.lines.map((line) => ({
          accountId: line.debitAccountId,
          partyId: line.partyId ?? note.partyId,
          debit: line.grossAmount || line.amount,
          credit: 0,
          lineNarration: line.narration,
          sourceLineId: line.id,
          sequenceNumber: line.lineNumber,
        })),
        {
          accountId: note.creditAccountId,
          partyId: note.partyId,
          debit: 0,
          credit: note.totalAmount,
          lineNarration: note.narration,
          sourceLineId: note.id,
          sequenceNumber: note.lines.length + 1,
        },
      ],
    };
  }

  buildSettlement(
    note: CreditNote,
    input: PostCreditNoteInput,
  ) {
    return {
      settlements: input.settlements ?? [],

      settlementType: "CREDIT_NOTE" as const,
      matchingStrategy:
        (input.settlements ?? []).length > 0
          ? "MANUAL"
          : "FIFO",

      organizationId: note.organizationId,
      financialYearId: note.financialYearId,

      ownerEngine: "credit-note-engine",
      ownerDocumentType: "CREDIT_NOTE",
      ownerDocumentId: note.id,

      sourceEngine: "credit-note-engine",
      sourceDocumentType: "CREDIT_NOTE",
      sourceDocumentId: note.id,

      settlementDate: input.postingDate || note.creditNoteDate,

      partyId: note.partyId ?? null,
      accountId: note.creditAccountId,

      currencyCode: "INR",
      exchangeRate: 1,

      grossAmount: note.totalAmount,

      remarks: input.narration || note.narration || undefined,

      metadata: {
        creditNoteNumber: note.creditNoteNumber,
        referenceNumber: note.referenceNumber,
        creditNoteType: note.creditNoteType,
        creditAccountId: note.creditAccountId,
      },
    };
  }

  buildReportingMapping(
    note: CreditNote,
  ): ReportingMappingResult {
    return {
      mappingCode: "ACCOUNTING_CREDIT_NOTE_REPORTING_MAPPING",
      mappingName: "Accounting Credit Note Reporting Mapping",
      countryCode: "IN",
      lawCode: "ALLIANCEOS_ACCOUNTING",
      lawVersion: "1",
      explanation:
        "Credit note mapped to accounting adjustment reporting rows.",
      metadata: {
        sourceEngine: "credit-note-engine",
        sourceDocumentType: "CREDIT_NOTE",
        sourceDocumentId: note.id,
        creditNoteType: note.creditNoteType,
      },
      mappings: [
        {
          reportCode: "ACCOUNTING_ADJUSTMENTS",
          reportName: "Accounting Adjustments",
          scheduleCode: "CREDIT_NOTES",
          scheduleName: "Credit Notes",
          bucketCode: note.creditNoteType,
          bucketName: `${note.creditNoteType} Credit Notes`,
          lineCode: "CREDIT_NOTE",
          lineName: "Credit Note",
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
            creditNoteNumber: note.creditNoteNumber,
            referenceNumber: note.referenceNumber,
            creditAccountId: note.creditAccountId,
            partyId: note.partyId,
          },
        },
      ],
    };
  }

  buildReportingPosting(
    note: CreditNote,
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
        sourceEngine: "credit-note-engine",
        sourceDocumentType: "CREDIT_NOTE",
        sourceDocumentId: note.id,
        sourceLineId: null,
        transactionDate: note.creditNoteDate,
        partyId: note.partyId,
        partyType: note.creditNoteType,
        partyRole: note.creditNoteType,
      },

      mapping: this.buildReportingMapping(note),

      metadata: {
        creditNoteNumber: note.creditNoteNumber,
        referenceNumber: note.referenceNumber,
        creditNoteType: note.creditNoteType,
      },
    };
  }

  buildPipelinePayloads(
    note: CreditNote,
    input: PostCreditNoteInput,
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