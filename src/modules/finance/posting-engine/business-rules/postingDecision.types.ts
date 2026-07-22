import type {
  PostingLine,
  PostingRequest,
  PostingStatus,
} from "../entities/posting.types";

export interface PostingValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface PostingDecision {
  canValidate: boolean;
  canPost: boolean;
  canReverse: boolean;
  canDelete: boolean;
  canEdit: boolean;

  validation: PostingValidationResult;
}

export interface PostingSummary {
  totalDebit: number;
  totalCredit: number;
  difference: number;
  lineCount: number;
}

export interface PostingContext {
  request: PostingRequest;
  lines: PostingLine[];
}

export interface PostingExecutionResult {
  status: PostingStatus;

  summary: PostingSummary;

  ledgerEntriesCreated: number;

  eventsRaised: string[];

  warnings: string[];

  errors: string[];
}