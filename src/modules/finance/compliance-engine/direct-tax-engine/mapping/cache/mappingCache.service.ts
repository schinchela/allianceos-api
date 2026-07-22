/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mappingCache.service.ts
 *
 * Package:
 * DTX-046
 */

import type {
  DirectTaxMapping,
} from "../entities";

import type {
  DirectTaxMappingCacheEntry,
  DirectTaxMappingCacheKey,
  DirectTaxMappingCacheOptions,
} from "./mappingCache.types";

function nowMs(): number {
  return Date.now();
}

function isoFromMs(value: number): string {
  return new Date(value).toISOString();
}

function buildKey(
  key: DirectTaxMappingCacheKey,
): string {
  return [
    key.tenantId,
    key.financeTenantId,
    key.organizationId,
  ].join("::");
}

export class DirectTaxMappingCacheService {
  private readonly cache =
    new Map<string, DirectTaxMappingCacheEntry>();

  private readonly ttlMs: number;

  constructor(
    options: DirectTaxMappingCacheOptions = {},
  ) {
    this.ttlMs =
      options.ttlMs ?? 5 * 60 * 1000;
  }

  get(
    key: DirectTaxMappingCacheKey,
  ): DirectTaxMapping[] | null {
    const cacheKey =
      buildKey(key);

    const entry =
      this.cache.get(cacheKey);

    if (!entry) {
      return null;
    }

    if (
      new Date(entry.expiresAt).getTime() <=
      nowMs()
    ) {
      this.cache.delete(cacheKey);
      return null;
    }

    return entry.mappings;
  }

  set(
    key: DirectTaxMappingCacheKey,
    mappings: DirectTaxMapping[],
  ): void {
    const loadedAtMs =
      nowMs();

    const expiresAtMs =
      loadedAtMs + this.ttlMs;

    const cacheKey =
      buildKey(key);

    this.cache.set(
      cacheKey,
      {
        key: cacheKey,
        mappings,
        loadedAt: isoFromMs(loadedAtMs),
        expiresAt: isoFromMs(expiresAtMs),
      },
    );
  }

  invalidate(
    key: DirectTaxMappingCacheKey,
  ): void {
    this.cache.delete(
      buildKey(key),
    );
  }

  clear(): void {
    this.cache.clear();
  }
}

export const directTaxMappingCacheService =
  new DirectTaxMappingCacheService();