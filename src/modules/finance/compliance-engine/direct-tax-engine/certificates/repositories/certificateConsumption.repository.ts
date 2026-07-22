import type {
  DirectTaxCertificateConsumption,
} from "../entities";

export interface CertificateConsumptionSearchFilters {
  tenantId: string;
  financeTenantId: string;
  certificateId?: string;
  sourceModule?: string;
  sourceDocumentId?: string;
  partyId?: string;
  pan?: string;
  status?: string;
}

export interface CertificateConsumptionRepository {
  create(
    consumption: DirectTaxCertificateConsumption,
  ): Promise<DirectTaxCertificateConsumption>;

  search(
    filters: CertificateConsumptionSearchFilters,
  ): Promise<DirectTaxCertificateConsumption[]>;

  sumActiveConsumedAmount(
    tenantId: string,
    certificateId: string,
  ): Promise<number>;
}