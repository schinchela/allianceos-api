import type {
  CreatePostingRequestInput,
} from "../../posting-engine/services/posting.service";
import type {
  TaxNote,
  TaxNoteLine,
  TaxNoteTaxComponent,
} from "../entities";

export interface TaxNotePostingPlan {
  postingRequest: CreatePostingRequestInput;
  totalDebit: number;
  totalCredit: number;
  difference: number;
}

type PostingLineInput =
  CreatePostingRequestInput["lines"][number];

const MONEY_TOLERANCE = 0.01;

export class TaxNotePostingBuilder {
  public build(params: {
    taxNote: TaxNote;
    userId: string | null;
  }): TaxNotePostingPlan {
    const { taxNote } = params;

    if (taxNote.status !== "APPROVED") {
      throw new Error(
        "Only approved Tax Notes can be converted into a posting request.",
      );
    }

    if (
      taxNote.originalDocumentType !==
        "SALES_INVOICE" &&
      taxNote.originalDocumentType !==
        "PURCHASE_INVOICE"
    ) {
      throw new Error(
        "Posting currently requires the Tax Note to link directly to a Sales Invoice or Purchase Invoice.",
      );
    }

    if (!taxNote.partyId) {
      throw new Error(
        "Tax Note party is required for posting.",
      );
    }

    const lines =
      taxNote.originalDocumentType ===
      "SALES_INVOICE"
        ? this.buildSalesAdjustmentLines(
            taxNote,
          )
        : this.buildPurchaseAdjustmentLines(
            taxNote,
          );

    const totalDebit = this.roundMoney(
      lines.reduce(
        (sum, line) =>
          sum + Number(line.debit || 0),
        0,
      ),
    );

    const totalCredit = this.roundMoney(
      lines.reduce(
        (sum, line) =>
          sum + Number(line.credit || 0),
        0,
      ),
    );

    const difference = this.roundMoney(
      totalDebit - totalCredit,
    );

    if (
      Math.abs(difference) >
      MONEY_TOLERANCE
    ) {
      throw new Error(
        `Tax Note posting plan is not balanced. Debit ${totalDebit.toFixed(
          2,
        )}, credit ${totalCredit.toFixed(
          2,
        )}.`,
      );
    }

    return {
      postingRequest: {
        tenantId: taxNote.tenantId,
        financeTenantId:
          taxNote.financeTenantId,
        organizationId:
          taxNote.organizationId,
        sourceEngine: "FINANCE",
        sourceType:
          taxNote.taxNoteType,
        sourceId: taxNote.id,
        postingDate:
          taxNote.taxNoteDate,
        financialYearId:
          taxNote.financialYearId,
        accountingPeriodId: null,
        referenceNumber:
          taxNote.taxNoteNumber ??
          taxNote.referenceNumber ??
          null,
        narration:
          taxNote.narration ??
          this.defaultNarration(taxNote),
        lines,
        userId: params.userId,
      },
      totalDebit,
      totalCredit,
      difference,
    };
  }

  private buildSalesAdjustmentLines(
    taxNote: TaxNote,
  ): PostingLineInput[] {
    const partyAccountId =
      this.resolvePartyControlAccount(
        taxNote,
      );

    const isDebitNote =
      taxNote.taxNoteType ===
      "TAX_DEBIT_NOTE";

    const grossAdjustment =
      this.absoluteAdjustment(
        taxNote.grossAmountDifference,
        "Tax Note gross adjustment",
      );

    const result: PostingLineInput[] = [
      {
        accountId: partyAccountId,
        partyId: taxNote.partyId,
        debit: isDebitNote
          ? grossAdjustment
          : 0,
        credit: isDebitNote
          ? 0
          : grossAdjustment,
        lineNarration: isDebitNote
          ? "Customer receivable increased"
          : "Customer receivable reduced",
        sourceLineId: null,
        sequenceNumber: 10,
      },
    ];

    let sequenceNumber = 20;

    for (const line of taxNote.lines) {
      const taxableAdjustment =
        this.absoluteAdjustmentOrZero(
          line.taxableAmountDifference,
        );

      if (
        taxableAdjustment >
        MONEY_TOLERANCE
      ) {
        const accountId =
          this.requiredAccount(
            line.revenueOrExpenseAccountId,
            `Revenue account is required for Tax Note line ${line.lineNumber}.`,
          );

        result.push({
          accountId,
          partyId: null,
          debit: isDebitNote
            ? 0
            : taxableAdjustment,
          credit: isDebitNote
            ? taxableAdjustment
            : 0,
          lineNarration:
            line.description ||
            "Taxable value adjustment",
          sourceLineId: line.id,
          sequenceNumber,
        });

        sequenceNumber += 10;
      }

      for (
        const component of
        line.taxComponents
      ) {
        const taxAdjustment =
          this.absoluteAdjustmentOrZero(
            component.amountDifference,
          );

        if (
          taxAdjustment <=
          MONEY_TOLERANCE
        ) {
          continue;
        }

        result.push({
          accountId:
            this.resolveTaxAccount(
              line,
              component,
            ),
          partyId: null,
          debit: isDebitNote
            ? 0
            : taxAdjustment,
          credit: isDebitNote
            ? taxAdjustment
            : 0,
          lineNarration:
            `${component.componentCode} output tax adjustment`,
          sourceLineId: line.id,
          sequenceNumber,
        });

        sequenceNumber += 10;
      }
    }

    return result;
  }

  private buildPurchaseAdjustmentLines(
    taxNote: TaxNote,
  ): PostingLineInput[] {
    const partyAccountId =
      this.resolvePartyControlAccount(
        taxNote,
      );

    const isDebitNote =
      taxNote.taxNoteType ===
      "TAX_DEBIT_NOTE";

    const grossAdjustment =
      this.absoluteAdjustment(
        taxNote.grossAmountDifference,
        "Tax Note gross adjustment",
      );

    const result: PostingLineInput[] = [];
    let sequenceNumber = 10;

    for (const line of taxNote.lines) {
      const taxableAdjustment =
        this.absoluteAdjustmentOrZero(
          line.taxableAmountDifference,
        );

      if (
        taxableAdjustment >
        MONEY_TOLERANCE
      ) {
        result.push({
          accountId:
            this.requiredAccount(
              line.revenueOrExpenseAccountId,
              `Expense or purchase account is required for Tax Note line ${line.lineNumber}.`,
            ),
          partyId: null,
          debit: isDebitNote
            ? taxableAdjustment
            : 0,
          credit: isDebitNote
            ? 0
            : taxableAdjustment,
          lineNarration:
            line.description ||
            "Purchase value adjustment",
          sourceLineId: line.id,
          sequenceNumber,
        });

        sequenceNumber += 10;
      }

      for (
        const component of
        line.taxComponents
      ) {
        const taxAdjustment =
          this.absoluteAdjustmentOrZero(
            component.amountDifference,
          );

        if (
          taxAdjustment <=
          MONEY_TOLERANCE
        ) {
          continue;
        }

        result.push({
          accountId:
            this.resolveTaxAccount(
              line,
              component,
            ),
          partyId: null,
          debit: isDebitNote
            ? taxAdjustment
            : 0,
          credit: isDebitNote
            ? 0
            : taxAdjustment,
          lineNarration:
            `${component.componentCode} input tax adjustment`,
          sourceLineId: line.id,
          sequenceNumber,
        });

        sequenceNumber += 10;
      }
    }

    result.push({
      accountId: partyAccountId,
      partyId: taxNote.partyId,
      debit: isDebitNote
        ? 0
        : grossAdjustment,
      credit: isDebitNote
        ? grossAdjustment
        : 0,
      lineNarration: isDebitNote
        ? "Vendor payable increased"
        : "Vendor payable reduced",
      sourceLineId: null,
      sequenceNumber,
    });

    return result;
  }

  private resolvePartyControlAccount(
    taxNote: TaxNote,
  ): string {
    const accounts = new Set(
      taxNote.lines
        .map(
          (line) =>
            line.partyControlAccountId,
        )
        .filter(
          (
            accountId,
          ): accountId is string =>
            Boolean(accountId),
        ),
    );

    if (accounts.size === 0) {
      throw new Error(
        "Party control account is required before Tax Note posting.",
      );
    }

    if (accounts.size > 1) {
      throw new Error(
        "All Tax Note lines must resolve to the same party control account.",
      );
    }

    return Array.from(accounts)[0];
  }

  private resolveTaxAccount(
    line: TaxNoteLine,
    component: TaxNoteTaxComponent,
  ): string {
    if (component.taxAccountId) {
      return component.taxAccountId;
    }

    const fallback =
      component.componentCode === "CGST"
        ? line.cgstAccountId
        : component.componentCode ===
          "SGST" ||
          component.componentCode ===
            "UTGST"
        ? line.sgstAccountId
        : component.componentCode ===
          "IGST"
        ? line.igstAccountId
        : component.componentCode ===
          "CESS"
        ? line.cessAccountId
        : null;

    return this.requiredAccount(
      fallback,
      `${component.componentCode} tax account is required for Tax Note line ${line.lineNumber}.`,
    );
  }

  private requiredAccount(
    accountId: string | null,
    message: string,
  ): string {
    if (!accountId?.trim()) {
      throw new Error(message);
    }

    return accountId.trim();
  }

  private absoluteAdjustment(
    amount: number,
    label: string,
  ): number {
    const value =
      this.absoluteAdjustmentOrZero(
        amount,
      );

    if (value <= MONEY_TOLERANCE) {
      throw new Error(
        `${label} must be greater than zero.`,
      );
    }

    return value;
  }

  private absoluteAdjustmentOrZero(
    amount: number,
  ): number {
    const value = Number(amount || 0);

    if (!Number.isFinite(value)) {
      throw new Error(
        "Tax Note adjustment amount is invalid.",
      );
    }

    return this.roundMoney(
      Math.abs(value),
    );
  }

  private roundMoney(
    value: number,
  ): number {
    return Math.round(
      (value + Number.EPSILON) * 100,
    ) / 100;
  }

  private defaultNarration(
    taxNote: TaxNote,
  ): string {
    return taxNote.taxNoteType ===
      "TAX_DEBIT_NOTE"
      ? "Statutory Tax Debit Note"
      : "Statutory Tax Credit Note";
  }
}
