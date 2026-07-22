import type {
  IndiaGstActivationCandidate,
} from "./indiaGstReviewResolution.types.js";
import type {
  IndiaGstStagingRecord,
} from "./indiaGstStagingImport.types.js";

export const INDIA_GST_ACTIVATION_STATUSES = [
  "ACTIVE",
  "SUPERSEDED",
  "ROLLED_BACK",
] as const;

export type IndiaGstActivationStatus =
  (typeof INDIA_GST_ACTIVATION_STATUSES)[number];

export interface IndiaGstActivationOperator {
  operatorId: string;
  operatorName?: string;
  reason: string;
  reference?: string;
}

export interface IndiaGstActivationManifest {
  activationId: string;
  activationStatus:
    IndiaGstActivationStatus;
  activatedAt: string;
  activatedBy:
    IndiaGstActivationOperator;
  sourceActivationCandidateId: string;
  sourceReviewQueueId: string;
  sourceStagingDatasetId: string;
  sourceDatasetId: string;
  sourceVersion: string;
  lawVersion: string;
  effectiveFrom: string;
  recordCount: number;
  automaticallyReadyCount: number;
  manuallyApprovedCount: number;
  recordsChecksumSha256: string;
  candidateChecksumSha256: string;
  supersedesActivationId?: string;
  supersededByActivationId?: string;
  supersededAt?: string;
  rolledBackAt?: string;
  rolledBackBy?:
    IndiaGstActivationOperator;
  rollbackReason?: string;
  records: IndiaGstStagingRecord[];
}

export interface IndiaGstActivationRegistry {
  schemaVersion: "1.0.0";
  jurisdiction: "INDIA";
  taxRegime: "GST";
  activeActivationId?: string;
  activationCount: number;
  createdAt: string;
  updatedAt: string;
  activations:
    IndiaGstActivationManifest[];
}

export interface IndiaGstActivationIssue {
  severity: "ERROR" | "WARNING" | "INFO";
  code: string;
  message: string;
  activationId?: string;
  activationCandidateId?: string;
}

export interface IndiaGstActivationResult {
  valid: boolean;
  activated: boolean;
  activationId?: string;
  supersededActivationId?: string;
  activeActivationId?: string;
  recordCount: number;
  errorCount: number;
  warningCount: number;
  issues: IndiaGstActivationIssue[];
  registry: IndiaGstActivationRegistry;
  manifest?: IndiaGstActivationManifest;
}

export interface IndiaGstRollbackResult {
  valid: boolean;
  rolledBack: boolean;
  rolledBackActivationId?: string;
  restoredActivationId?: string;
  activeActivationId?: string;
  errorCount: number;
  warningCount: number;
  issues: IndiaGstActivationIssue[];
  registry: IndiaGstActivationRegistry;
}

export interface IndiaGstActivationInput {
  candidate:
    IndiaGstActivationCandidate;
  operator:
    IndiaGstActivationOperator;
  activatedAt?: string;
}

export interface IndiaGstRollbackInput {
  activationId: string;
  operator:
    IndiaGstActivationOperator;
  rolledBackAt?: string;
}
