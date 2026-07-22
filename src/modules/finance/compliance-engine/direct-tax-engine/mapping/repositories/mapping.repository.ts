/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mapping.repository.ts
 *
 * Package:
 * DTX-045C
 */

import type {
  DirectTaxMapping,
} from "../entities";

export interface DirectTaxMappingSearchFilters {
  tenantId: string;

  financeTenantId: string;

  organizationId?: string;

  mappingType?: string;

  enabled?: boolean;

  paymentNatureCode?: string;

  withholdingCode?: string;
}

export interface DirectTaxMappingRepository {
  create(
    mapping: DirectTaxMapping,
  ): Promise<DirectTaxMapping>;

  update(
    mapping: DirectTaxMapping,
  ): Promise<DirectTaxMapping>;

  delete(
    tenantId: string,
    id: string,
  ): Promise<void>;

  findById(
    tenantId: string,
    id: string,
  ): Promise<DirectTaxMapping | null>;

  search(
    filters: DirectTaxMappingSearchFilters,
  ): Promise<DirectTaxMapping[]>;
}