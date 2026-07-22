import {
  PostingRepository,
} from "../../posting-engine/repositories/posting.repository";
import {
  PostingService,
} from "../../posting-engine/services/posting.service";
import {
  BaseFinanceService,
} from "../../shared/base/BaseFinanceService";
import {
  TaxNoteRules,
} from "../business-rules";
import type {
  TaxNote,
} from "../entities";
import {
  TaxNoteRepository,
} from "../repositories";
import {
  TaxNotePostingBuilder,
  type TaxNotePostingPlan,
} from "../builders";

import {
  TransactionStatutoryPreviewService,
  TransactionStatutorySnapshotService,
  type TransactionStatutorySnapshot,
} from "../../transaction-foundation";

export class TaxNotePostingService
  extends BaseFinanceService {
  private readonly taxNoteRepository:
    TaxNoteRepository;

  private readonly postingService:
    PostingService;

  private readonly statutoryPreviewService:
    TransactionStatutoryPreviewService;

  private readonly statutorySnapshotService:
    TransactionStatutorySnapshotService;

  private readonly builder =
    new TaxNotePostingBuilder();

  public constructor(
    db: D1Database,
  ) {
    super();

    this.taxNoteRepository =
      new TaxNoteRepository(db);

    this.postingService =
      new PostingService(
        new PostingRepository(db),
      );

    this.statutoryPreviewService =
      new TransactionStatutoryPreviewService(
        db,
      );

    this.statutorySnapshotService =
      new TransactionStatutorySnapshotService(
        db,
      );
  }

  private applicableLineIds(
    taxNote: TaxNote,
  ): string[] {
    return taxNote.lines
      .filter(
        (line) =>
          line.itemType === "GOODS" ||
          line.itemType === "SERVICE",
      )
      .map((line) => line.id);
  }

  private validateSnapshotsAgainstTaxNote(
    taxNote: TaxNote,
    snapshots:
      TransactionStatutorySnapshot[],
  ): void {
    const snapshotByLineId =
      new Map(
        snapshots.map(
          (snapshot) => [
            snapshot.documentLineId,
            snapshot,
          ],
        ),
      );

    for (const line of taxNote.lines) {
      if (
        line.itemType !== "GOODS" &&
        line.itemType !== "SERVICE"
      ) {
        continue;
      }

      const snapshot =
        snapshotByLineId.get(
          line.id,
        );

      if (!snapshot) {
        throw new Error(
          `Active statutory snapshot is missing for Tax Note line '${line.id}'.`,
        );
      }

      if (
        snapshot.transactionDate !==
        taxNote.taxNoteDate
      ) {
        throw new Error(
          `Statutory snapshot transaction date does not match Tax Note line '${line.id}'.`,
        );
      }

      if (
        snapshot.requestedClassificationCode !==
        (line.classificationCode ?? "")
      ) {
        throw new Error(
          `Statutory snapshot classification does not match Tax Note line '${line.id}'.`,
        );
      }

      if (
        Math.abs(
          snapshot.totalGstRate -
          line.revisedTaxRate,
        ) > 0.000001
      ) {
        throw new Error(
          `Statutory snapshot GST rate does not match the revised Tax Note rate for line '${line.id}'.`,
        );
      }

      if (
        snapshot.reverseChargeApplicable !==
        line.reverseChargeApplicable
      ) {
        throw new Error(
          `Statutory snapshot reverse-charge treatment does not match Tax Note line '${line.id}'.`,
        );
      }

      const componentRates =
        new Map(
          line.taxComponents.map(
            (component) => [
              component.componentCode,
              component.revisedRate,
            ],
          ),
        );

      const expectedRates:
        Array<
          [
            "CGST" | "SGST" | "IGST" | "UTGST",
            number,
          ]
        > = [
          ["CGST", snapshot.cgstRate],
          ["SGST", snapshot.sgstRate],
          ["IGST", snapshot.igstRate],
          ["UTGST", snapshot.utgstRate],
        ];

      for (
        const [
          componentCode,
          expectedRate,
        ] of expectedRates
      ) {
        const actualRate =
          componentRates.get(
            componentCode,
          ) ?? 0;

        if (
          Math.abs(
            actualRate -
            expectedRate,
          ) > 0.000001
        ) {
          throw new Error(
            `Statutory snapshot ${componentCode} rate does not match Tax Note line '${line.id}'.`,
          );
        }
      }

      const actualCessRate =
        componentRates.get(
          "CESS",
        ) ?? 0;

      const expectedCessRate =
        snapshot.cessRate ?? 0;

      if (
        Math.abs(
          actualCessRate -
          expectedCessRate,
        ) > 0.000001
      ) {
        throw new Error(
          `Statutory snapshot CESS rate does not match Tax Note line '${line.id}'.`,
        );
      }
    }
  }

  private async requireValidSnapshots(
    taxNote: TaxNote,
  ): Promise<
    TransactionStatutorySnapshot[]
  > {
    const snapshots =
      await this.statutorySnapshotService
        .requireCompleteActiveSnapshots({
          tenantId:
            taxNote.tenantId,
          financeTenantId:
            taxNote.financeTenantId,
          organizationId:
            taxNote.organizationId,
          documentType:
            taxNote.taxNoteType,
          documentId:
            taxNote.id,
          applicableLineIds:
            this.applicableLineIds(
              taxNote,
            ),
        });

    this.validateSnapshotsAgainstTaxNote(
      taxNote,
      snapshots,
    );

    return snapshots;
  }

  public async buildPlan(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
  }): Promise<TaxNotePostingPlan> {
    const taxNote =
      await this.taxNoteRepository
        .getById({
          tenantId: params.tenantId,
          financeTenantId:
            params.financeTenantId,
          organizationId:
            params.organizationId,
          id: params.id,
        });

    TaxNoteRules.ensurePostable(
      taxNote.status,
    );

    return this.builder.build({
      taxNote,
      userId: params.userId,
    });
  }

  public async post(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
  }): Promise<TaxNote> {
    const taxNote =
      await this.taxNoteRepository
        .getById({
          tenantId: params.tenantId,
          financeTenantId:
            params.financeTenantId,
          organizationId:
            params.organizationId,
          id: params.id,
        });

    TaxNoteRules.ensurePostable(
      taxNote.status,
    );

    if (taxNote.postingRequestId) {
      throw new Error(
        "Tax Note already has a posting request.",
      );
    }

    const statutoryPreview =
      await this.statutoryPreviewService
        .preview({
          documentType:
            taxNote.taxNoteType,
          documentId:
            taxNote.id,
          transactionDate:
            taxNote.taxNoteDate,
          supplyType:
            taxNote.supplyType,
          lawVersion: "2017",
          lines:
            taxNote.lines.map(
              (line) => ({
                lineId: line.id,
                lineNumber:
                  line.lineNumber,
                itemType:
                  line.itemType,
                description:
                  line.description,
                classificationCode:
                  line.classificationCode,
                reverseChargeApplicable:
                  line
                    .reverseChargeApplicable,
                conditionContext: {
                  statutoryReasonCode:
                    taxNote
                      .statutoryReasonCode,
                  originalDocumentType:
                    taxNote
                      .originalDocumentType,
                  originalDocumentId:
                    taxNote
                      .originalDocumentId,
                  partyId:
                    taxNote.partyId,
                  taxTreatmentCode:
                    line
                      .taxTreatmentCode,
                },
              }),
            ),
        });

    this.statutorySnapshotService
      .ensurePostable(
        statutoryPreview,
      );

    await this.statutorySnapshotService
      .persistFromPreview({
        tenantId:
          taxNote.tenantId,
        financeTenantId:
          taxNote.financeTenantId,
        organizationId:
          taxNote.organizationId,
        documentType:
          taxNote.taxNoteType,
        documentId:
          taxNote.id,
        preview:
          statutoryPreview,
        createdBy:
          params.userId,
      });

    const statutorySnapshots =
      await this.requireValidSnapshots(
        taxNote,
      );

    const plan =
      this.builder.build({
        taxNote,
        userId: params.userId,
      });

    const postingRequest =
      await this.postingService
        .createRequest(
          plan.postingRequest,
        );

    await this.postingService
      .validateRequest(
        taxNote.tenantId,
        taxNote.financeTenantId,
        taxNote.organizationId,
        postingRequest.id,
        params.userId,
      );

    await this.postingService
      .postRequest(
        taxNote.tenantId,
        taxNote.financeTenantId,
        taxNote.organizationId,
        postingRequest.id,
        params.userId,
      );

    const updated =
      await this.taxNoteRepository
        .updateStatus({
          tenantId: taxNote.tenantId,
          financeTenantId:
            taxNote.financeTenantId,
          organizationId:
            taxNote.organizationId,
          id: taxNote.id,
          fromStatuses: ["APPROVED"],
          toStatus: "POSTED",
          postingRequestId:
            postingRequest.id,
          userId: params.userId,
          now: this.now(),
        });

    await this.taxNoteRepository
      .appendEvent({
        tenantId: updated.tenantId,
        financeTenantId:
          updated.financeTenantId,
        organizationId:
          updated.organizationId,
        taxNoteId: updated.id,
        eventType: "TaxNotePosted",
        eventPayload:
          JSON.stringify({
            postingRequestId:
              postingRequest.id,
            totalDebit:
              plan.totalDebit,
            totalCredit:
              plan.totalCredit,
            statutorySnapshotCount:
              statutorySnapshots.length,
            statutorySnapshotIds:
              statutorySnapshots.map(
                (snapshot) =>
                  snapshot.id,
              ),
            statutoryDeterminationHashes:
              statutorySnapshots.map(
                (snapshot) =>
                  snapshot
                    .determinationHash,
              ),
            statutoryRateIds:
              statutorySnapshots.map(
                (snapshot) =>
                  snapshot.selectedRateId,
              ),
            statutoryNotifications:
              statutorySnapshots.map(
                (snapshot) => ({
                  number:
                    snapshot
                      .notificationNumber,
                  date:
                    snapshot
                      .notificationDate,
                  serialNumber:
                    snapshot
                      .notificationSerialNumber,
                }),
              ),
          }),
        userId: params.userId,
        now: this.now(),
      });

    return updated;
  }
}
