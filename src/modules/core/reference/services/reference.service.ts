import { randomUUID } from "node:crypto";

import type { D1Database } from "@cloudflare/workers-types";

import type {
  ReferenceFavoriteEntity,
  ReferenceFavoriteRow,
  ReferenceItem,
  ReferenceProviderManifest,
  ReferenceRecentItemEntity,
  ReferenceRecentItemRow,
} from "../entities/reference.entity";

import {
  mapReferenceFavoriteRow,
  mapReferenceRecentItemRow,
} from "../entities/reference.entity";

import { referenceProviderRegistry } from "./referenceProviderRegistry";

export class ReferenceService {
  constructor(private readonly db: D1Database) {}

  listProviders(): ReferenceProviderManifest[] {
    return referenceProviderRegistry.list();
  }

  async search(params: {
    tenantId: string;
    providerKey: string;
    query: string;
    limit?: number;
  }): Promise<ReferenceItem[]> {
    const provider = referenceProviderRegistry.get(params.providerKey);

    return provider.search(
      params.tenantId,
      params.query,
      Math.min(params.limit ?? 20, 50),
    );
  }

  async getById(params: {
    tenantId: string;
    providerKey: string;
    referenceId: string;
  }): Promise<ReferenceItem | null> {
    const provider = referenceProviderRegistry.get(params.providerKey);

    if (!provider.getById) {
      return null;
    }

    return provider.getById(params.tenantId, params.referenceId);
  }

  async recordUsage(params: {
    tenantId: string;
    userId: string;
    providerKey: string;
    referenceId: string;
    title: string;
    subtitle?: string | null;
    badge?: string | null;
  }): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO reference_recent_items (
          id,
          tenant_id,
          user_id,
          provider_key,
          reference_id,
          title,
          subtitle,
          badge,
          last_used_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT (
          tenant_id,
          user_id,
          provider_key,
          reference_id
        )
        DO UPDATE SET
          title = excluded.title,
          subtitle = excluded.subtitle,
          badge = excluded.badge,
          last_used_at = CURRENT_TIMESTAMP
        `,
      )
      .bind(
        `refrec_${randomUUID()}`,
        params.tenantId,
        params.userId,
        params.providerKey,
        params.referenceId,
        params.title,
        params.subtitle ?? null,
        params.badge ?? null,
      )
      .run();
  }

  async listRecent(params: {
    tenantId: string;
    userId: string;
    providerKey: string;
  }): Promise<ReferenceRecentItemEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM reference_recent_items
        WHERE tenant_id = ?
          AND user_id = ?
          AND provider_key = ?
        ORDER BY last_used_at DESC
        LIMIT 20
        `,
      )
      .bind(params.tenantId, params.userId, params.providerKey)
      .all<ReferenceRecentItemRow>();

    return (result.results ?? []).map(mapReferenceRecentItemRow);
  }

  async addFavorite(params: {
    tenantId: string;
    userId: string;
    providerKey: string;
    referenceId: string;
    title: string;
    subtitle?: string | null;
    badge?: string | null;
  }): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT OR REPLACE INTO reference_favorites (
          id,
          tenant_id,
          user_id,
          provider_key,
          reference_id,
          title,
          subtitle,
          badge
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .bind(
        `reffav_${randomUUID()}`,
        params.tenantId,
        params.userId,
        params.providerKey,
        params.referenceId,
        params.title,
        params.subtitle ?? null,
        params.badge ?? null,
      )
      .run();
  }

  async removeFavorite(params: {
    tenantId: string;
    userId: string;
    providerKey: string;
    referenceId: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `
        DELETE
        FROM reference_favorites
        WHERE tenant_id = ?
          AND user_id = ?
          AND provider_key = ?
          AND reference_id = ?
        `,
      )
      .bind(
        params.tenantId,
        params.userId,
        params.providerKey,
        params.referenceId,
      )
      .run();
  }

  async listFavorites(params: {
    tenantId: string;
    userId: string;
    providerKey: string;
  }): Promise<ReferenceFavoriteEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM reference_favorites
        WHERE tenant_id = ?
          AND user_id = ?
          AND provider_key = ?
        ORDER BY created_at DESC
        LIMIT 50
        `,
      )
      .bind(params.tenantId, params.userId, params.providerKey)
      .all<ReferenceFavoriteRow>();

    return (result.results ?? []).map(mapReferenceFavoriteRow);
  }
}