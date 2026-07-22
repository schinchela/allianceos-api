import type {
  DirectTaxCertificate,
} from "../entities";

import type {
  CertificateRepository,
  CertificateSearchFilters,
} from "../repositories";

export interface CreateCertificateInput
  extends Omit<
    DirectTaxCertificate,
    "id" | "createdAt" | "updatedAt" | "status"
  > {
  id?: string;
  status?: DirectTaxCertificate["status"];
}

function createId(): string {
  return `dtx_cert_${crypto.randomUUID().replace(/-/g, "")}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export class CertificateService {
  constructor(
    private readonly repository: CertificateRepository,
  ) {}

  async create(
    input: CreateCertificateInput,
  ): Promise<DirectTaxCertificate> {
    const now = nowIso();

    const certificate: DirectTaxCertificate = {
      ...input,
      id: input.id ?? createId(),
      status: input.status ?? "ACTIVE",
      createdAt: now,
      updatedAt: now,
    };

    return this.repository.create(certificate);
  }

  async update(
    certificate: DirectTaxCertificate,
  ): Promise<DirectTaxCertificate> {
    return this.repository.update({
      ...certificate,
      updatedAt: nowIso(),
    });
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<DirectTaxCertificate | null> {
    return this.repository.findById(tenantId, id);
  }

  async search(
    filters: CertificateSearchFilters,
  ): Promise<DirectTaxCertificate[]> {
    return this.repository.search(filters);
  }

  async findActiveCertificates(
    filters: CertificateSearchFilters,
  ): Promise<DirectTaxCertificate[]> {
    return this.repository.search({
      ...filters,
      status: "ACTIVE",
    });
  }
}