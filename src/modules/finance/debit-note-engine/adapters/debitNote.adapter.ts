import type {
  CreateDebitNoteInput,
  DebitNoteValidationResult,
} from "../entities";

export interface DebitNoteAdapter {
  beforeCreate?(
    input: CreateDebitNoteInput,
  ): Promise<CreateDebitNoteInput> | CreateDebitNoteInput;

  afterCreate?(debitNoteId: string): Promise<void> | void;

  beforePost?(debitNoteId: string): Promise<void> | void;

  afterPost?(debitNoteId: string): Promise<void> | void;

  beforeCancel?(debitNoteId: string): Promise<void> | void;

  afterCancel?(debitNoteId: string): Promise<void> | void;

  validate?(
    input: CreateDebitNoteInput,
  ):
    | Promise<DebitNoteValidationResult>
    | DebitNoteValidationResult;
}

export const defaultDebitNoteAdapter: DebitNoteAdapter = {};