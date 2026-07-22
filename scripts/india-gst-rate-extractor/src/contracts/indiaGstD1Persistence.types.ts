import type {
  IndiaGstActivationManifest,
  IndiaGstActivationOperator,
} from "./indiaGstActivation.types.js";

export interface D1ResultLike {
  success: boolean;
  meta?: {
    changes?: number;
    rows_read?: number;
    rows_written?: number;
  };
  results?: unknown[];
  error?: string;
}

export interface D1PreparedStatementLike {
  bind(
    ...values: unknown[]
  ): D1PreparedStatementLike;
  first<T = unknown>(
    columnName?: string,
  ): Promise<T | null>;
  all<T = unknown>(): Promise<{
    success: boolean;
    results: T[];
    meta?: D1ResultLike["meta"];
    error?: string;
  }>;
  run(): Promise<D1ResultLike>;
}

export interface D1DatabaseLike {
  prepare(
    query: string,
  ): D1PreparedStatementLike;
  batch(
    statements:
      D1PreparedStatementLike[],
  ): Promise<D1ResultLike[]>;
}

export interface IndiaGstD1PersistenceIssue {
  severity: "ERROR" | "WARNING" | "INFO";
  code: string;
  message: string;
  activationId?: string;
  idempotencyKey?: string;
}

export interface IndiaGstD1PersistenceResult {
  valid: boolean;
  persisted: boolean;
  activationId: string;
  insertedRecordCount: number;
  activeActivationId?: string;
  supersededActivationId?: string;
  errorCount: number;
  warningCount: number;
  issues:
    IndiaGstD1PersistenceIssue[];
}

export interface IndiaGstD1RollbackInput {
  activationId: string;
  operator:
    IndiaGstActivationOperator;
  rolledBackAt?: string;
}

export interface IndiaGstD1RollbackResult {
  valid: boolean;
  rolledBack: boolean;
  rolledBackActivationId: string;
  restoredActivationId?: string;
  activeActivationId?: string;
  errorCount: number;
  warningCount: number;
  issues:
    IndiaGstD1PersistenceIssue[];
}

export interface IndiaGstD1VerificationResult {
  valid: boolean;
  activationId: string;
  headerFound: boolean;
  activePointerMatches: boolean;
  expectedRecordCount: number;
  persistedRecordCount: number;
  checksumMatches: boolean;
  errorCount: number;
  issues:
    IndiaGstD1PersistenceIssue[];
}

export interface IndiaGstD1ActivationRepository {
  persistActivation(
    manifest:
      IndiaGstActivationManifest,
  ): Promise<IndiaGstD1PersistenceResult>;

  verifyActivation(
    manifest:
      IndiaGstActivationManifest,
  ): Promise<IndiaGstD1VerificationResult>;

  rollbackActivation(
    input:
      IndiaGstD1RollbackInput,
  ): Promise<IndiaGstD1RollbackResult>;
}
