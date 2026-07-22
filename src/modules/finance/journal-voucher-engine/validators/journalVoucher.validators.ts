import type {
  CancelJournalVoucherInput,
  CreateJournalVoucherInput,
  JournalVoucherLineInput,
  PostJournalVoucherInput,
  ReverseJournalVoucherInput,
  UpdateJournalVoucherInput,
} from "../entities";

import { JournalVoucherRules } from "../business-rules/journalVoucher.rules";

export function validateCreateJournalVoucher(
  input: CreateJournalVoucherInput,
): CreateJournalVoucherInput {
  JournalVoucherRules.validateCreate(input);
  return input;
}

export function validateUpdateJournalVoucher(
  input: UpdateJournalVoucherInput,
): UpdateJournalVoucherInput {
  JournalVoucherRules.validateUpdate(input);
  return input;
}

export function validateJournalVoucherLines(
  lines: JournalVoucherLineInput[],
): JournalVoucherLineInput[] {
  JournalVoucherRules.validateLines(lines);
  return lines;
}

export function validatePostJournalVoucher(
  input: PostJournalVoucherInput,
): PostJournalVoucherInput {
  return {
    postingDate: input.postingDate ?? null,
    narration: input.narration ?? null,
  };
}

export function validateCancelJournalVoucher(
  input: CancelJournalVoucherInput,
): CancelJournalVoucherInput {
  if (!input.reason || !input.reason.trim()) {
    throw new Error("Cancellation reason is required.");
  }

  return {
    reason: input.reason.trim(),
  };
}

export function validateReverseJournalVoucher(
  input: ReverseJournalVoucherInput,
): ReverseJournalVoucherInput {
  const reason = String(input.reason ?? "").trim();

  if (!reason) {
    throw new Error("Reversal reason is required.");
  }

  return {
    reason,
    idempotencyKey:
      typeof input.idempotencyKey === "string" &&
      input.idempotencyKey.trim()
        ? input.idempotencyKey.trim()
        : null,
  };
}
