import type {
  ConsumptionStatus,
} from "./certificate.enums";

export interface DirectTaxCertificateConsumption {

  id: string;

  certificateId: string;

  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  sourceModule?: string;

  sourceDocumentId?: string;

  sourceDocumentNumber?: string;

  sourceDocumentDate?: string;

  partyId?: string;

  partyName?: string;

  pan?: string;

  withholdingCode?: string;

  paymentNatureCode?: string;

  transactionAmount: number;

  eligibleAmount: number;

  consumedAmount: number;

  currencyCode: string;

  consumptionStatus: ConsumptionStatus;

  reversedAt?: string;

  reversalReason?: string;

  metadata?: Record<string, unknown>;

  createdAt: string;

  createdBy?: string;
}