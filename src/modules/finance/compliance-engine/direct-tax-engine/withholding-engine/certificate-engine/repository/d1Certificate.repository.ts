import {
  D1CertificateRepository,
} from "../../../certificates";

import type {
  DirectTaxCertificate,
} from "../../../certificates";

import type {
  DirectTaxCertificateQuery,
  DirectTaxCertificateRepository,
} from "./certificate.repository";

export class D1DirectTaxWithholdingCertificateRepository
  implements DirectTaxCertificateRepository
{
  constructor(
    private readonly db: D1Database,
  ) {}

  async findApplicableCertificate(
    query: DirectTaxCertificateQuery,
  ): Promise<DirectTaxCertificate | null> {
    const repository =
      new D1CertificateRepository(this.db);

    const certificates =
      await repository.search({
        tenantId: query.tenantId,
        financeTenantId: query.financeTenantId,
        organizationId: query.organizationId,
        financialYearId: query.financialYearId,
        partyId: query.partyId ?? undefined,
        pan: query.pan ?? undefined,
        withholdingCode: query.withholdingCode,
        paymentNatureCode: query.paymentNatureCode,
        status: "ACTIVE",
      });

    const applicable =
      certificates.find((certificate) => {
        return (
          certificate.effectiveFrom <=
            query.transactionDate &&
          certificate.effectiveTo >=
            query.transactionDate
        );
      });

    return applicable ?? null;
  }
}