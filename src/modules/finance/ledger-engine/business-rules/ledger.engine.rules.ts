import type {
  CreateLedgerEntryInput,
  LedgerEntry,
} from "../entities/ledger.types";

export interface LedgerBalanceSummary {
  totalDebit: number;
  totalCredit: number;
  difference: number;
}

export interface LedgerValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export class LedgerEngineRules {
  static summarize(
    entries: Array<{
      debit: number;
      credit: number;
    }>,
  ): LedgerBalanceSummary {
    const totalDebit = entries.reduce(
      (sum, e) => sum + Number(e.debit || 0),
      0,
    );

    const totalCredit = entries.reduce(
      (sum, e) => sum + Number(e.credit || 0),
      0,
    );

    return {
      totalDebit,
      totalCredit,
      difference: totalDebit - totalCredit,
    };
  }

  static validate(
    entries: CreateLedgerEntryInput[],
  ): LedgerValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (entries.length === 0) {
      errors.push("No ledger entries supplied.");
    }

    entries.forEach((entry, index) => {
      const debit = Number(entry.debit || 0);
      const credit = Number(entry.credit || 0);

      if (!entry.accountId) {
        errors.push(`Entry ${index + 1}: Account is required.`);
      }

      if (debit < 0 || credit < 0) {
        errors.push(
          `Entry ${index + 1}: Negative values are not allowed.`,
        );
      }

      if (debit > 0 && credit > 0) {
        errors.push(
          `Entry ${index + 1}: Cannot contain both debit and credit.`,
        );
      }

      if (debit === 0 && credit === 0) {
        warnings.push(
          `Entry ${index + 1}: Zero amount entry.`,
        );
      }
    });

    const summary = this.summarize(entries);

    if (summary.difference !== 0) {
      errors.push(
        "Ledger entries are not balanced.",
      );
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static calculateRunningBalance(
    previousBalance: number,
    debit: number,
    credit: number,
  ): number {
    return (
      Number(previousBalance) +
      Number(debit) -
      Number(credit)
    );
  }

  static createReversal(
    entry: LedgerEntry,
    newId: string,
    createdAt: string,
    createdBy: string | null,
  ): CreateLedgerEntryInput {
    return {
      tenantId: entry.tenantId,
      financeTenantId: entry.financeTenantId,
      organizationId: entry.organizationId,

      postingRequestId: entry.postingRequestId,

      accountId: entry.accountId,

      partyId: entry.partyId,

      financialYearId: entry.financialYearId,

      accountingPeriodId: entry.accountingPeriodId,

      transactionDate: entry.transactionDate,

      referenceNumber: entry.referenceNumber,

      narration: `REVERSAL : ${entry.narration ?? ""}`,

      debit: entry.credit,

      credit: entry.debit,

      createdBy,
    };
  }

  static canReverse(entry: LedgerEntry): boolean {
    return (
      !entry.isReversal &&
      entry.reversedEntryId === null
    );
  }

  static updateDailyBalance(
    openingBalance: number,
    debit: number,
    credit: number,
  ): number {
    return (
      Number(openingBalance) +
      Number(debit) -
      Number(credit)
    );
  }
}