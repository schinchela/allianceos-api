/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mappingCache.types.ts
 *
 * Package:
 * DTX-046
 */

import type {
  DirectTaxMapping,
} from "../entities";

export interface DirectTaxMappingCacheKey {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;
}

export interface DirectTaxMappingCacheEntry {
  key: string;

  mappings: DirectTaxMapping[];

  loadedAt: string;

  expiresAt: string;
}

export interface DirectTaxMappingCacheOptions {
  ttlMs?: number;
}