import type {
  TransactionStatutoryPreview,
} from "../entities/transactionStatutoryPreview.types";

import type {
  ReverseTransactionStatutorySnapshotsInput,
  SupersedeTransactionStatutorySnapshotsInput,
  TransactionStatutorySnapshot,
  TransactionStatutorySnapshotDocumentRef,
  TransactionStatutorySnapshotDocumentType,
} from "../entities/transactionStatutorySnapshot.types";

import {
  TransactionStatutorySnapshotRepository,
} from "../repositories/transactionStatutorySnapshot.repository";

function makeId(): string {
  return `ftss_${crypto
    .randomUUID()
    .replace(/-/g, "")}`;
}

async function sha256(
  value: string,
): Promise<string> {
  const bytes =
    new TextEncoder().encode(value);

  const digest =
    await crypto.subtle.digest(
      "SHA-256",
      bytes,
    );

  return Array.from(
    new Uint8Array(digest),
  )
    .map((byte) =>
      byte
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
}

export class TransactionStatutorySnapshotService {
  private readonly repository:
    TransactionStatutorySnapshotRepository;

  public constructor(
    db: D1Database,
  ) {
    this.repository =
      new TransactionStatutorySnapshotRepository(
        db,
      );
  }

  public ensurePostable(
    preview: TransactionStatutoryPreview,
  ): void {
    if (preview.blocking) {
      const failedLines =
        preview.lines
          .filter(
            (line) =>
              line.status === "FAILED" ||
              line.status ===
                "MANUAL_REVIEW",
          )
          .map(
            (line) =>
              `line ${line.lineNumber}`,
          )
          .join(", ");

      throw new Error(
        `Statutory determination blocks posting for ${failedLines || "one or more lines"}.`,
      );
    }

    const applicableLines =
      preview.lines.filter(
        (line) =>
          line.status !==
          "NOT_APPLICABLE",
      );

    if (
      applicableLines.length !==
      preview.determinedLineCount
    ) {
      throw new Error(
        "Every applicable transaction line must have a completed statutory determination before posting.",
      );
    }
  }

  public async listActiveForDocument(
    input: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      documentType:
        TransactionStatutorySnapshotDocumentType;
      documentId: string;
    },
  ): Promise<
    TransactionStatutorySnapshot[]
  > {
    return this.repository
      .listActiveForDocument(
        input,
      );
  }

  public async requireCompleteActiveSnapshots(
    input: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      documentType:
        TransactionStatutorySnapshotDocumentType;
      documentId: string;
      applicableLineIds: string[];
    },
  ): Promise<
    TransactionStatutorySnapshot[]
  > {
    const snapshots =
      await this.listActiveForDocument(
        input,
      );

    const expectedLineIds =
      new Set(
        input.applicableLineIds,
      );

    const snapshotsByLineId =
      new Map<
        string,
        TransactionStatutorySnapshot
      >();

    for (const snapshot of snapshots) {
      if (
        snapshotsByLineId.has(
          snapshot.documentLineId,
        )
      ) {
        throw new Error(
          `Multiple active statutory snapshots exist for document line '${snapshot.documentLineId}'.`,
        );
      }

      snapshotsByLineId.set(
        snapshot.documentLineId,
        snapshot,
      );
    }

    for (
      const lineId of expectedLineIds
    ) {
      if (
        !snapshotsByLineId.has(
          lineId,
        )
      ) {
        throw new Error(
          `Active statutory snapshot is missing for document line '${lineId}'.`,
        );
      }
    }

    for (
      const snapshot of snapshots
    ) {
      if (
        !expectedLineIds.has(
          snapshot.documentLineId,
        )
      ) {
        throw new Error(
          `Unexpected active statutory snapshot exists for document line '${snapshot.documentLineId}'.`,
        );
      }
    }

    return snapshots;
  }


  public async listHistoryForDocument(
    input: TransactionStatutorySnapshotDocumentRef,
  ): Promise<TransactionStatutorySnapshot[]> {
    return this.repository.listHistoryForDocument(input);
  }

  public async reverseActiveSnapshots(
    input: ReverseTransactionStatutorySnapshotsInput,
  ): Promise<TransactionStatutorySnapshot[]> {
    const reason = input.reason.trim();

    if (!reason) {
      throw new Error("A reversal reason is required.");
    }

    const active = await this.listActiveForDocument(input);

    if (active.length === 0) {
      throw new Error(
        "No active statutory snapshots exist for this document.",
      );
    }

    const changed =
      await this.repository.transitionActiveForDocument({
        ...input,
        toStatus: "REVERSED",
        changedAt: new Date().toISOString(),
        reason,
        supersededByDocumentType: null,
        supersededByDocumentId: null,
      });

    if (changed !== active.length) {
      throw new Error(
        "The statutory snapshot reversal was incomplete.",
      );
    }

    return this.listHistoryForDocument(input);
  }

  public async supersedeActiveSnapshots(
    input: SupersedeTransactionStatutorySnapshotsInput,
  ): Promise<TransactionStatutorySnapshot[]> {
    const reason = input.reason.trim();

    if (!reason) {
      throw new Error("A supersession reason is required.");
    }

    if (!input.supersededByDocumentId.trim()) {
      throw new Error("A superseding document ID is required.");
    }

    if (
      input.documentType === input.supersededByDocumentType &&
      input.documentId === input.supersededByDocumentId
    ) {
      throw new Error(
        "A document cannot supersede its own statutory snapshots.",
      );
    }

    const active = await this.listActiveForDocument(input);

    if (active.length === 0) {
      throw new Error(
        "No active statutory snapshots exist for this document.",
      );
    }

    const changed =
      await this.repository.transitionActiveForDocument({
        ...input,
        toStatus: "SUPERSEDED",
        changedAt: new Date().toISOString(),
        reason,
      });

    if (changed !== active.length) {
      throw new Error(
        "The statutory snapshot supersession was incomplete.",
      );
    }

    return this.listHistoryForDocument(input);
  }

  public async persistFromPreview(
    input: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      documentType:
        TransactionStatutorySnapshotDocumentType;
      documentId: string;
      preview:
        TransactionStatutoryPreview;
      createdBy?: string | null;
    },
  ): Promise<void> {
    this.ensurePostable(
      input.preview,
    );

    const existing =
      await this.repository
        .listActiveForDocument({
          tenantId:
            input.tenantId,
          financeTenantId:
            input.financeTenantId,
          organizationId:
            input.organizationId,
          documentType:
            input.documentType,
          documentId:
            input.documentId,
        });

    const preparedRows = [];

    for (
      const line of input.preview.lines
    ) {
      if (
        line.status !== "DETERMINED" ||
        !line.determination?.snapshot
      ) {
        continue;
      }

      const determinationJson =
        JSON.stringify(
          line.determination,
        );

      preparedRows.push({
        line,
        determinationHash:
          await sha256(
            determinationJson,
          ),
      });
    }

    if (existing.length > 0) {
      if (
        existing.length !==
        preparedRows.length
      ) {
        throw new Error(
          "The existing active statutory snapshot set is incomplete or contains unexpected lines.",
        );
      }

      const existingByLineId =
        new Map(
          existing.map(
            (snapshot) => [
              snapshot.documentLineId,
              snapshot,
            ],
          ),
        );

      for (
        const prepared of preparedRows
      ) {
        const snapshot =
          existingByLineId.get(
            prepared.line.lineId,
          );

        if (!snapshot) {
          throw new Error(
            `The existing active statutory snapshot is missing for document line '${prepared.line.lineId}'.`,
          );
        }

        if (
          snapshot.determinationHash !==
          prepared.determinationHash
        ) {
          throw new Error(
            `The current statutory determination differs from the immutable snapshot for document line '${prepared.line.lineId}'.`,
          );
        }

        if (
          snapshot.documentLineNumber !==
          prepared.line.lineNumber
        ) {
          throw new Error(
            `The immutable statutory snapshot line number differs for document line '${prepared.line.lineId}'.`,
          );
        }
      }

      return;
    }

    const createdAt =
      new Date().toISOString();

    const rows =
      preparedRows.map(
        (prepared) => ({
          id: makeId(),
          tenantId:
            input.tenantId,
          financeTenantId:
            input.financeTenantId,
          organizationId:
            input.organizationId,
          documentType:
            input.documentType,
          documentId:
            input.documentId,
          documentLineId:
            prepared.line.lineId,
          documentLineNumber:
            prepared.line.lineNumber,
          snapshot:
            prepared.line
              .determination!
              .snapshot!,
          determination:
            prepared.line
              .determination!,
          determinationHash:
            prepared.determinationHash,
          createdAt,
          createdBy:
            input.createdBy ?? null,
        }),
      );

    await this.repository.createMany(
      rows,
    );
  }
}
