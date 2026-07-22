export interface ReferenceItem {
  id: string;
  title: string;
  subtitle?: string | null;
  badge?: string | null;
  metadata?: Record<string, unknown>;
}

export interface ReferenceProviderManifest {
  key: string;
  label: string;
  description?: string;
  engineKey: string;
  searchEndpoint: string;
  getEndpoint?: string;
  canCreate?: boolean;
  createRoute?: string;
}

export interface ReferenceRecentItemEntity {
  id: string;
  tenantId: string;
  userId: string;
  providerKey: string;
  referenceId: string;
  title: string;
  subtitle: string | null;
  badge: string | null;
  lastUsedAt: string;
  createdAt: string;
}

export interface ReferenceFavoriteEntity {
  id: string;
  tenantId: string;
  userId: string;
  providerKey: string;
  referenceId: string;
  title: string;
  subtitle: string | null;
  badge: string | null;
  createdAt: string;
}

export interface ReferenceRecentItemRow {
  id: string;
  tenant_id: string;
  user_id: string;
  provider_key: string;
  reference_id: string;
  title: string;
  subtitle: string | null;
  badge: string | null;
  last_used_at: string;
  created_at: string;
}

export interface ReferenceFavoriteRow {
  id: string;
  tenant_id: string;
  user_id: string;
  provider_key: string;
  reference_id: string;
  title: string;
  subtitle: string | null;
  badge: string | null;
  created_at: string;
}

export function mapReferenceRecentItemRow(
  row: ReferenceRecentItemRow,
): ReferenceRecentItemEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    userId: row.user_id,
    providerKey: row.provider_key,
    referenceId: row.reference_id,
    title: row.title,
    subtitle: row.subtitle,
    badge: row.badge,
    lastUsedAt: row.last_used_at,
    createdAt: row.created_at,
  };
}

export function mapReferenceFavoriteRow(
  row: ReferenceFavoriteRow,
): ReferenceFavoriteEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    userId: row.user_id,
    providerKey: row.provider_key,
    referenceId: row.reference_id,
    title: row.title,
    subtitle: row.subtitle,
    badge: row.badge,
    createdAt: row.created_at,
  };
}