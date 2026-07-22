import type { ReferenceItem } from "../entities/reference.entity";

export interface ReferenceSearchRequest {
  provider: string;
  query: string;
  limit?: number;
}

export interface ReferenceSearchResponse {
  items: ReferenceItem[];
}

export interface ReferenceRecentRequest {
  provider: string;
}

export interface ReferenceFavoriteRequest {
  provider: string;
}

export interface ReferenceUsageRequest {
  provider: string;
  referenceId: string;
  title: string;
  subtitle?: string | null;
  badge?: string | null;
}

export interface ReferenceFavoriteToggleRequest {
  provider: string;
  referenceId: string;
  title: string;
  subtitle?: string | null;
  badge?: string | null;
}

export interface ReferenceProviderRegistration {
  key: string;
  label: string;
  engineKey: string;

  search: (
    tenantId: string,
    query: string,
    limit: number,
  ) => Promise<ReferenceItem[]>;

  getById?: (
    tenantId: string,
    id: string,
  ) => Promise<ReferenceItem | null>;

  canCreate?: boolean;

  createRoute?: string;
}