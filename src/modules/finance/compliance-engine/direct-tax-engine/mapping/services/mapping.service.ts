/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mapping.service.ts
 *
 * Package:
 * DTX-046
 */

import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
  DirectTaxMappingResult,
} from "../entities";

import {
  directTaxMappingCacheService,
} from "../cache";

import {
  directTaxMappingEngine,
} from "../engine";

import type {
  DirectTaxMappingRepository,
  DirectTaxMappingSearchFilters,
} from "../repositories";

export interface CreateDirectTaxMappingInput
  extends Omit<
    DirectTaxMapping,
    "id" | "createdAt" | "updatedAt"
  > {
  id?: string;
}

function createId(): string {
  return `dtx_map_${crypto
    .randomUUID()
    .replace(/-/g, "")}`;
}

function now(): string {
  return new Date().toISOString();
}

export class DirectTaxMappingService {
  constructor(
    private readonly repository:
      DirectTaxMappingRepository,
  ) {}

  async create(
    input: CreateDirectTaxMappingInput,
  ): Promise<DirectTaxMapping> {
    const timestamp = now();

    const mapping: DirectTaxMapping = {
      ...input,
      id: input.id ?? createId(),
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    const result =
      await this.repository.create(mapping);

    this.invalidateCache(result);

    return result;
  }

  async update(
    mapping: DirectTaxMapping,
  ): Promise<DirectTaxMapping> {
    const result =
      await this.repository.update({
        ...mapping,
        updatedAt: now(),
      });

    this.invalidateCache(result);

    return result;
  }

  async delete(
    tenantId: string,
    id: string,
  ): Promise<void> {
    const existing =
      await this.repository.findById(
        tenantId,
        id,
      );

    await this.repository.delete(tenantId, id);

    if (existing) {
      this.invalidateCache(existing);
    }
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<DirectTaxMapping | null> {
    return this.repository.findById(tenantId, id);
  }

  async search(
    filters: DirectTaxMappingSearchFilters,
  ): Promise<DirectTaxMapping[]> {
    return this.repository.search(filters);
  }

  async getActiveMappings(
    context: DirectTaxMappingContext,
  ): Promise<DirectTaxMapping[]> {
    const key = {
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
    };

    const cached =
      directTaxMappingCacheService.get(key);

    if (cached) {
      return cached;
    }

    const mappings =
      await this.repository.search({
        tenantId: context.tenantId,
        financeTenantId: context.financeTenantId,
        organizationId: context.organizationId,
        enabled: true,
      });

    directTaxMappingCacheService.set(
      key,
      mappings,
    );

    return mappings;
  }

  async evaluate(
    context: DirectTaxMappingContext,
  ): Promise<DirectTaxMappingResult> {
    const mappings =
      await this.getActiveMappings(context);

    return directTaxMappingEngine.evaluate(
      context,
      mappings,
    );
  }

  private invalidateCache(
    mapping: DirectTaxMapping,
  ): void {
    directTaxMappingCacheService.invalidate({
      tenantId: mapping.tenantId,
      financeTenantId: mapping.financeTenantId,
      organizationId: mapping.organizationId,
    });
  }
}