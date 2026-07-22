/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Pipeline
 *
 * File:
 * certificatePipeline.stage.ts
 *
 * Package:
 * DTX-048B
 */

import type {
  DirectTaxPipelineStage,
} from "../pipelineStage.types";

import type {
  DirectTaxProviderContext,
} from "../../../entities";

import {
  D1CertificateRepository,
  CertificateService,
  certificateEngine,
} from "../../../certificates";

import type {
  CertificateStageInput,
  CertificateStageOutput,
} from "./certificateStage.types";

function metadataString(
  input: CertificateStageInput,
  key: string,
): string | undefined {
  const value =
    input.input.metadata?.[key];

  return typeof value === "string"
    ? value
    : undefined;
}

function transactionAmount(
  input: CertificateStageInput,
): number {
  return input.input.lines.reduce(
    (total, line) =>
      total + line.taxableAmount,
    0,
  );
}

export class CertificatePipelineStage
  implements
    DirectTaxPipelineStage<
      CertificateStageInput,
      CertificateStageOutput
    >
{
  readonly stageName =
    "CERTIFICATE";

  async execute(
    input: CertificateStageInput,
    context: DirectTaxProviderContext,
  ): Promise<CertificateStageOutput> {
    if (!context.db) {
      return {
        certificateEvaluated: false,
        certificateApplicable: false,
        reason:
          "Certificate evaluation skipped because database context is not available.",
      };
    }

    if (
      !input.threshold.thresholdApplicable ||
      !input.threshold.thresholdExceeded
    ) {
      return {
        certificateEvaluated: false,
        certificateApplicable: false,
        reason:
          "Certificate evaluation skipped because threshold was not exceeded.",
      };
    }

    const service =
      new CertificateService(
        new D1CertificateRepository(
          context.db,
        ),
      );

    const certificates =
  await service.findActiveCertificates({
    tenantId:
      input.input.context.tenantId,
    financeTenantId:
      input.input.context.financeTenantId,
    organizationId:
      input.input.context.organizationId,
    pan:
      metadataString(input, "pan"),
    withholdingCode:
      input.classification.withholdingCode,
    paymentNatureCode:
      input.classification.paymentNatureCode,
  });

    for (const certificate of certificates) {
      const validation =
        certificateEngine.validate({
          certificate,
          transactionDate:
            input.input.context.transactionDate,
          transactionAmount:
            transactionAmount(input),
          paymentNatureCode:
            input.classification.paymentNatureCode,
          withholdingCode:
            input.classification.withholdingCode,
          pan:
            metadataString(input, "pan"),
        });

      if (validation.valid) {
        return {
          certificateEvaluated: true,
          certificateApplicable: true,
          validationResult:
            validation,
          reason:
            "Valid Direct Tax certificate found and applied.",
          metadata: {
            certificate,
            validation,
          },
        };
      }
    }

    return {
      certificateEvaluated: true,
      certificateApplicable: false,
      reason:
        "No valid Direct Tax certificate found for this transaction.",
      metadata: {
        candidateCount:
          certificates.length,
      },
    };
  }
}