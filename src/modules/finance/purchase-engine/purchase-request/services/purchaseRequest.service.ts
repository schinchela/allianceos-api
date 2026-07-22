import {
  defaultPurchaseRequestAdapter,
  type PurchaseRequestAdapter,
} from "../adapters";
import {
  PurchaseRequestRules,
  type PurchaseRequestRuleResult,
} from "../business-rules";
import type {
  ConvertPurchaseRequestInput,
  CreatePurchaseRequestInput,
  PurchaseRequest,
  PurchaseRequestConversionResult,
  PurchaseRequestStatus,
  TransitionPurchaseRequestInput,
  UpdatePurchaseRequestInput,
} from "../entities";
import { PurchaseRequestRepository } from "../repositories";
import { PurchaseRequestValidator } from "../validators";

type D1Database =
  ConstructorParameters<
    typeof PurchaseRequestRepository
  >[0];

export class PurchaseRequestService {
  private readonly repository:
    PurchaseRequestRepository;

  constructor(
    db: D1Database,
    private readonly adapter:
      PurchaseRequestAdapter =
        defaultPurchaseRequestAdapter
  ) {
    this.repository =
      new PurchaseRequestRepository(db);
  }

  async create(
    input: CreatePurchaseRequestInput
  ): Promise<{
    purchaseRequest: PurchaseRequest;
    ruleResult: PurchaseRequestRuleResult;
  }> {
    const validationErrors =
      PurchaseRequestValidator.validateCreate(
        input
      );

    if (validationErrors.length > 0) {
      throw new Error(
        validationErrors.join(" ")
      );
    }

    const adapterErrors =
      await this.adapter.validateCreate?.(
        input
      );

    if (
      adapterErrors &&
      adapterErrors.length > 0
    ) {
      throw new Error(
        adapterErrors.join(" ")
      );
    }

    const ruleResult =
      PurchaseRequestRules.evaluateCreate(
        input
      );

    if (!ruleResult.passed) {
      throw new Error(
        ruleResult.errors.join(" ")
      );
    }

    const preparedInput =
      (await this.adapter.beforeCreate?.(
        input
      )) ?? input;

    const purchaseRequest =
      await this.repository.create(
        preparedInput
      );

    await this.adapter.afterCreate?.(
      purchaseRequest
    );

    return {
      purchaseRequest,
      ruleResult,
    };
  }

  async updateDraft(
    input: UpdatePurchaseRequestInput
  ): Promise<PurchaseRequest> {
    const validationErrors =
      PurchaseRequestValidator.validateUpdate(
        input
      );

    if (validationErrors.length > 0) {
      throw new Error(
        validationErrors.join(" ")
      );
    }

    const adapterErrors =
      await this.adapter.validateUpdate?.(
        input
      );

    if (
      adapterErrors &&
      adapterErrors.length > 0
    ) {
      throw new Error(
        adapterErrors.join(" ")
      );
    }

    const preparedInput =
      (await this.adapter.beforeUpdate?.(
        input
      )) ?? input;

    const purchaseRequest =
      await this.repository.updateDraft(
        preparedInput
      );

    await this.adapter.afterUpdate?.(
      purchaseRequest
    );

    return purchaseRequest;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    status?: PurchaseRequestStatus;
    limit?: number;
  }): Promise<PurchaseRequest[]> {
    return this.repository.list(params);
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseRequestId: string;
  }): Promise<PurchaseRequest | null> {
    return this.repository.findById(
      params
    );
  }

  async transition(
    input: TransitionPurchaseRequestInput
  ): Promise<PurchaseRequest> {
    const existing =
      await this.repository.findById({
        tenantId: input.tenantId,
        financeTenantId:
          input.financeTenantId,
        organizationId:
          input.organizationId,
        purchaseRequestId:
          input.purchaseRequestId,
      });

    if (!existing) {
      throw new Error(
        "Purchase Request not found."
      );
    }

    const transitionError =
      PurchaseRequestRules.validateTransition(
        existing.status,
        input.action
      );

    if (transitionError) {
      throw new Error(
        transitionError
      );
    }

    if (
      (
        input.action === "RETURN" ||
        input.action === "REJECT" ||
        input.action === "CANCEL"
      ) &&
      !input.remarks?.trim()
    ) {
      throw new Error(
        `${input.action} remarks are required.`
      );
    }

    const nextStatus =
      PurchaseRequestRules.transitionStatus(
        input.action
      );

    return this.repository.updateStatus({
      tenantId: input.tenantId,
      financeTenantId:
        input.financeTenantId,
      organizationId:
        input.organizationId,
      purchaseRequestId:
        input.purchaseRequestId,
      fromStatus: existing.status,
      toStatus: nextStatus,
      action: input.action,
      remarks:
        input.remarks?.trim() || null,
      actedBy:
        input.actedBy ?? null,
    });
  }

  async convertToPurchaseOrder(
    input: ConvertPurchaseRequestInput
  ): Promise<PurchaseRequestConversionResult> {
    if (!input.purchaseOrderDate) {
      throw new Error(
        "purchaseOrderDate is required."
      );
    }

    return this.repository.convertToPurchaseOrder(
      input
    );
  }
}
