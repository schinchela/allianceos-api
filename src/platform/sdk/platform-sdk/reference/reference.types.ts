export interface ReferenceItem {
  id: string;

  title: string;

  subtitle?: string | null;

  badge?: string | null;

  metadata?: Record<string, unknown>;
}

export interface ReferenceSearchOptions {
  tenantId: string;

  query: string;

  limit?: number;
}

export interface ReferenceLookupManifest {
  key: string;

  label: string;

  description?: string;

  engineKey: string;

  canCreate: boolean;

  createRoute?: string;
}

export interface ReferenceProvider {
  readonly manifest: ReferenceLookupManifest;

  search(
    options: ReferenceSearchOptions,
  ): Promise<ReferenceItem[]>;

  getById?(
    tenantId: string,
    id: string,
  ): Promise<ReferenceItem | null>;
}