import type {
  BusinessContext,
} from "../../../../../../kernel";

import {
  ObligationRepository,
} from "../../../../obligation-engine/repositories";

import {
  SettlementExecutor,
} from "../../../../settlement-engine/executors";

import type {
  CreateSettlementInput,
  CreateSettlementMatchInput,
  MatchingStrategy,
  SettlementType,
} from "../../../../settlement-engine/entities";

import {
  SettlementRepository,
} from "../../../../settlement-engine/repositories";

import {
  SettlementAllocationService,
} from "../../../../settlement-engine/services";

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
} from "../../entities";

import type {
  FinancePipelineProvider,
} from "../financePipelineProvider.types";

type SettlementRequestPayload = {
  obligationId: string;
  amount: number;
  discountAmount?: number;
  writeOffAmount?: number;
  taxAdjustmentAmount?: number;
  exchangeDifferenceAmount?: number;
  remarks?: string;
  metadata?: Record<string, unknown>;
};

type SettlementPipelinePayload = {
  settlements?: SettlementRequestPayload[];
  settlementType?: SettlementType;
  matchingStrategy?: MatchingStrategy;
  organizationId?: string;
  financialYearId?: string;
  ownerEngine?: string;
  ownerDocumentType?: string;
  ownerDocumentId?: string;
  sourceEngine?: string;
  sourceDocumentType?: string;
  sourceDocumentId?: string;
  settlementDate?: string;
  partyId?: string | null;
  accountId?: string | null;
  currencyCode?: string;
  exchangeRate?: number;
  grossAmount?: number;
  remarks?: string;
  metadata?: Record<string, unknown>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asOptionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function asSettlementRequests(value: unknown): SettlementRequestPayload[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(isRecord)
    .map((item) => ({
      obligationId: asOptionalString(item.obligationId) ?? "",
      amount: asOptionalNumber(item.amount) ?? 0,
      discountAmount: asOptionalNumber(item.discountAmount),
      writeOffAmount: asOptionalNumber(item.writeOffAmount),
      taxAdjustmentAmount: asOptionalNumber(item.taxAdjustmentAmount),
      exchangeDifferenceAmount: asOptionalNumber(item.exchangeDifferenceAmount),
      remarks: asOptionalString(item.remarks),
      metadata: isRecord(item.metadata) ? item.metadata : undefined,
    }))
    .filter((item) => item.obligationId && item.amount > 0);
}

function resolveSettlementType(
  payload: SettlementPipelinePayload,
  context: FinancePipelineExecutionContext,
): SettlementType {
  if (payload.settlementType) return payload.settlementType;

  const documentType = (
    payload.sourceDocumentType ??
    context.voucherCode ??
    context.eventCode
  ).toUpperCase();

  if (documentType.includes("RECEIPT")) return "RECEIPT";
  if (documentType.includes("PAYMENT")) return "PAYMENT";
  if (documentType.includes("CREDIT_NOTE")) return "CREDIT_NOTE";
  if (documentType.includes("DEBIT_NOTE")) return "DEBIT_NOTE";

  return "MANUAL";
}

function buildMatches(
  settlements: SettlementRequestPayload[],
): CreateSettlementMatchInput[] {
  return settlements.map((settlement) => ({
    obligationId: settlement.obligationId,
    allocatedAmount: settlement.amount,
    discountAmount: settlement.discountAmount,
    writeOffAmount: settlement.writeOffAmount,
    taxAdjustmentAmount: settlement.taxAdjustmentAmount,
    exchangeDifferenceAmount: settlement.exchangeDifferenceAmount,
    remarks: settlement.remarks,
    metadata: settlement.metadata,
  }));
}

function calculateGrossAmount(
  payload: SettlementPipelinePayload,
  settlements: SettlementRequestPayload[],
): number {
  const suppliedGrossAmount = asOptionalNumber(payload.grossAmount);

  if (suppliedGrossAmount !== undefined && suppliedGrossAmount > 0) {
    return suppliedGrossAmount;
  }

  return settlements.reduce(
    (total, settlement) => total + settlement.amount,
    0,
  );
}

function buildSettlementInput(
  context: FinancePipelineExecutionContext,
  payload: SettlementPipelinePayload,
  settlements: SettlementRequestPayload[],
): CreateSettlementInput {
  const sourceEngine =
    payload.sourceEngine ?? context.sourceModule ?? "voucher-framework";

  const sourceDocumentType =
    payload.sourceDocumentType ?? context.voucherCode ?? context.eventCode;

  const sourceDocumentId = payload.sourceDocumentId ?? context.sourceDocumentId;

  if (!sourceDocumentId) {
    throw new Error("Settlement pipeline requires a source document id.");
  }

  return {
    organizationId: payload.organizationId ?? context.organizationId,
    financialYearId: payload.financialYearId ?? context.financialYearId ?? "",

    ownerEngine: payload.ownerEngine ?? sourceEngine,
    ownerDocumentType: payload.ownerDocumentType ?? sourceDocumentType,
    ownerDocumentId: payload.ownerDocumentId ?? sourceDocumentId,

    sourceEngine,
    sourceDocumentType,
    sourceDocumentId,

    settlementType: resolveSettlementType(payload, context),
    matchingStrategy: payload.matchingStrategy ?? "MANUAL",

    partyId: payload.partyId ?? undefined,
    accountId: payload.accountId ?? undefined,

    settlementDate:
      payload.settlementDate ??
      context.sourceDocumentDate ??
      new Date().toISOString().slice(0, 10),

    currencyCode: payload.currencyCode ?? "INR",
    exchangeRate: payload.exchangeRate ?? 1,
    grossAmount: calculateGrossAmount(payload, settlements),
    remarks: payload.remarks,

    metadata: {
      ...(payload.metadata ?? {}),
      eventCode: context.eventCode,
      voucherCode: context.voucherCode ?? null,
      sourceDocumentNumber: context.sourceDocumentNumber ?? null,
    },

    matches: buildMatches(settlements),
  };
}

export class SettlementPipelineProvider implements FinancePipelineProvider {
  readonly pipelineName = "settlement" as const;

  supports(): boolean {
    return true;
  }

  async execute(
    context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecutionResult> {
    const db = context.metadata?.db as D1Database | undefined;

    if (!db) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Settlement pipeline skipped because database context is missing.",
      };
    }

    const rawPayload = context.pipelinePayloads?.settlement;

    if (!isRecord(rawPayload)) {
      return {
        pipelineName: this.pipelineName,
        executed: true,
        success: true,
        message:
          "Settlement pipeline skipped because no settlement payload was supplied.",
        output: {
          settlements: [],
          skipped: true,
        },
      };
    }

    const payload = rawPayload as SettlementPipelinePayload;
    const settlements = asSettlementRequests(payload.settlements);

    if (settlements.length === 0) {
      return {
        pipelineName: this.pipelineName,
        executed: true,
        success: true,
        message:
          "Settlement pipeline skipped because no settlement allocations were supplied.",
        output: {
          settlements: [],
          skipped: true,
        },
      };
    }

    const businessContext: BusinessContext = {
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      financialYearId: context.financialYearId ?? "",
      userId:
        (context.metadata?.userId as string | null | undefined) ?? "system",
      timestamp: new Date().toISOString(),
    };

    const executor = new SettlementExecutor(
      new SettlementRepository(db),
      new ObligationRepository(db),
      new SettlementAllocationService(db),
    );

    const settlementInput = buildSettlementInput(
      context,
      payload,
      settlements,
    );

    const execution = await executor.createSettlement(
      businessContext,
      settlementInput,
    );

    return {
      pipelineName: this.pipelineName,
      executed: true,
      success: true,
      message: "Settlement pipeline executed.",
      output: {
        settlement: execution.settlement,
        matches: execution.matches,
        settlementId: execution.settlement.id,
        matchCount: execution.matches.length,
      },
    };
  }
}