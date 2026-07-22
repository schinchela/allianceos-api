import type {
  OpeningBalanceBatch,
  OpeningBalanceLine,
} from "../entities/openingBalance.types";
import { Decision } from "./OpeningBalanceDecision";

export class OpeningBalanceRules {
  static canEditBatch(batch: OpeningBalanceBatch): Decision {
    if (batch.status === "POSTED") {
      return Decision.deny(
        "BATCH_ALREADY_POSTED",
        "Opening balance batch is already posted.",
        "Posted opening balance batches are locked because they have already affected the general ledger.",
        { batchId: batch.id, status: batch.status },
      );
    }

    if (batch.status === "CANCELLED") {
      return Decision.deny(
        "INVALID_STATUS",
        "Opening balance batch is cancelled.",
        "Cancelled opening balance batches cannot be edited. Create a new batch if opening balances need to be corrected.",
        { batchId: batch.id, status: batch.status },
      );
    }

    return Decision.allow("The opening balance batch is editable.");
  }

  static canDeleteBatch(batch: OpeningBalanceBatch): Decision {
    if (batch.status !== "DRAFT") {
      return Decision.deny(
        "INVALID_STATUS",
        "Only draft opening balance batches can be deleted.",
        "Validated, posted, or cancelled opening balance batches are retained for auditability.",
        { batchId: batch.id, status: batch.status },
      );
    }

    return Decision.allow("The draft opening balance batch can be deleted.");
  }

  static canValidateBatch(batch: OpeningBalanceBatch): Decision {
    if (batch.status === "POSTED") {
      return Decision.deny(
        "BATCH_ALREADY_POSTED",
        "Opening balance batch is already posted.",
        "Posted opening balance batches cannot be validated again because their accounting effect has already been created.",
        { batchId: batch.id, status: batch.status },
      );
    }

    if (batch.status === "CANCELLED") {
      return Decision.deny(
        "INVALID_STATUS",
        "Opening balance batch is cancelled.",
        "Cancelled opening balance batches cannot be validated.",
        { batchId: batch.id, status: batch.status },
      );
    }

    return Decision.allow("The opening balance batch can be validated.");
  }

  static canPostBatch(batch: OpeningBalanceBatch): Decision {
    if (batch.status === "POSTED") {
      return Decision.deny(
        "BATCH_ALREADY_POSTED",
        "Opening balance batch is already posted.",
        "An opening balance batch can be posted only once to prevent duplicate ledger impact.",
        { batchId: batch.id, status: batch.status },
      );
    }

    if (batch.status !== "VALIDATED") {
      return Decision.deny(
        "INVALID_STATUS",
        "Opening balance batch must be validated before posting.",
        "Posting is allowed only after the Opening Balance Engine confirms that the batch is balanced and valid.",
        { batchId: batch.id, status: batch.status },
      );
    }

    if (Number(batch.difference) !== 0) {
      return Decision.deny(
        "DEBIT_CREDIT_MISMATCH",
        "Opening balance batch is not balanced.",
        "Opening balances cannot be posted unless total debits equal total credits.",
        {
          batchId: batch.id,
          totalDebit: batch.totalDebit,
          totalCredit: batch.totalCredit,
          difference: batch.difference,
        },
      );
    }

    return Decision.allow("The opening balance batch is valid and ready to post.");
  }

  static validateLineAmount(line: Pick<OpeningBalanceLine, "debit" | "credit">): Decision {
    const debit = Number(line.debit || 0);
    const credit = Number(line.credit || 0);

    if (debit < 0 || credit < 0) {
      return Decision.deny(
        "VALIDATION_FAILED",
        "Debit and credit cannot be negative.",
        "Opening balance amounts must be positive values. Negative balances should be entered on the opposite side.",
        { debit, credit },
      );
    }

    if (debit > 0 && credit > 0) {
      return Decision.deny(
        "VALIDATION_FAILED",
        "A line cannot have both debit and credit.",
        "Each opening balance line must represent either a debit balance or a credit balance, not both.",
        { debit, credit },
      );
    }

    return Decision.allow("The opening balance line amount is valid.");
  }

  static validateBatchTotals(totalDebit: number, totalCredit: number): Decision {
    const difference = Number(totalDebit || 0) - Number(totalCredit || 0);

    if (difference !== 0) {
      return Decision.deny(
        "DEBIT_CREDIT_MISMATCH",
        "Total debit and credit do not match.",
        "Opening balances must be balanced before validation or posting.",
        {
          totalDebit,
          totalCredit,
          difference,
        },
      );
    }

    return Decision.allow("Opening balance totals are balanced.");
  }
}