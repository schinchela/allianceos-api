export type DirectTaxCertificateUsageType =
  | "RESERVED"
  | "CONSUMED"
  | "RELEASED";

export type DirectTaxCertificateUsageStatus =
  | "ACTIVE"
  | "CLOSED";

export interface DirectTaxCertificateUsage {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  certificateId: string;
  reservationReference: string;
  sourceDocumentType: string;
  sourceDocumentId: string;
  sourceLineId?: string | null;
  postingRequestId?: string | null;
  usageType: DirectTaxCertificateUsageType;
  reservedAmount: number;
  consumedAmount: number;
  status: DirectTaxCertificateUsageStatus;
  metadata?: Record<string, unknown>;
  createdAt: string;
  createdBy?: string | null;
  updatedAt: string;
  updatedBy?: string | null;
}

export interface ReserveCertificateUsageInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  certificateId: string;
  sourceDocumentType: string;
  sourceDocumentId: string;
  sourceLineId?: string | null;
  reservedAmount: number;
  metadata?: Record<string, unknown>;
}

export interface ConsumeCertificateUsageInput {
  reservationReference: string;
  postingRequestId: string;
  consumedAmount: number;
  metadata?: Record<string, unknown>;
}

export interface ReleaseCertificateUsageInput {
  reservationReference: string;
  metadata?: Record<string, unknown>;
}