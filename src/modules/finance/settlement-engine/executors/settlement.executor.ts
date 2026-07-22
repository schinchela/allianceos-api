import { randomUUID } from "crypto";

import {
  BaseExecutor,
  type BusinessContext,
} from "../../../../kernel";

import {
  ObligationRepository,
} from "../../obligation-engine/repositories";

import {
  FinanceId,
} from "../../shared/ids/FinanceId";

import {
  SettlementRules,
} from "../business-rules";

import type {
  CreateSettlementInput,
  CreateSettlementMatchInput,
  Settlement,
  SettlementMatch,
} from "../entities";

import {
  SettlementEvents,
} from "../events";

import {
  SettlementRepository,
} from "../repositories";

import {
  SettlementAllocationService,
} from "../services";

import {
  SettlementValidator,
} from "../validators";

export type SettlementActionResult = {
  settlement: Settlement;
  matches: SettlementMatch[];
};

export class SettlementExecutor extends BaseExecutor<
  CreateSettlementInput,
  Settlement
> {
  constructor(
    private readonly repository: SettlementRepository,
    private readonly obligationRepository?: ObligationRepository,
    private readonly allocationService?: SettlementAllocationService,
  ) {
    super();
  }

  protected async onExecute(
    context: BusinessContext,
    command: CreateSettlementInput,
  ): Promise<Settlement> {
    const result = await this.createSettlement(
      context,
      command,
    );

    return result.settlement;
  }

  async createSettlement(
    context: BusinessContext,
    command: CreateSettlementInput,
  ): Promise<SettlementActionResult> {
    const resolvedCommand =
      await this.requireAllocationService()
        .resolveMatchesForValidation({
          context,
          command,
          obligationRepository:
            this.requireObligationRepository(),
        });

    SettlementValidator.validateCreate(
      resolvedCommand,
    );

    SettlementRules.validateCreate(
      resolvedCommand,
    );

    const now = context.timestamp;

    const settlement =
      this.buildSettlement(
        context,
        resolvedCommand,
        now,
      );

    SettlementValidator.validateSettlement(
      settlement,
    );

    await this.repository.createSettlement(
      settlement,
    );

    const allocationResult =
      await this.requireAllocationService()
        .executeSettlement({
          context,
          settlement,
          command: resolvedCommand,
          settlementRepository:
            this.repository,
          obligationRepository:
            this.requireObligationRepository(),
        });

    await this.repository.createEvent({
      id: FinanceId.create("sev"),
      settlementId: settlement.id,
      eventType: SettlementEvents.CREATED,
      eventPayload: JSON.stringify({
        settlementId: settlement.id,
        matchCount:
          allocationResult.matches.length,
        netSettlementAmount:
          settlement.netSettlementAmount,
        matchingStrategy:
          allocationResult.matching.strategy,
        matchingProvider:
          allocationResult.matching.providerName,
      }),
      createdAt: now,
      createdBy: context.userId,
    });

    this.addEvent({
      id: randomUUID(),
      engine: "settlement-engine",
      type: SettlementEvents.CREATED,
      documentType:
        settlement.sourceDocumentType,
      documentId:
        settlement.sourceDocumentId,
      occurredAt: now,
      payload: {
        settlementId: settlement.id,
        matchCount:
          allocationResult.matches.length,
        netSettlementAmount:
          settlement.netSettlementAmount,
        matchingStrategy:
          allocationResult.matching.strategy,
        matchingProvider:
          allocationResult.matching.providerName,
      },
    });

    this.explain(
      context,
      "SETTLEMENT_CREATED",
      "Settlement header was created and allocation workflow updated matches, obligations, document allocations, and outstanding balances.",
    );

    return {
      settlement,
      matches:
        allocationResult.matches,
    };
  }

  async reverse(params: {
    context: BusinessContext;
    organizationId: string;
    settlementId: string;
    reason: string;
  }): Promise<Settlement> {
    const settlement =
      await this.repository.getSettlementOrThrow({
        financeTenantId:
          params.context.financeTenantId,
        organizationId:
          params.organizationId,
        settlementId:
          params.settlementId,
      });

    if (settlement.status !== "ACTIVE") {
      throw new Error(
        "Only active settlements can be reversed.",
      );
    }

    const matches =
      await this.repository.getSettlementMatches({
        settlementId:
          settlement.id,
      });

    await this.requireAllocationService()
      .reverseSettlement({
        context:
          params.context,
        settlement,
        settlementRepository:
          this.repository,
        obligationRepository:
          this.requireObligationRepository(),
      });

    await this.repository.reverseSettlement({
      financeTenantId:
        params.context.financeTenantId,
      organizationId:
        settlement.organizationId,
      settlementId:
        settlement.id,
      userId:
        params.context.userId,
      now:
        params.context.timestamp,
      reason:
        params.reason,
    });

    this.addEvent({
      id: randomUUID(),
      engine: "settlement-engine",
      type: SettlementEvents.REVERSED,
      documentType:
        settlement.sourceDocumentType,
      documentId:
        settlement.sourceDocumentId,
      occurredAt:
        params.context.timestamp,
      payload: {
        settlementId:
          settlement.id,
        reason:
          params.reason,
        matchCount:
          matches.length,
      },
    });

    this.explain(
      params.context,
      "SETTLEMENT_REVERSED",
      "Settlement was reversed through the allocation workflow and obligation balances were restored.",
    );

    return {
      ...settlement,
      status: "REVERSED",
      reversedAt:
        params.context.timestamp,
      reversedBy:
        params.context.userId,
      updatedAt:
        params.context.timestamp,
      updatedBy:
        params.context.userId,
    };
  }

  async cancel(params: {
    context: BusinessContext;
    organizationId: string;
    settlementId: string;
    reason: string;
  }): Promise<Settlement> {
    const settlement =
      await this.repository.getSettlementOrThrow({
        financeTenantId:
          params.context.financeTenantId,
        organizationId:
          params.organizationId,
        settlementId:
          params.settlementId,
      });

    if (settlement.status !== "ACTIVE") {
      throw new Error(
        "Only active settlements can be cancelled.",
      );
    }

    const matches =
      await this.repository.getSettlementMatches({
        settlementId:
          settlement.id,
      });

    await this.requireAllocationService()
      .reverseSettlement({
        context:
          params.context,
        settlement,
        settlementRepository:
          this.repository,
        obligationRepository:
          this.requireObligationRepository(),
      });

    await this.repository.cancelSettlement({
      financeTenantId:
        params.context.financeTenantId,
      organizationId:
        settlement.organizationId,
      settlementId:
        settlement.id,
      userId:
        params.context.userId,
      now:
        params.context.timestamp,
      reason:
        params.reason,
    });

    this.addEvent({
      id: randomUUID(),
      engine: "settlement-engine",
      type: SettlementEvents.CANCELLED,
      documentType:
        settlement.sourceDocumentType,
      documentId:
        settlement.sourceDocumentId,
      occurredAt:
        params.context.timestamp,
      payload: {
        settlementId:
          settlement.id,
        reason:
          params.reason,
        matchCount:
          matches.length,
      },
    });

    this.explain(
      params.context,
      "SETTLEMENT_CANCELLED",
      "Settlement was cancelled through the allocation workflow and obligation balances were restored.",
    );

    return {
      ...settlement,
      status: "CANCELLED",
      cancelledAt:
        params.context.timestamp,
      cancelledBy:
        params.context.userId,
      updatedAt:
        params.context.timestamp,
      updatedBy:
        params.context.userId,
    };
  }

  async createReceiptAllocation(params: {
    context: BusinessContext;
    organizationId: string;
    financialYearId: string;
    sourceEngine: string;
    sourceDocumentType: string;
    sourceDocumentId: string;
    settlementDate: string;
    amount: number;
    partyId?: string | null;
    accountId?: string | null;
    matches?: CreateSettlementMatchInput[];
    matchingStrategy?: "MANUAL" | "FIFO";
    remarks?: string;
  }): Promise<SettlementActionResult> {
    return this.createSettlement(
      params.context,
      {
        organizationId:
          params.organizationId,
        financialYearId:
          params.financialYearId,
        ownerEngine:
          params.sourceEngine,
        ownerDocumentType:
          params.sourceDocumentType,
        ownerDocumentId:
          params.sourceDocumentId,
        sourceEngine:
          params.sourceEngine,
        sourceDocumentType:
          params.sourceDocumentType,
        sourceDocumentId:
          params.sourceDocumentId,
        settlementType:
          "RECEIPT",
        matchingStrategy:
          params.matchingStrategy ?? "FIFO",
        partyId:
          params.partyId ?? undefined,
        accountId:
          params.accountId ?? undefined,
        settlementDate:
          params.settlementDate,
        grossAmount:
          params.amount,
        remarks:
          params.remarks,
        matches:
          params.matches ?? [],
      },
    );
  }

  async createPaymentAllocation(params: {
    context: BusinessContext;
    organizationId: string;
    financialYearId: string;
    sourceEngine: string;
    sourceDocumentType: string;
    sourceDocumentId: string;
    settlementDate: string;
    amount: number;
    partyId?: string | null;
    accountId?: string | null;
    matches?: CreateSettlementMatchInput[];
    matchingStrategy?: "MANUAL" | "FIFO";
    remarks?: string;
  }): Promise<SettlementActionResult> {
    return this.createSettlement(
      params.context,
      {
        organizationId:
          params.organizationId,
        financialYearId:
          params.financialYearId,
        ownerEngine:
          params.sourceEngine,
        ownerDocumentType:
          params.sourceDocumentType,
        ownerDocumentId:
          params.sourceDocumentId,
        sourceEngine:
          params.sourceEngine,
        sourceDocumentType:
          params.sourceDocumentType,
        sourceDocumentId:
          params.sourceDocumentId,
        settlementType:
          "PAYMENT",
        matchingStrategy:
          params.matchingStrategy ?? "FIFO",
        partyId:
          params.partyId ?? undefined,
        accountId:
          params.accountId ?? undefined,
        settlementDate:
          params.settlementDate,
        grossAmount:
          params.amount,
        remarks:
          params.remarks,
        matches:
          params.matches ?? [],
      },
    );
  }

  async createAdvanceReceipt(params: {
    context: BusinessContext;
    organizationId: string;
    financialYearId: string;
    sourceEngine: string;
    sourceDocumentType: string;
    sourceDocumentId: string;
    settlementDate: string;
    amount: number;
    partyId?: string | null;
    accountId?: string | null;
    remarks?: string;
  }): Promise<SettlementActionResult> {
    return this.createSettlement(
      params.context,
      {
        organizationId:
          params.organizationId,
        financialYearId:
          params.financialYearId,
        ownerEngine:
          params.sourceEngine,
        ownerDocumentType:
          params.sourceDocumentType,
        ownerDocumentId:
          params.sourceDocumentId,
        sourceEngine:
          params.sourceEngine,
        sourceDocumentType:
          params.sourceDocumentType,
        sourceDocumentId:
          params.sourceDocumentId,
        settlementType:
          "ADVANCE",
        matchingStrategy:
          "FIFO",
        partyId:
          params.partyId ?? undefined,
        accountId:
          params.accountId ?? undefined,
        settlementDate:
          params.settlementDate,
        grossAmount:
          params.amount,
        remarks:
          params.remarks ??
          "Advance receipt allocation.",
        matches: [],
      },
    );
  }

  async createAdvancePayment(params: {
    context: BusinessContext;
    organizationId: string;
    financialYearId: string;
    sourceEngine: string;
    sourceDocumentType: string;
    sourceDocumentId: string;
    settlementDate: string;
    amount: number;
    partyId?: string | null;
    accountId?: string | null;
    remarks?: string;
  }): Promise<SettlementActionResult> {
    return this.createSettlement(
      params.context,
      {
        organizationId:
          params.organizationId,
        financialYearId:
          params.financialYearId,
        ownerEngine:
          params.sourceEngine,
        ownerDocumentType:
          params.sourceDocumentType,
        ownerDocumentId:
          params.sourceDocumentId,
        sourceEngine:
          params.sourceEngine,
        sourceDocumentType:
          params.sourceDocumentType,
        sourceDocumentId:
          params.sourceDocumentId,
        settlementType:
          "ADVANCE",
        matchingStrategy:
          "FIFO",
        partyId:
          params.partyId ?? undefined,
        accountId:
          params.accountId ?? undefined,
        settlementDate:
          params.settlementDate,
        grossAmount:
          params.amount,
        remarks:
          params.remarks ??
          "Advance payment allocation.",
        matches: [],
      },
    );
  }

  private buildSettlement(
    context: BusinessContext,
    command: CreateSettlementInput,
    now: string,
  ): Settlement {
    return {
      id: FinanceId.create("sst"),
      version: 1,
      tenantId:
        context.tenantId,
      financeTenantId:
        context.financeTenantId,
      organizationId:
        command.organizationId,
      financialYearId:
        command.financialYearId,
      ownerEngine:
        command.ownerEngine,
      ownerDocumentType:
        command.ownerDocumentType,
      ownerDocumentId:
        command.ownerDocumentId,
      sourceEngine:
        command.sourceEngine,
      sourceDocumentType:
        command.sourceDocumentType,
      sourceDocumentId:
        command.sourceDocumentId,
      settlementType:
        command.settlementType,
      matchingStrategy:
        command.matchingStrategy ?? "MANUAL",
      partyId:
        command.partyId ?? null,
      accountId:
        command.accountId ?? null,
      settlementDate:
        command.settlementDate,
      currencyCode:
        command.currencyCode ?? "INR",
      exchangeRate:
        command.exchangeRate ?? 1,
      grossAmount:
        Number(command.grossAmount),
      discountAmount:
        Number(command.discountAmount ?? 0),
      writeOffAmount:
        Number(command.writeOffAmount ?? 0),
      taxAdjustmentAmount:
        Number(command.taxAdjustmentAmount ?? 0),
      exchangeDifferenceAmount:
        Number(
          command.exchangeDifferenceAmount ?? 0,
        ),
      netSettlementAmount:
        SettlementRules.calculateNetSettlement(
          command,
        ),
      remarks:
        command.remarks ?? null,
      status:
        "ACTIVE",
      metadata:
        command.metadata
          ? JSON.stringify(command.metadata)
          : null,
      createdAt:
        now,
      createdBy:
        context.userId,
      updatedAt:
        null,
      updatedBy:
        null,
      reversedAt:
        null,
      reversedBy:
        null,
      cancelledAt:
        null,
      cancelledBy:
        null,
    };
  }

  private requireObligationRepository(): ObligationRepository {
    if (!this.obligationRepository) {
      throw new Error(
        "Obligation repository is required for settlement execution.",
      );
    }

    return this.obligationRepository;
  }

  private requireAllocationService(): SettlementAllocationService {
    if (!this.allocationService) {
      throw new Error(
        "Settlement allocation service is required for settlement execution.",
      );
    }

    return this.allocationService;
  }
}