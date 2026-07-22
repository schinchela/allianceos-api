import type {
  DirectTaxCertificate,
} from "../../../certificates";

export interface DirectTaxCertificateQuery {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  partyId?: string | null;

  pan?: string | null;

  withholdingCode: string;

  paymentNatureCode: string;

  transactionDate: string;

  transactionAmount: number;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxCertificateRepository {
  findApplicableCertificate(
    query: DirectTaxCertificateQuery,
  ): Promise<DirectTaxCertificate | null>;
}