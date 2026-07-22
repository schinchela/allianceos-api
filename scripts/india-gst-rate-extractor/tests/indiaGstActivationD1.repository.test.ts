import assert from "node:assert/strict";
import test from "node:test";
import type {
  IndiaGstActivationManifest,
} from "../src/contracts/indiaGstActivation.types.js";
import type {
  D1DatabaseLike,
  D1PreparedStatementLike,
  D1ResultLike,
} from "../src/contracts/indiaGstD1Persistence.types.js";
import {
  recordsChecksum,
  candidateChecksum,
} from "../src/activation/activationChecksum.service.js";
import {
  IndiaGstActivationD1Repository,
} from "../src/persistence/d1/indiaGstActivationD1.repository.js";

class FakeStatement
implements D1PreparedStatementLike {
  values: unknown[] = [];

  constructor(
    readonly sql: string,
    private readonly db:
      FakeDatabase,
  ) {}

  bind(
    ...values: unknown[]
  ): D1PreparedStatementLike {
    this.values = values;
    return this;
  }

  async first<T>():
    Promise<T | null> {
    return this.db.first<T>(
      this,
    );
  }

  async all<T>(): Promise<{
    success: boolean;
    results: T[];
  }> {
    return {
      success: true,
      results: [],
    };
  }

  async run():
    Promise<D1ResultLike> {
    return {
      success: true,
    };
  }
}

class FakeDatabase
implements D1DatabaseLike {
  activeActivationId:
    string | undefined;
  headers =
    new Map<
      string,
      {
        activation_id: string;
        activation_status: string;
        record_count: number;
        records_checksum_sha256:
          string;
        source_candidate_id:
          string;
        supersedes_activation_id:
          string | null;
      }
    >();
  recordCounts =
    new Map<string, number>();

  prepare(
    query: string,
  ): D1PreparedStatementLike {
    return new FakeStatement(
      query,
      this,
    );
  }

  async first<T>(
    statement: FakeStatement,
  ): Promise<T | null> {
    const sql =
      statement.sql
        .replace(/\s+/gu, " ")
        .trim();

    if (
      sql.includes(
        "source_activation_candidate_id = ?",
      )
    ) {
      const [
        activationId,
        candidateId,
      ] = statement.values as [
        string,
        string,
      ];
      const match = [
        ...this.headers.values(),
      ].find(
        (item) =>
          item.activation_id ===
            activationId ||
          item.source_candidate_id ===
            candidateId,
      );
      return (match ??
        null) as T | null;
    }

    if (
      sql.includes(
        "FROM finance_india_gst_rate_active_version",
      )
    ) {
      return this.activeActivationId
        ? ({
            activation_id:
              this.activeActivationId,
          } as T)
        : null;
    }

    if (
      sql.includes(
        "COUNT(*) AS record_count",
      )
    ) {
      const [activationId] =
        statement.values as [
          string,
        ];
      return {
        record_count:
          this.recordCounts.get(
            activationId,
          ) ?? 0,
      } as T;
    }

    if (
      sql.includes(
        "records_checksum_sha256",
      ) &&
      sql.includes(
        "WHERE activation_id = ?",
      )
    ) {
      const [activationId] =
        statement.values as [
          string,
        ];
      return (this.headers.get(
        activationId,
      ) ?? null) as T | null;
    }

    if (
      sql.includes(
        "supersedes_activation_id",
      ) &&
      sql.includes(
        "WHERE activation_id = ?",
      )
    ) {
      const [activationId] =
        statement.values as [
          string,
        ];
      const header =
        this.headers.get(
          activationId,
        );
      return header
        ? ({
            activation_id:
              header.activation_id,
            activation_status:
              header.activation_status,
            supersedes_activation_id:
              header
                .supersedes_activation_id,
          } as T)
        : null;
    }

    return null;
  }

  async batch(
    statements:
      D1PreparedStatementLike[],
  ): Promise<D1ResultLike[]> {
    for (const raw of statements) {
      const statement =
        raw as FakeStatement;
      const sql =
        statement.sql
          .replace(/\s+/gu, " ")
          .trim();

      if (
        sql.startsWith(
          "INSERT INTO finance_india_gst_rate_activations",
        )
      ) {
        const values =
          statement.values;
        const activationId =
          values[0] as string;
        const sourceCandidateId =
          values[6] as string;
        const recordCount =
          values[13] as number;
        const checksum =
          values[16] as string;
        const prior =
          values[18] as
            | string
            | null;

        this.headers.set(
          activationId,
          {
            activation_id:
              activationId,
            activation_status:
              "ACTIVE",
            record_count:
              recordCount,
            records_checksum_sha256:
              checksum,
            source_candidate_id:
              sourceCandidateId,
            supersedes_activation_id:
              prior,
          },
        );
      }

      if (
        sql.startsWith(
          "INSERT INTO finance_india_gst_rate_records",
        )
      ) {
        const activationId =
          statement
            .values[0] as string;
        const rowCount =
          statement.values.length /
          45;
        this.recordCounts.set(
          activationId,
          (this.recordCounts.get(
            activationId,
          ) ?? 0) + rowCount,
        );
      }

      if (
        sql.startsWith(
          "INSERT INTO finance_india_gst_rate_active_version",
        )
      ) {
        this.activeActivationId =
          statement.values[0] as string;
      }

      if (
        sql.startsWith(
          "UPDATE finance_india_gst_rate_activations",
        ) &&
        sql.includes(
          "activation_status = 'SUPERSEDED'",
        )
      ) {
        const priorId =
          statement
            .values[3] as string;
        const prior =
          this.headers.get(
            priorId,
          );
        if (prior) {
          prior.activation_status =
            "SUPERSEDED";
        }
      }
    }

    return statements.map(() => ({
      success: true,
    }));
  }
}

function manifest():
  IndiaGstActivationManifest {
  const records = [
    {
      stagingRecordId:
        "stage_1",
      idempotencyKey: "key_1",
      status:
        "READY_FOR_ACTIVATION" as const,
      automaticActivationAllowed:
        true,
      quarantineReasons: [],
      sourceDatasetId:
        "dataset_1",
      sourceVersion:
        "version_1",
      lawVersion:
        "CGST-ACT-2017",
      record: {
        classificationSystem:
          "HSN" as const,
        classificationCode:
          "0101",
        matchScope:
          "HEADING" as const,
        rateEntryType:
          "STANDARD" as const,
        taxability:
          "TAXABLE" as const,
        totalGstRate: 5,
        automaticActivationAllowed:
          true,
        reverseChargeApplicable:
          false,
        notificationNumber:
          "09/2025",
        metadata: {
          sourceRecordId:
            "source_1",
          sourceFile: "test.pdf",
          sourceFileChecksumSha256:
            "abc",
          sourcePage: 1,
          sourceAuthority: "CBIC",
          sourceTier: "CBIC" as const,
          verificationStatus:
            "MANUALLY_VERIFIED" as const,
          notificationType:
            "CENTRAL_TAX_RATE",
          statutoryLayer:
            "BASE_GST_RATE" as const,
          rawClassificationExpression:
            "0101",
          normalizedClassificationCodes:
            ["0101"],
          includedCodes:
            ["0101"],
          excludedCodes: [],
          extractionMethod:
            "PDF_TEXT_LAYOUT",
          extractionConfidence:
            "HIGH",
          extractorVersion: "test",
          manualReviewRequired:
            false,
          manualReviewReasons: [],
          automaticActivationAllowed:
            true,
          expansionIndex: 0,
          expansionCount: 1,
          canonicalSourceFile:
            "canonical.json",
          canonicalSourceRecordIndex:
            0,
        },
      },
    },
  ];

  const base = {
    activationCandidateId:
      "candidate_1",
    candidateStatus:
      "ELIGIBLE_FOR_MANUAL_ACTIVATION" as const,
    createdAt:
      "2026-07-15T00:00:00.000Z",
    sourceReviewQueueId:
      "queue_1",
    sourceStagingDatasetId:
      "staging_1",
    sourceDatasetId:
      "dataset_1",
    sourceVersion:
      "version_1",
    lawVersion:
      "CGST-ACT-2017",
    effectiveFrom:
      "2025-09-22",
    includedRecordCount: 1,
    automaticallyReadyCount: 1,
    manuallyApprovedCount: 0,
    excludedRecordCount: 0,
    blockedRecordCount: 0,
    activationBlocked: false,
    activationBlockReasons: [],
    records,
    excludedReviewItems: [],
  };

  return {
    activationId:
      "activation_1",
    activationStatus:
      "ACTIVE",
    activatedAt:
      "2026-07-15T01:00:00.000Z",
    activatedBy: {
      operatorId:
        "operator_1",
      reason:
        "Activate test.",
    },
    sourceActivationCandidateId:
      base.activationCandidateId,
    sourceReviewQueueId:
      base.sourceReviewQueueId,
    sourceStagingDatasetId:
      base.sourceStagingDatasetId,
    sourceDatasetId:
      base.sourceDatasetId,
    sourceVersion:
      base.sourceVersion,
    lawVersion:
      base.lawVersion,
    effectiveFrom:
      base.effectiveFrom,
    recordCount: 1,
    automaticallyReadyCount: 1,
    manuallyApprovedCount: 0,
    recordsChecksumSha256:
      recordsChecksum(records),
    candidateChecksumSha256:
      candidateChecksum(base),
    records,
  };
}

test(
  "persists and verifies activation in one D1 batch",
  async () => {
    const db =
      new FakeDatabase();
    const repository =
      new IndiaGstActivationD1Repository(
        db,
      );

    const result =
      await repository
        .persistActivation(
          manifest(),
        );

    assert.equal(result.valid, true);
    assert.equal(
      result.persisted,
      true,
    );
    assert.equal(
      result.insertedRecordCount,
      1,
    );
    assert.equal(
      result.activeActivationId,
      "activation_1",
    );
  },
);

test(
  "prevents duplicate D1 persistence",
  async () => {
    const db =
      new FakeDatabase();
    const repository =
      new IndiaGstActivationD1Repository(
        db,
      );
    const source = manifest();

    const first =
      await repository
        .persistActivation(source);
    const second =
      await repository
        .persistActivation(source);

    assert.equal(first.valid, true);
    assert.equal(second.valid, false);
    assert.equal(
      second.persisted,
      false,
    );
  },
);
