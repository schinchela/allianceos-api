import {
  CertificateUsageRepository,
  CertificateUsageService,
} from "../../../compliance-engine/direct-tax-engine/certificates";

import type {
  FinancePipelineExecution,
} from "../../entities";

type DirectTaxCertificateReservationLike = {
  reservationReference?: string | null;
  certificateId?: string | null;
  reservedAmount?: number | null;
  metadata?: Record<string, unknown>;
};

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function asCertificateReservations(
  value: unknown,
): DirectTaxCertificateReservationLike[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(isRecord)
    .map((item) => ({
      reservationReference:
        typeof item.reservationReference === "string"
          ? item.reservationReference
          : null,
      certificateId:
        typeof item.certificateId === "string"
          ? item.certificateId
          : null,
      reservedAmount:
        typeof item.reservedAmount === "number"
          ? item.reservedAmount
          : Number(item.reservedAmount ?? 0),
      metadata:
        isRecord(item.metadata)
          ? item.metadata
          : undefined,
    }))
    .filter(
      (item) =>
        Boolean(item.reservationReference) &&
        Number(item.reservedAmount ?? 0) > 0,
    );
}

function postingRequestIdFromExecution(
  execution: FinancePipelineExecution,
): string | null {
  const postingRequestId =
    execution.pipelineResults.posting?.output
      ?.postingRequestId;

  return typeof postingRequestId === "string"
    ? postingRequestId
    : null;
}

function directTaxCertificatesFromExecution(
  execution: FinancePipelineExecution,
): DirectTaxCertificateReservationLike[] {
  return asCertificateReservations(
    execution.directTaxCertificates ??
      execution.pipelineResults.directTax?.output
        ?.certificates,
  );
}

export async function consumeDirectTaxCertificateReservations(
  params: {
    db: D1Database;
    execution: FinancePipelineExecution;
    userId?: string | null;
  },
): Promise<void> {
  const postingRequestId =
    postingRequestIdFromExecution(params.execution);

  if (!postingRequestId) {
    return;
  }

  const certificates =
    directTaxCertificatesFromExecution(params.execution);

  if (certificates.length === 0) {
    return;
  }

  const service =
    new CertificateUsageService(
      new CertificateUsageRepository(params.db),
    );

  for (const certificate of certificates) {
    if (!certificate.reservationReference) {
      continue;
    }

    await service.consume(
      {
        reservationReference:
          certificate.reservationReference,
        postingRequestId,
        consumedAmount:
          Number(certificate.reservedAmount ?? 0),
        metadata: {
          ...(certificate.metadata ?? {}),
          consumedBy: "voucher-framework",
          postingRequestId,
        },
      },
      params.userId ?? null,
    );
  }
}

export async function releaseDirectTaxCertificateReservations(
  params: {
    db: D1Database;
    execution: FinancePipelineExecution;
    userId?: string | null;
    reason: string;
  },
): Promise<void> {
  const certificates =
    directTaxCertificatesFromExecution(params.execution);

  if (certificates.length === 0) {
    return;
  }

  const service =
    new CertificateUsageService(
      new CertificateUsageRepository(params.db),
    );

  for (const certificate of certificates) {
    if (!certificate.reservationReference) {
      continue;
    }

    await service.release(
      {
        reservationReference:
          certificate.reservationReference,
        metadata: {
          ...(certificate.metadata ?? {}),
          releasedBy: "voucher-framework",
          releaseReason: params.reason,
        },
      },
      params.userId ?? null,
    );
  }
}