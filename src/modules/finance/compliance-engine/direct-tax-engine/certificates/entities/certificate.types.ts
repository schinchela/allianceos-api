import type {
  CertificateStatus,
  CertificateType,
} from "./certificate.enums";

export interface DirectTaxCertificate {

  id: string;

  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  certificateNumber: string;

  certificateType: CertificateType;

  authorityName?: string;

  authorityReference?: string;

  authorityOrderNumber?: string;

  partyId?: string;

  partyCode?: string;

  partyName: string;

  pan?: string;

  tan?: string;

  residency?: string;

  withholdingCode: string;

  paymentNatureCode: string;

  sectionReference?: string;

  taxMechanism: string;

  issueDate?: string;

  effectiveFrom: string;

  effectiveTo: string;

  approvedRatePercent?: number;

  approvedAmountLimit?: number;

  currencyCode: string;

  status: CertificateStatus;

  cancelledAt?: string;

  expiredAt?: string;

  remarks?: string;

  certificateDocumentId?: string;

  certificateDocumentName?: string;

  metadata?: Record<string, unknown>;

  createdAt: string;

  updatedAt: string;

  createdBy?: string;

  updatedBy?: string;
}