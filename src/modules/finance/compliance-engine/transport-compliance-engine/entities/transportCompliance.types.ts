import type { ComplianceDecision } from "../../entities";

export type TransportComplianceStatus =
  | "NOT_REQUIRED"
  | "READY"
  | "GENERATED"
  | "CANCELLED"
  | "FAILED";

export interface TransportComplianceValidationError {
  field: string;
  code: string;
  message: string;
}

export interface TransportComplianceWarning {
  code: string;
  message: string;
}

export interface TransportComplianceInput {
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  transactionDate: string;

  documentType: string;
  documentNumber: string;
  documentDate: string;

  taxableValue: number;
  totalTaxAmount: number;
  totalDocumentValue: number;

  sourceStateCode?: string | null;
  destinationStateCode?: string | null;

  supplierGstin?: string | null;
  recipientGstin?: string | null;

  transporterId?: string | null;
  transporterName?: string | null;
  vehicleNumber?: string | null;
  transportMode?: string | null;
  distanceKm?: number | null;

  metadata?: Record<string, unknown>;
}

export interface TransportComplianceResult {
  status: TransportComplianceStatus;

  providerCode: string;
  providerName: string;

  countryCode: string;
  lawCode: string;
  lawVersion: string;

  documentType: string;

  documentNumber?: string | null;
  validityFrom?: string | null;
  validityTo?: string | null;

  transporterId?: string | null;
  vehicleNumber?: string | null;
  distanceKm?: number | null;

  governmentReference?: string | null;

  validationErrors: TransportComplianceValidationError[];
  warnings: TransportComplianceWarning[];

  explanation: string;

  metadata: Record<string, unknown>;
}

export type TransportComplianceDecision =
  ComplianceDecision<TransportComplianceResult>;