import type {
  DirectTaxCertificate,
  DirectTaxCertificateConsumption,
} from "../entities";

import type {
  CertificateConsumptionRepository,
} from "../repositories";

export interface ConsumeCertificateInput
  extends Omit<
    DirectTaxCertificateConsumption,
    "id" | "createdAt"
  > {
  id?: string;
}

function createId(): string {
  return `dtx_cert_cons_${crypto
    .randomUUID()
    .replace(/-/g, "")}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export class CertificateConsumptionService {
  constructor(
    private readonly repository:
      CertificateConsumptionRepository,
  ) {}

  async consume(
    input: ConsumeCertificateInput,
  ): Promise<DirectTaxCertificateConsumption> {

    const consumption: DirectTaxCertificateConsumption = {
      ...input,
      id: input.id ?? createId(),
      createdAt: nowIso(),
    };

    return this.repository.create(
      consumption,
    );
  }

  async getConsumedAmount(
    tenantId: string,
    certificateId: string,
  ): Promise<number> {

    return this.repository.sumActiveConsumedAmount(
      tenantId,
      certificateId,
    );
  }

  async getRemainingAmount(
    certificate: DirectTaxCertificate,
  ): Promise<number | null> {

    if (
      certificate.approvedAmountLimit ==
      null
    ) {
      return null;
    }

    const consumed =
      await this.getConsumedAmount(
        certificate.tenantId,
        certificate.id,
      );

    return Math.max(
      0,
      certificate.approvedAmountLimit -
        consumed,
    );
  }
}