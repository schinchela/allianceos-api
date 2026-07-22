import { BaseFinanceService } from "../../shared/base/BaseFinanceService";

import {
  TaxNoteRules,
} from "../business-rules";

import type {
  CreateTaxNoteInput,
  TaxNote,
  TaxNoteEvent,
  TaxNoteListFilter,
  TaxNoteListItem,
  TaxNoteReportingReadinessResult,
  TaxNoteValidationResult,
  UpdateTaxNoteInput,
} from "../entities";

import {
  TaxNoteRepository,
} from "../repositories";

import {
  validateCreateTaxNote,
  validateUpdateTaxNote,
} from "../validators";

export class TaxNoteService extends BaseFinanceService {
  public constructor(
    private readonly repository: TaxNoteRepository,
  ) {
    super();
  }

  public async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateTaxNoteInput;
  }): Promise<TaxNote> {
    const input =
      validateCreateTaxNote(params.input);

    const validation =
      TaxNoteRules.validateCreate(input);

    TaxNoteRules.ensureValid(validation);

    return this.repository.create({
      tenantId: params.tenantId,
      financeTenantId:
        params.financeTenantId,
      userId: params.userId,
      input,
      now: this.now(),
    });
  }

  public async update(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    input: UpdateTaxNoteInput;
  }): Promise<TaxNote> {
    const current =
      await this.repository.getById({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    TaxNoteRules.ensureDraft(
      current.status,
    );

    const input =
      validateUpdateTaxNote(params.input);

    const validation =
      TaxNoteRules.validateUpdate({
        taxNoteType:
          current.taxNoteType,
        input,
      });

    if (validation) {
      TaxNoteRules.ensureValid(
        validation,
      );
    }

    return this.repository.update({
      tenantId: params.tenantId,
      financeTenantId:
        params.financeTenantId,
      organizationId:
        params.organizationId,
      id: params.id,
      input,
      userId: params.userId,
      now: this.now(),
    });
  }

  public async getById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<TaxNote> {
    return this.repository.getById(
      params,
    );
  }

  public async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: TaxNoteListFilter;
  }): Promise<TaxNoteListItem[]> {
    return this.repository.list(
      params,
    );
  }

  public async listEvents(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    taxNoteId: string;
  }): Promise<TaxNoteEvent[]> {
    return this.repository.listEvents(
      params,
    );
  }

  public async calculateValidation(
    params: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      id: string;
    },
  ): Promise<TaxNoteValidationResult> {
    const taxNote =
      await this.repository.getById(
        params,
      );

    return TaxNoteRules.validateDocument(
      taxNote.taxNoteType,
      taxNote.lines.map(
        (line) => ({
          originalDocumentLineId:
            line.originalDocumentLineId ??
            undefined,
          itemType: line.itemType,
          itemSourceId:
            line.itemSourceId ??
            undefined,
          description:
            line.description,
          classificationSystem:
            line.classificationSystem ??
            undefined,
          classificationId:
            line.classificationId ??
            undefined,
          classificationCode:
            line.classificationCode ??
            undefined,
          classificationDescription:
            line.classificationDescription ??
            undefined,
          quantity:
            line.quantity,
          unitCode:
            line.unitCode ??
            undefined,
          originalUnitRate:
            line.originalUnitRate,
          revisedUnitRate:
            line.revisedUnitRate,
          originalTaxableAmount:
            line.originalTaxableAmount,
          revisedTaxableAmount:
            line.revisedTaxableAmount,
          originalTaxRate:
            line.originalTaxRate,
          revisedTaxRate:
            line.revisedTaxRate,
          originalTaxAmount:
            line.originalTaxAmount,
          revisedTaxAmount:
            line.revisedTaxAmount,
          originalGrossAmount:
            line.originalGrossAmount,
          revisedGrossAmount:
            line.revisedGrossAmount,
          taxTreatmentCode:
            line.taxTreatmentCode ??
            undefined,
          taxProfileId:
            line.taxProfileId ??
            undefined,
          reverseChargeApplicable:
            line.reverseChargeApplicable,
          cessApplicable:
            line.cessApplicable,
          revenueOrExpenseAccountId:
            line.revenueOrExpenseAccountId ??
            undefined,
          partyControlAccountId:
            line.partyControlAccountId ??
            undefined,
          cgstAccountId:
            line.cgstAccountId ??
            undefined,
          sgstAccountId:
            line.sgstAccountId ??
            undefined,
          igstAccountId:
            line.igstAccountId ??
            undefined,
          cessAccountId:
            line.cessAccountId ??
            undefined,
          legislativeVersionId:
            line.legislativeVersionId ??
            undefined,
          determinationSnapshotId:
            line.determinationSnapshotId ??
            undefined,
          reportingMappingId:
            line.reportingMappingId ??
            undefined,
          taxComponents:
            line.taxComponents.map(
              (component) => ({
                componentCode:
                  component.componentCode,
                originalRate:
                  component.originalRate,
                revisedRate:
                  component.revisedRate,
                originalAmount:
                  component.originalAmount,
                revisedAmount:
                  component.revisedAmount,
                taxAccountId:
                  component.taxAccountId ??
                  undefined,
              }),
            ),
        }),
      ),
    );
  }

  public async validate(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
  }): Promise<TaxNote> {
    const taxNote =
      await this.repository.getById({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    TaxNoteRules.ensureDraft(
      taxNote.status,
    );

    const validation =
      await this.calculateValidation({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    TaxNoteRules.ensureValid(
      validation,
    );

    TaxNoteRules.ensureStatusTransition(
      taxNote.status,
      "VALIDATED",
    );

    const updated =
      await this.repository.updateStatus({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
        fromStatuses: ["DRAFT"],
        toStatus: "VALIDATED",
        userId: params.userId,
        now: this.now(),
      });

    await this.appendLifecycleEvent({
      taxNote: updated,
      eventType:
        "TaxNoteValidated",
      userId: params.userId,
      payload: {
        validation,
      },
    });

    return updated;
  }

  public async returnToDraft(
    params: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      id: string;
      userId: string | null;
      reason?: string;
    },
  ): Promise<TaxNote> {
    const current =
      await this.repository.getById({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    TaxNoteRules.ensureStatusTransition(
      current.status,
      "DRAFT",
    );

    const updated =
      await this.repository.updateStatus({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
        fromStatuses: ["VALIDATED"],
        toStatus: "DRAFT",
        userId: params.userId,
        now: this.now(),
      });

    await this.appendLifecycleEvent({
      taxNote: updated,
      eventType:
        "TaxNoteReturnedToDraft",
      userId: params.userId,
      payload: {
        reason:
          params.reason ?? null,
      },
    });

    return updated;
  }

  public async approve(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
  }): Promise<TaxNote> {
    const current =
      await this.repository.getById({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    TaxNoteRules.ensureApprovable(
      current.status,
    );

    const validation =
      await this.calculateValidation({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    TaxNoteRules.ensureValid(
      validation,
    );

    TaxNoteRules.ensureStatusTransition(
      current.status,
      "APPROVED",
    );

    const updated =
      await this.repository.updateStatus({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
        fromStatuses: ["VALIDATED"],
        toStatus: "APPROVED",
        userId: params.userId,
        now: this.now(),
      });

    await this.appendLifecycleEvent({
      taxNote: updated,
      eventType:
        "TaxNoteApproved",
      userId: params.userId,
      payload: null,
    });

    return updated;
  }

  public async returnToValidated(
    params: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      id: string;
      userId: string | null;
      reason?: string;
    },
  ): Promise<TaxNote> {
    const current =
      await this.repository.getById({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    TaxNoteRules.ensureStatusTransition(
      current.status,
      "VALIDATED",
    );

    const updated =
      await this.repository.updateStatus({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
        fromStatuses: ["APPROVED"],
        toStatus: "VALIDATED",
        userId: params.userId,
        now: this.now(),
      });

    await this.appendLifecycleEvent({
      taxNote: updated,
      eventType:
        "TaxNoteReturnedToValidated",
      userId: params.userId,
      payload: {
        reason:
          params.reason ?? null,
      },
    });

    return updated;
  }

  public async cancel(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    reason: string;
  }): Promise<TaxNote> {
    const current =
      await this.repository.getById({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    TaxNoteRules.ensureCancellable(
      current.status,
    );

    TaxNoteRules.ensureStatusTransition(
      current.status,
      "CANCELLED",
    );

    const reason =
      this.requiredString(
        params.reason,
        "reason",
      );

    const updated =
      await this.repository.updateStatus({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
        fromStatuses: [
          "DRAFT",
          "VALIDATED",
          "APPROVED",
        ],
        toStatus: "CANCELLED",
        userId: params.userId,
        now: this.now(),
      });

    await this.appendLifecycleEvent({
      taxNote: updated,
      eventType:
        "TaxNoteCancelled",
      userId: params.userId,
      payload: {
        reason,
      },
    });

    return updated;
  }

  public async evaluateReportingReadiness(
    params: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      id: string;
    },
  ): Promise<TaxNoteReportingReadinessResult> {
    const taxNote =
      await this.repository.getById(
        params,
      );

    return TaxNoteRules
      .evaluateReportingReadiness(
        taxNote,
      );
  }

  public async markReportingReady(
    params: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      id: string;
      userId: string | null;
    },
  ): Promise<TaxNote> {
    const taxNote =
      await this.repository.getById({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    const readiness =
      TaxNoteRules
        .evaluateReportingReadiness(
          taxNote,
        );

    if (!readiness.isReady) {
      throw new Error(
        readiness.errors.join("; "),
      );
    }

    const updated =
      await this.repository
        .updateReportingStatus({
          tenantId: params.tenantId,
          financeTenantId:
            params.financeTenantId,
          organizationId:
            params.organizationId,
          id: params.id,
          reportingStatus: "READY",
          userId: params.userId,
          now: this.now(),
        });

    await this.appendLifecycleEvent({
      taxNote: updated,
      eventType:
        "TaxNoteReportingReady",
      userId: params.userId,
      payload: {
        warnings:
          readiness.warnings,
      },
    });

    return updated;
  }

  private async appendLifecycleEvent(
    params: {
      taxNote: TaxNote;
      eventType: string;
      userId: string | null;
      payload:
        Record<string, unknown> |
        null;
    },
  ): Promise<void> {
    await this.repository.appendEvent({
      tenantId:
        params.taxNote.tenantId,
      financeTenantId:
        params.taxNote.financeTenantId,
      organizationId:
        params.taxNote.organizationId,
      taxNoteId:
        params.taxNote.id,
      eventType:
        params.eventType,
      eventPayload:
        params.payload
          ? JSON.stringify(
              params.payload,
            )
          : null,
      userId:
        params.userId,
      now:
        this.now(),
    });
  }
}
