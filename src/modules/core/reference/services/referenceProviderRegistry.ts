import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../../shared/http/httpError";

import type {
  ReferenceItem,
  ReferenceProviderManifest,
} from "../entities/reference.entity";

export interface ReferenceProvider {
  key: string;
  label: string;
  description?: string;
  engineKey: string;

  canCreate?: boolean;
  createRoute?: string;

  search: (
    tenantId: string,
    query: string,
    limit: number,
  ) => Promise<ReferenceItem[]>;

  getById?: (
    tenantId: string,
    id: string,
  ) => Promise<ReferenceItem | null>;
}

function normalizeProviderKey(
  value: string,
): string {
  const normalized =
    value.trim().toLowerCase();

  if (!normalized) {
    throw new ValidationError(
      "Reference provider key is required.",
      {
        code:
          "REFERENCE_PROVIDER_KEY_REQUIRED",
      },
    );
  }

  if (
    !/^[a-z0-9][a-z0-9._-]*$/.test(
      normalized,
    )
  ) {
    throw new ValidationError(
      "Reference provider key contains invalid characters.",
      {
        code:
          "REFERENCE_PROVIDER_KEY_INVALID",
        details: {
          providerKey: value,
        },
      },
    );
  }

  return normalized;
}

class ReferenceProviderRegistry {
  private readonly providers =
    new Map<
      string,
      ReferenceProvider
    >();

  register(
    provider: ReferenceProvider,
  ): void {
    const key =
      normalizeProviderKey(
        provider.key,
      );

    if (
      this.providers.has(key)
    ) {
      throw new ConflictError(
        `Reference provider '${key}' is already registered.`,
        {
          code:
            "REFERENCE_PROVIDER_DUPLICATE",
          details: {
            providerKey: key,
          },
        },
      );
    }

    this.providers.set(key, {
      ...provider,
      key,
    });
  }

  unregister(key: string): void {
    const normalized =
      normalizeProviderKey(key);

    this.providers.delete(
      normalized,
    );
  }

  get(
    key: string,
  ): ReferenceProvider {
    const normalized =
      normalizeProviderKey(key);

    const provider =
      this.providers.get(normalized);

    if (!provider) {
      throw new NotFoundError(
        `Reference provider '${normalized}' is not registered.`,
        {
          code:
            "REFERENCE_PROVIDER_NOT_FOUND",
          details: {
            providerKey: normalized,
          },
        },
      );
    }

    return provider;
  }

  has(key: string): boolean {
    const normalized =
      key.trim().toLowerCase();

    if (!normalized) {
      return false;
    }

    return this.providers.has(
      normalized,
    );
  }

  list(): ReferenceProviderManifest[] {
    return Array.from(
      this.providers.values(),
    )
      .map(
        (
          provider,
        ): ReferenceProviderManifest => ({
          key: provider.key,
          label: provider.label,
          description:
            provider.description,
          engineKey:
            provider.engineKey,

          searchEndpoint:
            "/core/reference/search",

          getEndpoint:
            provider.getById
              ? `/core/reference/${provider.key}`
              : undefined,

          canCreate:
            provider.canCreate,

          createRoute:
            provider.createRoute,
        }),
      )
      .sort((left, right) =>
        left.label.localeCompare(
          right.label,
        ),
      );
  }

  clear(): void {
    this.providers.clear();
  }
}

export const referenceProviderRegistry =
  new ReferenceProviderRegistry();