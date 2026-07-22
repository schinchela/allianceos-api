import type {
  StatutoryLiability,
} from "../entities";
import {
  StatutoryLiabilityRepository,
} from "../repositories/statutoryLiability.repository";
import {
  StatutorySettlementInstructionRepository,
} from "../repositories/statutorySettlementInstruction.repository";
import {
  StatutorySettlementService,
} from "./statutorySettlement.service";

export class StatutorySettlementInstructionService {
  constructor(
    private readonly liabilityRepository:
      StatutoryLiabilityRepository,
    private readonly instructionRepository:
      StatutorySettlementInstructionRepository,
    private readonly generator:
      StatutorySettlementService,
  ) {}

  list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    status?: string | null;
  }) {
    return this.instructionRepository.list(
      params,
    );
  }

  getById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }) {
    return this.instructionRepository.getById(
      params,
    );
  }

  listEvents(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    instructionId: string;
  }) {
    return this.instructionRepository.listEvents(
      params,
    );
  }

  linkPaymentVoucher(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    instructionId: string;
    paymentVoucherId: string;
    referenceNumber?: string | null;
    userId: string | null;
  }) {
    return this.instructionRepository.linkPaymentVoucher(
      params,
    );
  }

  updateLifecycle(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    instructionId: string;
    status:
      | "PAID"
      | "FAILED"
      | "CANCELLED";
    referenceNumber?: string | null;
    remarks?: string | null;
    payload?: unknown;
    userId: string | null;
  }) {
    return this.instructionRepository.updateLifecycle(
      params,
    );
  }

  async generateAndPersist(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    liabilityIds: string[];
    metadata?: Record<string, unknown>;
    userId: string | null;
  }) {
    if (!params.liabilityIds.length) {
      throw new Error(
        "Select at least one statutory liability.",
      );
    }

    const liabilities: StatutoryLiability[] = [];

    for (const id of params.liabilityIds) {
      const liability =
        await this.liabilityRepository.getById({
          tenantId: params.tenantId,
          financeTenantId:
            params.financeTenantId,
          organizationId:
            params.organizationId,
          id,
        });

      if (!liability) {
        throw new Error(
          `Statutory liability ${id} was not found.`,
        );
      }

      if (
        ![
          "OPEN",
          "PARTIALLY_ALLOCATED",
        ].includes(liability.status)
      ) {
        throw new Error(
          `${liability.liabilityName} is not available for settlement.`,
        );
      }

      liabilities.push(liability);
    }

    const first = liabilities[0];

    if (
      liabilities.some(
        (liability) =>
          liability.adapterCode !==
            first.adapterCode ||
          liability.countryCode !==
            first.countryCode ||
          liability.regime !==
            first.regime ||
          liability.currencyCode !==
            first.currencyCode,
      )
    ) {
      throw new Error(
        "A settlement instruction can contain liabilities from only one provider, regime and currency.",
      );
    }

    const instruction =
      await this.generator.generate({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        financialYearId:
          params.financialYearId,
        liabilities,
        metadata: params.metadata,
      });

    if (!instruction.generated) {
      throw new Error(
        instruction.reason ||
          "The statutory provider did not generate a settlement instruction.",
      );
    }

    return this.instructionRepository.create({
      tenantId: params.tenantId,
      financeTenantId:
        params.financeTenantId,
      organizationId:
        params.organizationId,
      financialYearId:
        params.financialYearId,
      countryCode:
        instruction.countryCode,
      regime: first.regime,
      adapterCode:
        instruction.adapterCode,
      jurisdictionCode:
        first.jurisdictionCode,
      periodFrom: liabilities.reduce(
        (value, liability) =>
          liability.periodFrom < value
            ? liability.periodFrom
            : value,
        first.periodFrom,
      ),
      periodTo: liabilities.reduce(
        (value, liability) =>
          liability.periodTo > value
            ? liability.periodTo
            : value,
        first.periodTo,
      ),
      dueDate: liabilities.reduce(
        (value, liability) =>
          liability.dueDate < value
            ? liability.dueDate
            : value,
        first.dueDate,
      ),
      totalAmount: liabilities.reduce(
        (total, liability) =>
          total +
          Number(
            liability.outstandingAmount ||
              0,
          ),
        0,
      ),
      currencyCode:
        first.currencyCode,
      paymentReference:
        instruction.paymentReference,
      providerReason:
        instruction.reason,
      providerPayload:
        instruction.payload,
      metadata:
        instruction.metadata,
      liabilityIds:
        liabilities.map(
          (liability) => liability.id,
        ),
      userId: params.userId,
    });
  }
}
