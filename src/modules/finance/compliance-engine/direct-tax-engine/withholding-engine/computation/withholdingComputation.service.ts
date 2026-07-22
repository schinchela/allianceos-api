import {
  D1DirectTaxThresholdRepository,
  DirectTaxThresholdService,
} from "../threshold";

import {
  D1DirectTaxRateRepository,
  DirectTaxRateService,
} from "../rate";

import {
  D1DirectTaxPanRepository,
  DirectTaxPanService,
} from "../pan-engine";

import {
  D1DirectTaxWithholdingCertificateRepository,
  DirectTaxCertificateService,
} from "../certificate-engine";

import {
  DirectTaxEffectiveRateService,
} from "../effective-rate";

import {
  DirectTaxCalculationService,
} from "../tax-calculator";

import type {
  DirectTaxWithholdingComputationInput,
  DirectTaxWithholdingComputationResult,
} from "./withholdingComputation.types";

export class DirectTaxWithholdingComputationService {
  constructor(
    private readonly db: D1Database,
  ) {}

  async compute(
    input: DirectTaxWithholdingComputationInput,
  ): Promise<DirectTaxWithholdingComputationResult> {
    const thresholdService =
      new DirectTaxThresholdService(
        new D1DirectTaxThresholdRepository(this.db),
      );

    const rateService =
      new DirectTaxRateService(
        new D1DirectTaxRateRepository(this.db),
      );

    const panService =
      new DirectTaxPanService(
        new D1DirectTaxPanRepository(this.db),
      );

    const certificateService =
      new DirectTaxCertificateService(
        new D1DirectTaxWithholdingCertificateRepository(this.db),
      );

    const effectiveRateService =
      new DirectTaxEffectiveRateService();

    const calculationService =
      new DirectTaxCalculationService();

    const threshold =
      await thresholdService.evaluate({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        financialYearId: input.financialYearId,
        transactionDate: input.transactionDate,
        transactionAmount: input.transactionAmount,
        sectionReference: input.sectionReference,
        paymentNatureCode: input.paymentNatureCode,
        withholdingCode: input.withholdingCode,
        taxDirection: input.taxDirection,
        currencyCode: input.currencyCode,
        partyId: input.partyId ?? null,
        partyName: input.partyName ?? null,
        pan: input.pan ?? null,
        tan: input.tan ?? null,
        residency: input.residency ?? null,
        threshold: input.threshold,
        metadata: input.metadata,
      });

    const rate =
      await rateService.resolve({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        sectionReference: input.sectionReference,
        withholdingCode: input.withholdingCode,
        paymentNatureCode: input.paymentNatureCode,
        transactionDate: input.transactionDate,
        resident: input.resident,
        isCompany: input.isCompany,
        metadata: input.metadata,
      });

    const pan =
      await panService.evaluate({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        pan: input.pan ?? null,
        transactionDate: input.transactionDate,
        sectionReference: input.sectionReference,
        statutoryRatePercent: rate.rate,
        metadata: input.metadata,
      });

    const certificate =
      await certificateService.resolve({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        financialYearId: input.financialYearId,
        partyId: input.partyId ?? null,
        pan: input.pan ?? null,
        withholdingCode: input.withholdingCode,
        paymentNatureCode: input.paymentNatureCode,
        transactionDate: input.transactionDate,
        transactionAmount: threshold.amountSubjectToTax,
        statutoryRatePercent: rate.rate,
        metadata: input.metadata,
      });

    const effectiveRate =
      effectiveRateService.resolve({
        rate,
        pan,
        certificate,
        metadata: input.metadata,
      });

    const calculation =
      calculationService.calculate({
        transactionAmount: input.transactionAmount,
        taxableAmount: threshold.amountSubjectToTax,
        effectiveRatePercent:
          threshold.thresholdSatisfied
            ? effectiveRate.effectiveRatePercent
            : 0,
        roundOff: input.roundOff,
        currencyCode: input.currencyCode,
        metadata: input.metadata,
      });

    const applicable =
      threshold.thresholdSatisfied &&
      calculation.roundedTaxAmount > 0;

    return {
      applicable,
      threshold,
      rate,
      pan,
      certificate,
      effectiveRate,
      calculation,
      withholdingCode: input.withholdingCode,
      paymentNatureCode: input.paymentNatureCode,
      sectionReference: input.sectionReference,
      currencyCode: input.currencyCode,
      reason:
        applicable
          ? "Direct Tax withholding computation completed and tax is applicable."
          : "Direct Tax withholding computation completed and no tax is payable.",
      metadata: input.metadata,
    };
  }
}