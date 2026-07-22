import type {
  BusinessContext,
} from "../../../../kernel";

import {
  ObligationRepository,
} from "../../obligation-engine/repositories";

import {
  FinanceId,
} from "../../shared/ids/FinanceId";

import {
  DocumentAllocationRepository,
  DocumentAllocationService,
  type CreateDocumentAllocationInput,
} from "../allocation-engine";

import {
  settlementMatchingEngine,
  type SettlementCandidateDocument,
  type SettlementManualMatchRequest,
  type SettlementMatchedDocument,
  type SettlementMatchingContext,
  type SettlementMatchingStrategy,
  type SettlementMatchResult,
} from "../matching-engine";

import {
  DocumentOutstandingRepository,
  DocumentOutstandingService,
} from "../outstanding-engine";

import {
  SettlementRules,
} from "../business-rules";

import type {
  CreateSettlementInput,
  CreateSettlementMatchInput,
  Settlement,
  SettlementMatch,
  SettlementType,
} from "../entities";

import {
  SettlementRepository,
} from "../repositories";

type AllocationTemplate = Omit<
  CreateDocumentAllocationInput,
  | "targetDocumentType"
  | "targetDocumentId"
  | "targetDocumentLineId"
  | "allocatedAmount"
  | "targetBalanceBefore"
  | "allocationReference"
>;

type ObligationLike = Record<string, unknown>;

function getString(
  value: ObligationLike,
  camelKey: string,
  snakeKey: string,
): string | null {
  const camel = value[camelKey];
  const snake = value[snakeKey];

  if (typeof camel === "string" && camel.trim()) {
    return camel.trim();
  }

  if (typeof snake === "string" && snake.trim()) {
    return snake.trim();
  }

  return null;
}

function getNumber(
  value: ObligationLike,
  camelKey: string,
  snakeKey: string,
): number {
  const camel = value[camelKey];
  const snake = value[snakeKey];

  const numberValue = Number(camel ?? snake ?? 0);

  return Number.isFinite(numberValue) ? numberValue : 0;
}

function mapStrategy(
  strategy: CreateSettlementInput["matchingStrategy"],
): SettlementMatchingStrategy {
  switch (strategy) {
    case "FIFO":
      return "FIFO";

    case "DUE_DATE":
      return "DUE_DATE";

    case "REFERENCE_NUMBER":
      return "REFERENCE";

    case "MANUAL":
      return "MANUAL";

    default:
      return "MANUAL";
  }
}

function mapAllocationType(
  settlementType: SettlementType,
): CreateDocumentAllocationInput["allocationType"] {
  switch (settlementType) {
    case "RECEIPT":
      return "RECEIPT";

    case "PAYMENT":
      return "PAYMENT";

    case "ADVANCE":
      return "ADVANCE";

    case "CREDIT_NOTE":
      return "CREDIT_NOTE";

    case "DEBIT_NOTE":
      return "DEBIT_NOTE";

    case "MANUAL":
      return "MANUAL";

    default:
      return "SYSTEM";
  }
}

export class SettlementAllocationService {
  constructor(
    private readonly db: D1Database,
  ) {}

  async resolveMatchesForValidation(params: {
    context: BusinessContext;
    command: CreateSettlementInput;
    obligationRepository: ObligationRepository;
  }): Promise<CreateSettlementInput> {
    if (params.command.settlementType === "ADVANCE") {
      return {
        ...params.command,
        matchingStrategy: "MANUAL",
        matches: [],
      };
    }

    if (
      params.command.matches &&
      params.command.matches.length > 0
    ) {
      return params.command;
    }

    const matchingContext =
      await this.buildMatchingContext({
        context: params.context,
        command: params.command,
        settlementId: null,
        obligationRepository:
          params.obligationRepository,
      });

    const matching =
      await settlementMatchingEngine.match(
        matchingContext,
      );

    return {
      ...params.command,
      matches:
        await this.toSettlementMatchInputs(
          matching.matches,
        ),
    };
  }

  async executeSettlement(params: {
    context: BusinessContext;
    settlement: Settlement;
    command: CreateSettlementInput;
    settlementRepository: SettlementRepository;
    obligationRepository: ObligationRepository;
  }): Promise<{
    matches: SettlementMatch[];
    matching: SettlementMatchResult;
  }> {
    const matchingContext =
      await this.buildMatchingContext({
        context: params.context,
        command: params.command,
        settlementId: params.settlement.id,
        obligationRepository:
          params.obligationRepository,
      });

    const matching =
      params.command.settlementType === "ADVANCE"
        ? {
            strategy: "MANUAL" as const,
            providerName: "advance-on-account-provider",
            success: true,
            sourceBalanceBefore:
              matchingContext.remainingAmount,
            sourceBalanceAfter:
              matchingContext.remainingAmount,
            totalMatchedAmount: 0,
            unmatchedAmount:
              matchingContext.remainingAmount,
            matches: [],
            explanation: [
              "Amount retained as an advance/on-account balance.",
            ],
            warnings: [],
            metadata: {
              settlementType: "ADVANCE",
            },
          }
        : await settlementMatchingEngine.match(
            matchingContext,
          );

    const settlementMatches =
      await this.toSettlementMatches({
        context: params.context,
        settlement: params.settlement,
        matches: matching.matches,
      });

    for (const match of settlementMatches) {
      await params.settlementRepository.createMatch(match);

      await params.obligationRepository.applySettlement({
        financeTenantId:
          params.context.financeTenantId,
        organizationId:
          params.settlement.organizationId,
        obligationId: match.obligationId,
        settledAmountDelta: match.netAmount,
        userId: params.context.userId,
        now: params.context.timestamp,
      });
    }

    await this.allocate({
      matchingContext,
      matchingResult: matching,
      allocationTemplate: {
        tenantId: params.settlement.tenantId,
        financeTenantId:
          params.settlement.financeTenantId,
        organizationId:
          params.settlement.organizationId,
        financialYearId:
          params.settlement.financialYearId,
        settlementId:
          params.settlement.id,
        sourceDocumentType:
          params.settlement.sourceDocumentType,
        sourceDocumentId:
          params.settlement.sourceDocumentId,
        sourceDocumentLineId: null,
        allocationType:
          mapAllocationType(
            params.settlement.settlementType,
          ),
        sourceBalanceBefore:
          params.settlement.netSettlementAmount,
        metadata: {
          settlementId:
            params.settlement.id,
          settlementType:
            params.settlement.settlementType,
          matchingStrategy:
            params.settlement.matchingStrategy,
        },
      },
      userId: params.context.userId,
    });

    return {
      matches: settlementMatches,
      matching,
    };
  }

    async reverseSettlement(params: {
    context: BusinessContext;
    settlement: Settlement;
    settlementRepository: SettlementRepository;
    obligationRepository: ObligationRepository;
  }): Promise<void> {
    const allocationService =
      new DocumentAllocationService(
        new DocumentAllocationRepository(this.db),
      );

    const allocations =
      await allocationService.listBySettlement(
        params.settlement.id,
      );

    const activeAllocations =
      allocations.filter(
        (allocation) =>
          allocation.allocationStatus === "ACTIVE",
      );

    if (activeAllocations.length === 0) {
      return;
    }

    const matches =
      await params.settlementRepository.getSettlementMatches({
        settlementId: params.settlement.id,
      });

    for (const match of matches) {
      await params.obligationRepository.reverseSettlement({
        financeTenantId:
          params.context.financeTenantId,
        organizationId:
          params.settlement.organizationId,
        obligationId: match.obligationId,
        settledAmountDelta: match.netAmount,
        userId: params.context.userId,
        now: params.context.timestamp,
      });
    }

    for (const allocation of activeAllocations) {
      await allocationService.reverse(
        {
          tenantId: allocation.tenantId,
          financeTenantId:
            allocation.financeTenantId,
          organizationId:
            allocation.organizationId,
          allocationId: allocation.id,
          reason:
            "Settlement reversed or cancelled.",
          metadata: {
            settlementId:
              params.settlement.id,
            source:
              "SETTLEMENT_ALLOCATION_WORKFLOW",
          },
        },
        params.context.userId,
      );
    }
  }

  async allocate(params: {
    matchingContext: SettlementMatchingContext;
    matchingResult?: SettlementMatchResult;
    allocationTemplate: AllocationTemplate;
    userId?: string | null;
  }): Promise<{
    matching: SettlementMatchResult;
    allocations: Awaited<
      ReturnType<DocumentAllocationService["create"]>
    >[];
  }> {
    const outstandingService =
      new DocumentOutstandingService(
        new DocumentOutstandingRepository(this.db),
      );

    await this.ensureSourceOutstanding(
      outstandingService,
      params.matchingContext,
      params.userId,
    );

    await this.ensureTargetOutstanding(
      outstandingService,
      params.matchingContext,
      params.userId,
    );

        const matching =
      params.matchingResult ??
      await settlementMatchingEngine.match(
        params.matchingContext,
      );

    const allocationService =
      new DocumentAllocationService(
        new DocumentAllocationRepository(this.db),
      );

    const allocations = [];

    for (const match of matching.matches) {
      const sourceOutstanding =
        await outstandingService.find({
          tenantId:
            params.matchingContext.tenantId,
          financeTenantId:
            params.matchingContext.financeTenantId,
          organizationId:
            params.matchingContext.organizationId,
          documentType:
            params.matchingContext.sourceDocumentType,
          documentId:
            params.matchingContext.sourceDocumentId,
          documentLineId:
            params.matchingContext.sourceDocumentLineId ??
            null,
        });

      const targetOutstanding =
        await outstandingService.find({
          tenantId:
            params.matchingContext.tenantId,
          financeTenantId:
            params.matchingContext.financeTenantId,
          organizationId:
            params.matchingContext.organizationId,
          documentType:
            match.targetDocumentType,
          documentId:
            match.targetDocumentId,
          documentLineId:
            match.targetDocumentLineId ?? null,
        });

      if (!sourceOutstanding) {
        throw new Error(
          "Source outstanding record was not initialized.",
        );
      }

      if (!targetOutstanding) {
        throw new Error(
          "Target outstanding record was not initialized.",
        );
      }

      allocations.push(
        await allocationService.create(
          {
            ...params.allocationTemplate,
            sourceBalanceBefore:
              sourceOutstanding.outstandingAmount,
            targetDocumentType:
              match.targetDocumentType,
            targetDocumentId:
              match.targetDocumentId,
            targetDocumentLineId:
              match.targetDocumentLineId ?? null,
            allocatedAmount:
              match.matchedAmount,
            targetBalanceBefore:
              targetOutstanding.outstandingAmount,
            allocationReference:
              match.allocationReference ?? null,
            metadata: {
              ...(params.allocationTemplate.metadata ?? {}),
              matchingProvider:
                matching.providerName,
              matchingStrategy:
                matching.strategy,
              matchMetadata:
                match.metadata ?? {},
            },
          },
          params.userId,
        ),
      );
    }

    return {
      matching,
      allocations,
    };
  }

  private async buildMatchingContext(params: {
    context: BusinessContext;
    command: CreateSettlementInput;
    settlementId: string | null;
    obligationRepository: ObligationRepository;
  }): Promise<SettlementMatchingContext> {
    const obligations =
      params.command.settlementType === "ADVANCE"
        ? []
        : await this.loadCandidateObligations({
        context: params.context,
        command: params.command,
        obligationRepository:
          params.obligationRepository,
          });

    const candidateDocuments =
      obligations.map((obligation) =>
        this.toCandidateDocument(obligation),
      );

    return {
      tenantId: params.context.tenantId,
      financeTenantId:
        params.context.financeTenantId,
      organizationId:
        params.command.organizationId,
      financialYearId:
        params.command.financialYearId,
      settlementId:
        params.settlementId,
      sourceDocumentType:
        params.command.sourceDocumentType,
      sourceDocumentId:
        params.command.sourceDocumentId,
      sourceDocumentLineId: null,
      sourceDocumentNumber:
        params.command.sourceDocumentId,
      sourceDocumentDate:
        params.command.settlementDate,
      sourceReferenceNumber:
        params.command.sourceDocumentId,
      partyId:
        params.command.partyId ?? null,
      accountId:
        params.command.accountId ?? null,
      currencyCode:
        params.command.currencyCode ?? "INR",
      remainingAmount:
        SettlementRules.calculateNetSettlement(
          params.command,
        ),
      strategy:
        params.command.settlementType === "ADVANCE"
          ? "MANUAL"
          : params.command.matches.length > 0
            ? "MANUAL"
            : mapStrategy(
              params.command.matchingStrategy,
            ),
      manualMatches:
        await this.buildManualMatches({
          matches: params.command.matches,
          obligationRepository:
            params.obligationRepository,
          context: params.context,
          command: params.command,
        }),
      candidateDocuments,
      metadata: {
        ownerEngine:
          params.command.ownerEngine,
        ownerDocumentType:
          params.command.ownerDocumentType,
        ownerDocumentId:
          params.command.ownerDocumentId,
        settlementType:
          params.command.settlementType,
      },
    };
  }

  private async loadCandidateObligations(params: {
    context: BusinessContext;
    command: CreateSettlementInput;
    obligationRepository: ObligationRepository;
  }): Promise<ObligationLike[]> {
    if (params.command.matches.length > 0) {
      const obligations = [];

      for (const match of params.command.matches) {
        const obligation =
          await params.obligationRepository.getObligation({
            financeTenantId:
              params.context.financeTenantId,
            organizationId:
              params.command.organizationId,
            obligationId:
              match.obligationId,
          });

        if (!obligation) {
          throw new Error(
            "Settlement obligation not found.",
          );
        }

        obligations.push(
          obligation as unknown as ObligationLike,
        );
      }

      return obligations;
    }

    const obligations =
      await params.obligationRepository.listOutstanding({
        financeTenantId:
          params.context.financeTenantId,
        organizationId:
          params.command.organizationId,
        partyId:
          params.command.partyId ?? null,
        accountId: null,
      });

    return (obligations as unknown as ObligationLike[]).filter(
      (obligation) => {
        const obligationType =
          getString(
            obligation,
            "obligationType",
            "obligation_type",
          );

        switch (params.command.settlementType) {
          case "RECEIPT":
            return obligationType === "RECEIVABLE";

          case "PAYMENT":
            return obligationType === "PAYABLE";

          default:
            return true;
        }
      },
    );
  }

  private toCandidateDocument(
    obligation: ObligationLike,
  ): SettlementCandidateDocument {
    const obligationId =
      getString(obligation, "id", "id");

    const sourceDocumentType =
      getString(
        obligation,
        "sourceDocumentType",
        "source_document_type",
      ) ?? "OBLIGATION";

    const sourceDocumentId =
      getString(
        obligation,
        "sourceDocumentId",
        "source_document_id",
      ) ?? obligationId ?? "";

    const outstandingAmount =
      getNumber(
        obligation,
        "outstandingAmount",
        "outstanding_amount",
      );

    return {
      documentType:
        sourceDocumentType,
      documentId:
        sourceDocumentId,
      documentLineId: null,
      documentNumber:
        sourceDocumentId,
      documentDate:
        getString(
          obligation,
          "documentDate",
          "document_date",
        ),
      dueDate:
        getString(
          obligation,
          "dueDate",
          "due_date",
        ),
      referenceNumber:
        getString(
          obligation,
          "referenceNumber",
          "reference_number",
        ) ?? sourceDocumentId,
      partyId:
        getString(
          obligation,
          "partyId",
          "party_id",
        ),
      accountId:
        getString(
          obligation,
          "accountId",
          "account_id",
        ),
      currencyCode:
        getString(
          obligation,
          "currencyCode",
          "currency_code",
        ) ?? "INR",
      outstandingAmount,
      priority: null,
      metadata: {
        obligationId,
        obligationType:
          getString(
            obligation,
            "obligationType",
            "obligation_type",
          ),
      },
    };
  }

  private async buildManualMatches(params: {
    matches: CreateSettlementMatchInput[];
    obligationRepository: ObligationRepository;
    context: BusinessContext;
    command: CreateSettlementInput;
  }): Promise<SettlementManualMatchRequest[]> {
    const manualMatches = [];

    for (const match of params.matches) {
      const obligation =
        await params.obligationRepository.getObligation({
          financeTenantId:
            params.context.financeTenantId,
          organizationId:
            params.command.organizationId,
          obligationId:
            match.obligationId,
        });

      if (!obligation) {
        throw new Error(
          "Settlement obligation not found.",
        );
      }

      const candidate =
        this.toCandidateDocument(
          obligation as unknown as ObligationLike,
        );

      manualMatches.push({
        targetDocumentType:
          candidate.documentType,
        targetDocumentId:
          candidate.documentId,
        targetDocumentLineId:
          candidate.documentLineId ?? null,
        amount:
          SettlementRules.calculateMatchNetAmount(match),
        allocationReference:
          match.remarks ?? null,
        metadata: {
          ...(match.metadata ?? {}),
          obligationId:
            match.obligationId,
        },
      });
    }

    return manualMatches;
  }

  private async toSettlementMatchInputs(
    matches: SettlementMatchedDocument[],
  ): Promise<CreateSettlementMatchInput[]> {
    return matches.map((match) => {
      const obligationId =
        typeof match.metadata?.obligationId === "string"
          ? match.metadata.obligationId
          : typeof match.candidate?.metadata?.obligationId === "string"
            ? match.candidate.metadata.obligationId
            : null;

      if (!obligationId) {
        throw new Error(
          "Matched document does not contain obligation reference.",
        );
      }

      return {
        obligationId,
        allocatedAmount:
          match.matchedAmount,
        metadata: {
          source: "SETTLEMENT_MATCHING_ENGINE",
          targetDocumentType:
            match.targetDocumentType,
          targetDocumentId:
            match.targetDocumentId,
        },
      };
    });
  }

  private async toSettlementMatches(params: {
    context: BusinessContext;
    settlement: Settlement;
    matches: SettlementMatchedDocument[];
  }): Promise<SettlementMatch[]> {
    const inputs =
      await this.toSettlementMatchInputs(
        params.matches,
      );

    return inputs.map((inputMatch, index) => {
      SettlementRules.validateMatch(inputMatch);

      const netAmount =
        SettlementRules.calculateMatchNetAmount(inputMatch);

      return {
        id: FinanceId.create("smt"),
        settlementId:
          params.settlement.id,
        obligationId:
          inputMatch.obligationId,
        sequenceNumber:
          index + 1,
        allocatedAmount:
          Number(inputMatch.allocatedAmount),
        discountAmount:
          Number(inputMatch.discountAmount ?? 0),
        writeOffAmount:
          Number(inputMatch.writeOffAmount ?? 0),
        taxAdjustmentAmount:
          Number(inputMatch.taxAdjustmentAmount ?? 0),
        exchangeDifferenceAmount:
          Number(
            inputMatch.exchangeDifferenceAmount ?? 0,
          ),
        netAmount,
        remarks:
          inputMatch.remarks ?? null,
        metadata:
          inputMatch.metadata
            ? JSON.stringify(inputMatch.metadata)
            : null,
        createdAt:
          params.context.timestamp,
        createdBy:
          params.context.userId,
      };
    });
  }

  private async ensureSourceOutstanding(
    outstandingService: DocumentOutstandingService,
    context: SettlementMatchingContext,
    userId?: string | null,
  ): Promise<void> {
    const existing =
      await outstandingService.find({
        tenantId: context.tenantId,
        financeTenantId:
          context.financeTenantId,
        organizationId:
          context.organizationId,
        documentType:
          context.sourceDocumentType,
        documentId:
          context.sourceDocumentId,
        documentLineId:
          context.sourceDocumentLineId ?? null,
      });

    if (existing) {
      return;
    }

    await outstandingService.initialize(
      {
        tenantId: context.tenantId,
        financeTenantId:
          context.financeTenantId,
        organizationId:
          context.organizationId,
        financialYearId:
          context.financialYearId ?? null,
        documentType:
          context.sourceDocumentType,
        documentId:
          context.sourceDocumentId,
        documentLineId:
          context.sourceDocumentLineId ?? null,
        documentNumber:
          context.sourceDocumentNumber ?? null,
        documentDate:
          context.sourceDocumentDate ?? null,
        dueDate: null,
        referenceNumber:
          context.sourceReferenceNumber ?? null,
        partyId:
          context.partyId ?? null,
        accountId:
          context.accountId ?? null,
        currencyCode:
          context.currencyCode ?? null,
        originalAmount:
          context.remainingAmount,
        metadata:
          context.metadata,
      },
      userId ?? null,
    );
  }

  private async ensureTargetOutstanding(
    outstandingService: DocumentOutstandingService,
    context: SettlementMatchingContext,
    userId?: string | null,
  ): Promise<void> {
    for (const candidate of context.candidateDocuments) {
      const existing =
        await outstandingService.find({
          tenantId:
            context.tenantId,
          financeTenantId:
            context.financeTenantId,
          organizationId:
            context.organizationId,
          documentType:
            candidate.documentType,
          documentId:
            candidate.documentId,
          documentLineId:
            candidate.documentLineId ?? null,
        });

      if (existing) {
        continue;
      }

      await outstandingService.initialize(
        {
          tenantId:
            context.tenantId,
          financeTenantId:
            context.financeTenantId,
          organizationId:
            context.organizationId,
          financialYearId:
            context.financialYearId ?? null,
          documentType:
            candidate.documentType,
          documentId:
            candidate.documentId,
          documentLineId:
            candidate.documentLineId ?? null,
          documentNumber:
            candidate.documentNumber ?? null,
          documentDate:
            candidate.documentDate ?? null,
          dueDate:
            candidate.dueDate ?? null,
          referenceNumber:
            candidate.referenceNumber ?? null,
          partyId:
            candidate.partyId ??
            context.partyId ??
            null,
          accountId:
            candidate.accountId ??
            context.accountId ??
            null,
          currencyCode:
            candidate.currencyCode ??
            context.currencyCode ??
            null,
          originalAmount:
            candidate.outstandingAmount,
          metadata:
            candidate.metadata,
        },
        userId ?? null,
      );
    }
  }
}