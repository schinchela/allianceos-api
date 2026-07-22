import { randomUUID } from "crypto";

import {
  BaseExecutor,
  type BusinessContext,
} from "../../../../kernel";
import { FinanceId } from "../../shared/ids/FinanceId";
import { ObligationRules } from "../business-rules";
import type {
  AdjustObligationInput,
  Obligation,
  RaiseObligationInput,
} from "../entities";
import { ObligationEvents } from "../events";
import { ObligationRepository } from "../repositories";
import { ObligationValidator } from "../validators";

export type ObligationCommand =
  | {
      action: "RAISE";
      input: RaiseObligationInput;
    }
  | {
      action: "ADJUST";
      input: AdjustObligationInput;
    };

export class ObligationExecutor extends BaseExecutor<
  ObligationCommand,
  Obligation
> {
  constructor(
    private readonly repository: ObligationRepository,
  ) {
    super();
  }

  protected async onExecute(
    context: BusinessContext,
    command: ObligationCommand,
  ): Promise<Obligation> {
    if (command.action === "RAISE") {
      return this.raise(context, command.input);
    }

    return this.adjust(context, command.input);
  }

  private async raise(
    context: BusinessContext,
    input: RaiseObligationInput,
  ): Promise<Obligation> {
    ObligationValidator.validateRaise(input);

    const now = context.timestamp;
    const originalAmount = Number(input.originalAmount);

    const obligation: Obligation = {
      id: FinanceId.create("sob"),
      version: 1,

      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,

      ownerEngine: input.ownerEngine,
      ownerDocumentType: input.ownerDocumentType,
      ownerDocumentId: input.ownerDocumentId,

      sourceEngine: input.sourceEngine,
      sourceDocumentType: input.sourceDocumentType,
      sourceDocumentId: input.sourceDocumentId,
      sourceDocumentLineId: input.sourceDocumentLineId ?? null,

      obligationType: input.obligationType,

      partyId: input.partyId ?? null,
      accountId: input.accountId ?? null,

      documentDate: input.documentDate,
      dueDate: input.dueDate ?? null,

      currencyCode: input.currencyCode ?? "INR",
      exchangeRate: input.exchangeRate ?? 1,

      originalAmount,
      settledAmount: 0,
      outstandingAmount: originalAmount,

      status: "OPEN",

      metadata: input.metadata ? JSON.stringify(input.metadata) : null,

      createdAt: now,
      createdBy: context.userId,

      updatedAt: null,
      updatedBy: null,

      closedAt: null,
      closedBy: null,

      cancelledAt: null,
      cancelledBy: null,
    };

    ObligationValidator.validateObligation(obligation);

    await this.repository.createObligation(obligation);

    this.addEvent({
      id: randomUUID(),
      engine: "obligation-engine",
      type: ObligationEvents.RAISED,
      documentType: obligation.sourceDocumentType,
      documentId: obligation.sourceDocumentId,
      occurredAt: now,
      payload: {
        obligationId: obligation.id,
        originalAmount: obligation.originalAmount,
      },
    });

    this.explain(
      context,
      "OBLIGATION_RAISED",
      "Obligation was raised successfully.",
    );

    return obligation;
  }

  private async adjust(
    context: BusinessContext,
    input: AdjustObligationInput,
  ): Promise<Obligation> {
    ObligationValidator.validateAdjust(input);

    const obligation = await this.repository.getObligation({
      financeTenantId: context.financeTenantId,
      organizationId: input.organizationId,
      obligationId: input.obligationId,
    });

    if (!obligation) {
      throw new Error("Obligation not found.");
    }

    const updated = {
      ...ObligationRules.applyAdjustment(
        obligation,
        Number(input.settledAmountDelta),
      ),
      updatedAt: context.timestamp,
      updatedBy: context.userId,
      closedAt:
        ObligationRules.applyAdjustment(
          obligation,
          Number(input.settledAmountDelta),
        ).status === "SETTLED"
          ? context.timestamp
          : null,
      closedBy:
        ObligationRules.applyAdjustment(
          obligation,
          Number(input.settledAmountDelta),
        ).status === "SETTLED"
          ? context.userId
          : null,
    };

    ObligationValidator.validateObligation(updated);

    await this.repository.updateObligation(updated);

    this.addEvent({
      id: randomUUID(),
      engine: "obligation-engine",
      type: ObligationEvents.ADJUSTED,
      documentType: updated.sourceDocumentType,
      documentId: updated.sourceDocumentId,
      occurredAt: context.timestamp,
      payload: {
        obligationId: updated.id,
        settledAmountDelta: input.settledAmountDelta,
        outstandingAmount: updated.outstandingAmount,
      },
    });

    this.explain(
      context,
      "OBLIGATION_ADJUSTED",
      "Obligation was adjusted successfully.",
    );

    return updated;
  }
}