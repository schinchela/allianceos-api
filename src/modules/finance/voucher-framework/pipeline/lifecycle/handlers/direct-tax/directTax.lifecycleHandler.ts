import {
  CertificateUsageRepository,
  CertificateUsageService,
} from "../../../../../compliance-engine/direct-tax-engine/certificates";

import type {
  FinancePipelineLifecycleContext,
  FinancePipelineLifecycleHandler,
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

function certificatesFromLifecycle(
  lifecycleContext: FinancePipelineLifecycleContext,
): DirectTaxCertificateReservationLike[] {
  const execution =
    lifecycleContext.execution;

  return asCertificateReservations(
    execution.directTaxCertificates ??
      execution.pipelineResults.directTax?.output
        ?.certificates,
  );
}

function postingRequestIdFromLifecycle(
  lifecycleContext: FinancePipelineLifecycleContext,
): string | null {
  const postingRequestId =
    lifecycleContext.execution.pipelineResults.posting
      ?.output?.postingRequestId;

  return typeof postingRequestId === "string"
    ? postingRequestId
    : null;
}

function dbFromLifecycle(
  lifecycleContext: FinancePipelineLifecycleContext,
): D1Database | null {
  return (
    lifecycleContext.context.metadata?.db as
      | D1Database
      | undefined
  ) ?? null;
}

function userIdFromLifecycle(
  lifecycleContext: FinancePipelineLifecycleContext,
): string | null {
  return (
    lifecycleContext.context.metadata?.userId as
      | string
      | null
      | undefined
  ) ?? null;
}

export class DirectTaxLifecycleHandler
  implements FinancePipelineLifecycleHandler
{
  readonly name = "direct-tax-lifecycle";

  supports(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): boolean {
    const directTaxMode =
      lifecycleContext.context.manifest.pipelines.directTax;

    if (
      directTaxMode !== "ENABLED" &&
      directTaxMode !== "CONFIGURABLE"
    ) {
      return false;
    }

    return (
      lifecycleContext.stage === "PIPELINE" &&
      (
        lifecycleContext.phase === "AFTER" ||
        lifecycleContext.phase === "FAILURE"
      )
    );
  }

  async handle(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): Promise<void> {
    if (lifecycleContext.phase === "AFTER") {
      await this.consume(lifecycleContext);
      return;
    }

    if (lifecycleContext.phase === "FAILURE") {
      await this.release(lifecycleContext);
    }
  }

  private async consume(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): Promise<void> {
    const db = dbFromLifecycle(lifecycleContext);

    if (!db) {
      return;
    }

    const postingRequestId =
      postingRequestIdFromLifecycle(lifecycleContext);

    if (!postingRequestId) {
      return;
    }

    const certificates =
      certificatesFromLifecycle(lifecycleContext);

    if (certificates.length === 0) {
      return;
    }

    const service =
      new CertificateUsageService(
        new CertificateUsageRepository(db),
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
            consumedBy:
              "finance-pipeline-lifecycle",
            lifecyclePhase:
              lifecycleContext.phase,
            lifecycleStage:
              lifecycleContext.stage,
            postingRequestId,
          },
        },
        userIdFromLifecycle(lifecycleContext),
      );
    }
  }

  private async release(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): Promise<void> {
    const db = dbFromLifecycle(lifecycleContext);

    if (!db) {
      return;
    }

    const certificates =
      certificatesFromLifecycle(lifecycleContext);

    if (certificates.length === 0) {
      return;
    }

    const service =
      new CertificateUsageService(
        new CertificateUsageRepository(db),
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
            releasedBy:
              "finance-pipeline-lifecycle",
            lifecyclePhase:
              lifecycleContext.phase,
            lifecycleStage:
              lifecycleContext.stage,
            releaseReason:
              "PIPELINE_FAILED",
          },
        },
        userIdFromLifecycle(lifecycleContext),
      );
    }
  }
}