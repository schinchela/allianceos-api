import {
  DocumentAllocationRepository,
} from "../../allocation-engine";

import type {
  DocumentAllocation,
} from "../../allocation-engine";

import type {
  DocumentOutstanding,
} from "../entities";

import {
  DocumentOutstandingRepository,
} from "../repositories";

export class DocumentOutstandingReportService {
  constructor(
    private readonly repository: DocumentOutstandingRepository,
    private readonly allocationRepository?: DocumentAllocationRepository,
  ) {}

  async outstandingRegister(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    partyId?: string | null;
    accountId?: string | null;
  }): Promise<DocumentOutstanding[]> {
    return this.repository.listOpen(params);
  }

  async ageingReport(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    partyId?: string | null;
    accountId?: string | null;
  }): Promise<{
    bucket: string;
    count: number;
    outstandingAmount: number;
  }[]> {
    const rows =
      await this.repository.listOpen(params);

    const buckets =
      new Map<
        string,
        {
          bucket: string;
          count: number;
          outstandingAmount: number;
        }
      >();

    for (const row of rows) {
      const bucket =
        row.ageBucket ?? "UNCLASSIFIED";

      const existing =
        buckets.get(bucket) ?? {
          bucket,
          count: 0,
          outstandingAmount: 0,
        };

      existing.count += 1;
      existing.outstandingAmount += row.outstandingAmount;

      buckets.set(bucket, existing);
    }

    return Array.from(buckets.values()).sort(
      (a, b) =>
        a.bucket.localeCompare(b.bucket),
    );
  }

  async allocationHistory(params: {
    settlementId?: string | null;
    sourceDocumentType?: string | null;
    sourceDocumentId?: string | null;
    targetDocumentType?: string | null;
    targetDocumentId?: string | null;
  }): Promise<DocumentAllocation[]> {
    if (!this.allocationRepository) {
      return [];
    }

    if (params.settlementId) {
      return this.allocationRepository.listBySettlement(
        params.settlementId,
      );
    }

    if (
      params.sourceDocumentType &&
      params.sourceDocumentId
    ) {
      return this.allocationRepository.listBySourceDocument({
        sourceDocumentType:
          params.sourceDocumentType,
        sourceDocumentId:
          params.sourceDocumentId,
      });
    }

    if (
      params.targetDocumentType &&
      params.targetDocumentId
    ) {
      return this.allocationRepository.listByTargetDocument({
        targetDocumentType:
          params.targetDocumentType,
        targetDocumentId:
          params.targetDocumentId,
      });
    }

    return [];
  }
}