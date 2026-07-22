/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTax.service.ts
 *
 * Package:
 * DTX-046G-E
 */

import type {
  ComplianceCalculationInput,
  ComplianceDecision,
} from "../../entities";

import {
  CertificateUsageRepository,
  CertificateUsageService,
} from "../certificates";

import type {
  DirectTaxDecision,
  DirectTaxResult,
} from "../entities";

import type {
  DirectTaxCertificateReservation,
  DirectTaxPipelineResult,
} from "../pipeline";

import {
  directTaxRegistry,
} from "../registry";

type LegislativeMetadata = {
  challanCode?: string | null;
  sectionReference?: string | null;
  legacySectionReference?: string | null;
  paymentNatureCode?: string | null;
  returnForm?: string | null;
  statementType?: string | null;
};

type CertificateEvaluationMetadata = {
  certificateApplicable?: boolean;
  validationResult?: {
    valid?: boolean;
    effectiveRatePercent?: number | null;
    certificate?: {
      id?: string;
      certificateNumber?: string;
      effectiveTo?: string | null;
    };
  };
};

type SourceMetadata = {
  sourceEngine?: string | null;
  sourceDocumentType?: string | null;
  sourceDocumentId?: string | null;
  sourceLineId?: string | null;
  sourceDocumentNumber?: string | null;
  sourceDocumentDate?: string | null;
};

function asRecord(
  value: unknown,
): Record<string, unknown> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return {};
  }

  return value as Record<string, unknown>;
}

function asLegislativeMetadata(
  value: unknown,
): LegislativeMetadata {
  return asRecord(value) as LegislativeMetadata;
}

function asCertificateEvaluationMetadata(
  value: unknown,
): CertificateEvaluationMetadata {
  return asRecord(value) as CertificateEvaluationMetadata;
}

function asSourceMetadata(
  value: unknown,
): SourceMetadata {
  return asRecord(value) as SourceMetadata;
}

function periodFromInput(
  input: ComplianceCalculationInput,
): string {
  return input.context.transactionDate;
}

function periodToInput(
  input: ComplianceCalculationInput,
): string {
  return input.context.transactionDate;
}

function sourceLineIdFromInput(
  input: ComplianceCalculationInput,
): string | null {
  const firstLine = input.lines[0];

  return firstLine?.lineId ?? null;
}

export class DirectTaxService {
  constructor(
    private readonly db?: D1Database,
  ) {}

  async determine(
    input: ComplianceCalculationInput,
  ): Promise<DirectTaxResult> {
    const provider =
      directTaxRegistry.resolve(input);

    return provider.determine(
      input,
      {
        db: this.db,
      },
    );
  }

  async determinePipeline(
    input: ComplianceCalculationInput,
  ): Promise<DirectTaxPipelineResult<DirectTaxResult>> {
    const determination =
      await this.determine(input);

    return this.buildPipelineResult(
      input,
      determination,
    );
  }

  async determineDecision(
    input: ComplianceCalculationInput,
  ): Promise<
    ComplianceDecision<DirectTaxDecision>
  > {
    const result =
      await this.determine(input);

    const decision: DirectTaxDecision = {
      status: result.applicable
        ? "SUCCESS"
        : "NO_RULE_MATCHED",

      input,

      result,

      explanation:
        (result.metadata?.explanation as string[]) ??
        [],

      legalBasis:
        (result.metadata?.legalBasis as string[]) ??
        [],

      trace:
        (result.metadata?.trace as unknown[]) ??
        [],

      metadata:
        (result.metadata as Record<
          string,
          unknown
        >) ?? {},
    };

    return {
      decision,
      legalBasis: {
        countryCode: result.countryCode,
        lawCode: result.lawCode,
        lawVersion: result.lawVersion,
        sectionReference: null,
        ruleReference: null,
        notificationReference: null,
        circularReference: null,
        caseLawReference: null,
      },
      confidence: result.applicable ? 1 : 0,
      explanation: result.applicable
        ? "Direct Tax rule matched."
        : "No applicable Direct Tax rule matched.",
      trace: [],
      warnings: [],
      metadata: {
        providerCode:
          result.providerCode,
        lawCode:
          result.lawCode,
        lawVersion:
          result.lawVersion,
        ...result.metadata,
      },
    };
  }

  listProviders() {
    return directTaxRegistry
      .list()
      .map(
        (provider) => provider.info,
      );
  }

  private async buildPipelineResult(
    input: ComplianceCalculationInput,
    determination: DirectTaxResult,
  ): Promise<DirectTaxPipelineResult<DirectTaxResult>> {
    const legislation =
      asLegislativeMetadata(
        determination.metadata?.legislation,
      );

    const taxAmount =
      determination.calculation?.taxAmount ?? 0;

    const taxableAmount =
      determination.calculation?.taxableAmount ?? 0;

    const rate =
      determination.calculation?.ratePercent ??
      determination.rate?.ratePercent ??
      0;

    const paymentNatureCode =
      determination.classification?.paymentNatureCode ??
      legislation.paymentNatureCode ??
      "UNKNOWN";

    const sectionReference =
      legislation.sectionReference ??
      "UNRESOLVED";

    const legacySectionReference =
      legislation.legacySectionReference ?? null;

    const partyId =
      typeof input.recipient?.partyId === "string"
        ? input.recipient.partyId
        : typeof input.supplier?.partyId === "string"
          ? input.supplier.partyId
          : null;

    const applicable =
      determination.applicable &&
      taxableAmount > 0;

    const certificates =
      await this.buildCertificateReservations(
        input,
        determination,
        taxableAmount,
        rate,
      );

    return {
      determination,

      certificates,

      withholding:
        applicable &&
        determination.withholdingRequired &&
        taxAmount > 0
          ? [
              {
                withholdingType:
                  determination.taxNature,
                sectionReference,
                legacySectionReference,
                paymentNatureCode,
                amount: taxAmount,
                rate,
                partyId,
                metadata: {
                  taxableAmount,
                  providerCode:
                    determination.providerCode,
                  classification:
                    determination.classification,
                },
              },
            ]
          : [],

      collection:
        applicable &&
        determination.collectionRequired &&
        taxAmount > 0
          ? [
              {
                collectionType:
                  determination.taxNature,
                sectionReference,
                legacySectionReference,
                amount: taxAmount,
                rate,
                partyId,
                metadata: {
                  taxableAmount,
                  providerCode:
                    determination.providerCode,
                  classification:
                    determination.classification,
                  paymentNatureCode,
                },
              },
            ]
          : [],

      challans:
        applicable &&
        taxAmount > 0 &&
        legislation.challanCode
          ? [
              {
                challanCode:
                  legislation.challanCode,
                sectionReference,
                legacySectionReference,
                paymentNatureCode,
                periodFrom:
                  periodFromInput(input),
                periodTo:
                  periodToInput(input),
                partyId,
                amount: taxAmount,
                metadata: {
                  taxableAmount,
                  providerCode:
                    determination.providerCode,
                  taxNature:
                    determination.taxNature,
                },
              },
            ]
          : [],

      returns:
        applicable &&
        legislation.returnForm
          ? [
              {
                returnType:
                  legislation.statementType ??
                  "DIRECT_TAX_RETURN",
                formCode:
                  legislation.returnForm,
                sectionReference,
                legacySectionReference,
                periodFrom:
                  periodFromInput(input),
                periodTo:
                  periodToInput(input),
                metadata: {
                  providerCode:
                    determination.providerCode,
                  challanCode:
                    legislation.challanCode ?? null,
                  paymentNatureCode,
                  taxableAmount,
                  taxAmount,
                },
              },
            ]
          : [],

      metadata: {
        providerCode:
          determination.providerCode,
        countryCode:
          determination.countryCode,
        lawCode:
          determination.lawCode,
        lawVersion:
          determination.lawVersion,
        applicable:
          determination.applicable,
        taxNature:
          determination.taxNature,
        withholdingRequired:
          determination.withholdingRequired,
        collectionRequired:
          determination.collectionRequired,
        certificateReservationCount:
          certificates.length,
      },
    };
  }

  private async buildCertificateReservations(
    input: ComplianceCalculationInput,
    determination: DirectTaxResult,
    taxableAmount: number,
    rate: number,
  ): Promise<DirectTaxCertificateReservation[]> {
    const certificateEvaluation =
      asCertificateEvaluationMetadata(
        determination.metadata?.certificate,
      );

    const validation =
      certificateEvaluation.validationResult;

    const certificate =
      validation?.certificate;

    if (
      !certificateEvaluation.certificateApplicable ||
      !validation?.valid ||
      !certificate?.id ||
      !certificate.certificateNumber ||
      taxableAmount <= 0
    ) {
      return [];
    }

    const baseReservation: DirectTaxCertificateReservation = {
      certificateId: certificate.id,
      certificateNumber:
        certificate.certificateNumber,
      reservationReference: null,
      reservedAmount: taxableAmount,
      effectiveRate:
        validation.effectiveRatePercent ??
        rate,
      expiresOn:
        certificate.effectiveTo ?? null,
      metadata: {
        providerCode:
          determination.providerCode,
        countryCode:
          determination.countryCode,
        lawCode:
          determination.lawCode,
        lawVersion:
          determination.lawVersion,
        taxNature:
          determination.taxNature,
        classification:
          determination.classification,
      },
    };

    if (!this.db) {
      return [baseReservation];
    }

    const source =
      asSourceMetadata(input.metadata);

    const sourceDocumentType =
      source.sourceDocumentType ??
      input.transactionType;

    const sourceDocumentId =
      source.sourceDocumentId;

    if (!sourceDocumentId) {
      return [baseReservation];
    }

    const service =
      new CertificateUsageService(
        new CertificateUsageRepository(this.db),
      );

    const reservation =
      await service.reserve(
        {
          tenantId: input.context.tenantId,
          financeTenantId:
            input.context.financeTenantId,
          organizationId:
            input.context.organizationId,

          certificateId:
            certificate.id,

          sourceDocumentType:
            sourceDocumentType,

          sourceDocumentId,

          sourceLineId:
            source.sourceLineId ??
            sourceLineIdFromInput(input),

          reservedAmount:
            taxableAmount,

          metadata: {
            ...baseReservation.metadata,
            sourceEngine:
              source.sourceEngine ?? null,
            sourceDocumentNumber:
              source.sourceDocumentNumber ?? null,
            sourceDocumentDate:
              source.sourceDocumentDate ?? null,
          },
        },
        input.context.userId ?? null,
      );

    return [
      {
        ...baseReservation,
        reservationReference:
          reservation.reservationReference,
        metadata: {
          ...(baseReservation.metadata ?? {}),
          usageId: reservation.id,
          sourceDocumentType,
          sourceDocumentId,
        },
      },
    ];
  }
}