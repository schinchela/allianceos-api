import type {
  DirectTaxCertificate,
} from "../entities";

export interface CertificateSearchFilters {
  tenantId: string;

  financeTenantId: string;

  organizationId?: string;

  financialYearId?: string;

  partyId?: string;

  pan?: string;

  withholdingCode?: string;

  paymentNatureCode?: string;

  certificateNumber?: string;

  status?: string;
}

export interface CertificateRepository {
  create(
    certificate: DirectTaxCertificate,
  ): Promise<DirectTaxCertificate>;

  update(
    certificate: DirectTaxCertificate,
  ): Promise<DirectTaxCertificate>;

  findById(
    tenantId: string,
    id: string,
  ): Promise<DirectTaxCertificate | null>;

  findByCertificateNumber(
    tenantId: string,
    certificateNumber: string,
  ): Promise<DirectTaxCertificate | null>;

  search(
    filters: CertificateSearchFilters,
  ): Promise<DirectTaxCertificate[]>;
}