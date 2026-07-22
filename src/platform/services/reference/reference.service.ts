import type {
  ReferenceItem,
  ReferenceLookupManifest,
} from "../../sdk/platform-sdk/reference";

import { referenceProviderRegistry } from "./referenceProviderRegistry";

export class ReferenceService {
  listProviders(): ReferenceLookupManifest[] {
    return referenceProviderRegistry.list();
  }

  async search(options: {
    provider: string;
    tenantId: string;
    query: string;
    limit?: number;
  }): Promise<ReferenceItem[]> {
    const provider = referenceProviderRegistry.get(options.provider);

    return provider.search({
      tenantId: options.tenantId,
      query: options.query,
      limit: options.limit ?? 20,
    });
  }

  async getById(options: {
    provider: string;
    tenantId: string;
    id: string;
  }): Promise<ReferenceItem | null> {
    const provider = referenceProviderRegistry.get(options.provider);

    if (!provider.getById) {
      return null;
    }

    return provider.getById(
      options.tenantId,
      options.id,
    );
  }

  hasProvider(key: string): boolean {
    return referenceProviderRegistry.has(key);
  }

  getProviderManifest(
    key: string,
  ): ReferenceLookupManifest {
    return referenceProviderRegistry.get(key).manifest;
  }
}

export const referenceService =
  new ReferenceService();