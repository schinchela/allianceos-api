import type {
  DirectTaxAccountMapping,
  DirectTaxAccountMappingSearchInput,
} from "../entities";

export interface DirectTaxAccountMappingRepository {
  findApplicableMapping(
    input: DirectTaxAccountMappingSearchInput,
  ): Promise<DirectTaxAccountMapping | null>;

  findById(
    id: string,
  ): Promise<DirectTaxAccountMapping | null>;

  list(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
  ): Promise<DirectTaxAccountMapping[]>;

  create(
    mapping: DirectTaxAccountMapping,
  ): Promise<void>;

  update(
    mapping: DirectTaxAccountMapping,
  ): Promise<void>;

  delete(
    id: string,
  ): Promise<void>;
}