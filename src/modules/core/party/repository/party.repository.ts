import {
  ConflictError,
  NotFoundError,
} from "../../../shared/http/httpError";
import {
  BaseRepository,
} from "../../../shared/base/BaseRepository";

import type {
  CreatePartyDto,
  PartyListQueryDto,
  PartyListResultDto,
  UpdatePartyDto,
} from "../dto/party.dto";

import {
  mapPartyRow,
  type PartyEntity,
  type PartyListSortField,
  type PartyRow,
  type PartyStatus,
} from "../entities/party.entity";

interface CountRow {
  total: number;
}

interface PartyDependencyCountRow {
  addresses: number;
  contacts: number;
  bank_accounts: number;
  tax_registrations: number;
  documents: number;
  attachments: number;
  notes: number;
  communications: number;
  timeline_events: number;
  outgoing_relationships: number;
  incoming_relationships: number;
}

export interface PartyDependencyCounts {
  addresses: number;
  contacts: number;
  bankAccounts: number;
  taxRegistrations: number;
  documents: number;
  attachments: number;
  notes: number;
  communications: number;
  timelineEvents: number;
  outgoingRelationships: number;
  incomingRelationships: number;
  total: number;
}

const PARTY_SORT_COLUMNS: Record<
  PartyListSortField,
  string
> = {
  PARTY_CODE: "party_code",
  DISPLAY_NAME: "display_name",
  LEGAL_NAME: "legal_name",
  PARTY_KIND: "party_kind",
  STATUS: "status",
  CREATED_AT: "created_at",
  UPDATED_AT: "updated_at",
};

function normalizeCount(
  value: unknown,
): number {
  const parsed = Number(value);

  return Number.isFinite(parsed)
    ? parsed
    : 0;
}

export class PartyRepository extends BaseRepository {
  constructor(db: D1Database) {
    super(db);
  }

  async list(
    tenantId: string,
    query: PartyListQueryDto,
  ): Promise<PartyListResultDto> {
    const conditions: string[] = [
      "tenant_id = ?",
    ];

    const params: Array<
      string | number | null
    > = [tenantId];

    if (query.search) {
      const searchTerm =
        `%${query.search.toLowerCase()}%`;

      conditions.push(`
        (
          LOWER(party_code) LIKE ?
          OR LOWER(display_name) LIKE ?
          OR LOWER(COALESCE(legal_name, '')) LIKE ?
        )
      `);

      params.push(
        searchTerm,
        searchTerm,
        searchTerm,
      );
    }

    if (query.statuses.length > 0) {
      const placeholders =
        query.statuses
          .map(() => "?")
          .join(", ");

      conditions.push(
        `status IN (${placeholders})`,
      );

      params.push(
        ...query.statuses,
      );
    }

    if (
      query.partyKinds.length > 0
    ) {
      const placeholders =
        query.partyKinds
          .map(() => "?")
          .join(", ");

      conditions.push(
        `party_kind IN (${placeholders})`,
      );

      params.push(
        ...query.partyKinds,
      );
    }

    const whereClause =
      conditions.join(" AND ");

    const countRow =
      await this.first<CountRow>(
        `
        SELECT COUNT(*) AS total
        FROM parties
        WHERE ${whereClause}
        `,
        params,
      );

    const totalRecords =
      normalizeCount(countRow?.total);

    const totalPages =
      totalRecords === 0
        ? 0
        : Math.ceil(
            totalRecords /
              query.pageSize,
          );

    const offset =
      (query.page - 1) *
      query.pageSize;

    const sortColumn =
      PARTY_SORT_COLUMNS[
        query.sortBy
      ];

    const sortDirection =
      query.sortDirection === "DESC"
        ? "DESC"
        : "ASC";

    const rows =
      await this.all<PartyRow>(
        `
        SELECT
          id,
          tenant_id,
          party_code,
          display_name,
          legal_name,
          party_kind,
          status,
          version,
          created_at,
          created_by,
          updated_at,
          updated_by
        FROM parties
        WHERE ${whereClause}
        ORDER BY
          ${sortColumn} ${sortDirection},
          display_name ASC,
          party_code ASC,
          id ASC
        LIMIT ?
        OFFSET ?
        `,
        [
          ...params,
          query.pageSize,
          offset,
        ],
      );

    return {
      parties: rows.map(
        mapPartyRow,
      ),

      pagination: {
        page: query.page,
        pageSize: query.pageSize,

        totalRecords,
        totalPages,

        hasPreviousPage:
          query.page > 1,

        hasNextPage:
          totalPages > 0 &&
          query.page < totalPages,
      },
    };
  }

  async listActiveReferences(
    tenantId: string,
    search: string | null,
    limit: number,
  ): Promise<PartyEntity[]> {
    const normalizedSearch =
      search?.trim().toLowerCase() ??
      "";

    const params: Array<
      string | number | null
    > = [tenantId];

    let searchClause = "";

    if (normalizedSearch) {
      const searchTerm =
        `%${normalizedSearch}%`;

      searchClause = `
        AND (
          LOWER(party_code) LIKE ?
          OR LOWER(display_name) LIKE ?
          OR LOWER(COALESCE(legal_name, '')) LIKE ?
        )
      `;

      params.push(
        searchTerm,
        searchTerm,
        searchTerm,
      );
    }

    params.push(limit);

    const rows =
      await this.all<PartyRow>(
        `
        SELECT
          id,
          tenant_id,
          party_code,
          display_name,
          legal_name,
          party_kind,
          status,
          version,
          created_at,
          created_by,
          updated_at,
          updated_by
        FROM parties
        WHERE tenant_id = ?
          AND status = 'ACTIVE'
          ${searchClause}
        ORDER BY
          display_name ASC,
          party_code ASC,
          id ASC
        LIMIT ?
        `,
        params,
      );

    return rows.map(mapPartyRow);
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<PartyEntity | null> {
    const row =
      await this.first<PartyRow>(
        `
        SELECT
          id,
          tenant_id,
          party_code,
          display_name,
          legal_name,
          party_kind,
          status,
          version,
          created_at,
          created_by,
          updated_at,
          updated_by
        FROM parties
        WHERE tenant_id = ?
          AND id = ?
        `,
        [tenantId, id],
      );

    return row
      ? mapPartyRow(row)
      : null;
  }

  async findByCode(
    tenantId: string,
    partyCode: string,
  ): Promise<PartyEntity | null> {
    const row =
      await this.first<PartyRow>(
        `
        SELECT
          id,
          tenant_id,
          party_code,
          display_name,
          legal_name,
          party_kind,
          status,
          version,
          created_at,
          created_by,
          updated_at,
          updated_by
        FROM parties
        WHERE tenant_id = ?
          AND party_code = ?
        `,
        [
          tenantId,
          partyCode,
        ],
      );

    return row
      ? mapPartyRow(row)
      : null;
  }

  async findByCodeExcludingId(
    tenantId: string,
    partyCode: string,
    excludedId: string,
  ): Promise<PartyEntity | null> {
    const row =
      await this.first<PartyRow>(
        `
        SELECT
          id,
          tenant_id,
          party_code,
          display_name,
          legal_name,
          party_kind,
          status,
          version,
          created_at,
          created_by,
          updated_at,
          updated_by
        FROM parties
        WHERE tenant_id = ?
          AND party_code = ?
          AND id <> ?
        `,
        [
          tenantId,
          partyCode,
          excludedId,
        ],
      );

    return row
      ? mapPartyRow(row)
      : null;
  }

  async create(record: {
    id: string;
    tenantId: string;
    dto: CreatePartyDto;
    userId: string | null;
    now: string;
  }): Promise<PartyEntity> {
    await this.run(
      `
      INSERT INTO parties (
        id,
        tenant_id,
        party_code,
        display_name,
        legal_name,
        party_kind,
        status,
        version,
        created_at,
        created_by,
        updated_at,
        updated_by
      )
      VALUES (
        ?, ?, ?, ?, ?, ?,
        ?, 1, ?, ?, ?, ?
      )
      `,
      [
        record.id,
        record.tenantId,
        record.dto.partyCode,
        record.dto.displayName,
        record.dto.legalName,
        record.dto.partyKind,
        record.dto.status,
        record.now,
        record.userId,
        record.now,
        record.userId,
      ],
    );

    const created =
      await this.findById(
        record.tenantId,
        record.id,
      );

    if (!created) {
      throw new NotFoundError(
        "The created party could not be read.",
        {
          code:
            "PARTY_CREATE_READ_FAILED",
        },
      );
    }

    return created;
  }

  async update(record: {
    tenantId: string;
    id: string;
    dto: UpdatePartyDto;
    userId: string | null;
    now: string;
  }): Promise<PartyEntity> {
    const existing =
      await this.findById(
        record.tenantId,
        record.id,
      );

    if (!existing) {
      throw new NotFoundError(
        "Party not found.",
        {
          code: "PARTY_NOT_FOUND",
        },
      );
    }

    const result = await this.run(
      `
      UPDATE parties
      SET
        party_code = ?,
        display_name = ?,
        legal_name = ?,
        party_kind = ?,
        status = ?,
        version = version + 1,
        updated_at = ?,
        updated_by = ?
      WHERE tenant_id = ?
        AND id = ?
        AND version = ?
      `,
      [
        record.dto.partyCode ??
          existing.partyCode,

        record.dto.displayName ??
          existing.displayName,

        record.dto.legalName !==
        undefined
          ? record.dto.legalName
          : existing.legalName,

        record.dto.partyKind ??
          existing.partyKind,

        record.dto.status ??
          existing.status,

        record.now,
        record.userId,

        record.tenantId,
        record.id,
        record.dto.version,
      ],
    );

    const changedRows =
      normalizeCount(
        result.meta?.changes,
      );

    if (changedRows === 0) {
      const current =
        await this.findById(
          record.tenantId,
          record.id,
        );

      if (!current) {
        throw new NotFoundError(
          "Party not found.",
          {
            code:
              "PARTY_NOT_FOUND",
          },
        );
      }

      throw new ConflictError(
        "The party was changed by another request. Refresh the record and try again.",
        {
          code:
            "PARTY_VERSION_CONFLICT",
          details: {
            suppliedVersion:
              record.dto.version,
            currentVersion:
              current.version,
          },
        },
      );
    }

    const updated =
      await this.findById(
        record.tenantId,
        record.id,
      );

    if (!updated) {
      throw new NotFoundError(
        "The updated party could not be read.",
        {
          code:
            "PARTY_UPDATE_READ_FAILED",
        },
      );
    }

    return updated;
  }

  async updateStatus(record: {
    tenantId: string;
    id: string;
    version: number;
    status: PartyStatus;
    userId: string | null;
    now: string;
  }): Promise<PartyEntity> {
    const result = await this.run(
      `
      UPDATE parties
      SET
        status = ?,
        version = version + 1,
        updated_at = ?,
        updated_by = ?
      WHERE tenant_id = ?
        AND id = ?
        AND version = ?
      `,
      [
        record.status,
        record.now,
        record.userId,
        record.tenantId,
        record.id,
        record.version,
      ],
    );

    const changedRows =
      normalizeCount(
        result.meta?.changes,
      );

    if (changedRows === 0) {
      const current =
        await this.findById(
          record.tenantId,
          record.id,
        );

      if (!current) {
        throw new NotFoundError(
          "Party not found.",
          {
            code:
              "PARTY_NOT_FOUND",
          },
        );
      }

      throw new ConflictError(
        "The party was changed by another request. Refresh the record and try again.",
        {
          code:
            "PARTY_VERSION_CONFLICT",
          details: {
            suppliedVersion:
              record.version,
            currentVersion:
              current.version,
          },
        },
      );
    }

    const updated =
      await this.findById(
        record.tenantId,
        record.id,
      );

    if (!updated) {
      throw new NotFoundError(
        "The updated party could not be read.",
        {
          code:
            "PARTY_STATUS_READ_FAILED",
        },
      );
    }

    return updated;
  }

  async getDependencyCounts(
    tenantId: string,
    partyId: string,
  ): Promise<PartyDependencyCounts> {
    const row =
      await this.first<PartyDependencyCountRow>(
        `
        SELECT
          (
            SELECT COUNT(*)
            FROM addresses
            WHERE tenant_id = ?
              AND owner_type = 'PARTY'
              AND owner_id = ?
          ) AS addresses,

          (
            SELECT COUNT(*)
            FROM contacts
            WHERE tenant_id = ?
              AND owner_type = 'PARTY'
              AND owner_id = ?
          ) AS contacts,

          (
            SELECT COUNT(*)
            FROM core_bank_accounts
            WHERE tenant_id = ?
              AND owner_type = 'PARTY'
              AND owner_id = ?
          ) AS bank_accounts,

          (
            SELECT COUNT(*)
            FROM core_tax_registrations
            WHERE tenant_id = ?
              AND owner_type = 'PARTY'
              AND owner_id = ?
          ) AS tax_registrations,

          (
            SELECT COUNT(*)
            FROM core_documents
            WHERE tenant_id = ?
              AND owner_type = 'PARTY'
              AND owner_id = ?
              AND status <> 'ARCHIVED'
          ) AS documents,

          (
            SELECT COUNT(*)
            FROM core_attachments
            WHERE tenant_id = ?
              AND owner_type = 'PARTY'
              AND owner_id = ?
              AND status <> 'ARCHIVED'
          ) AS attachments,

          (
            SELECT COUNT(*)
            FROM core_notes
            WHERE tenant_id = ?
              AND owner_type = 'PARTY'
              AND owner_id = ?
              AND status <> 'ARCHIVED'
          ) AS notes,

          (
            SELECT COUNT(*)
            FROM core_communications
            WHERE tenant_id = ?
              AND owner_type = 'PARTY'
              AND owner_id = ?
              AND status <> 'ARCHIVED'
          ) AS communications,

          (
            SELECT COUNT(*)
            FROM core_timeline
            WHERE tenant_id = ?
              AND owner_type = 'PARTY'
              AND owner_id = ?
              AND status <> 'ARCHIVED'
          ) AS timeline_events,

          (
            SELECT COUNT(*)
            FROM party_relationships
            WHERE tenant_id = ?
              AND from_party_id = ?
              AND status <> 'ARCHIVED'
          ) AS outgoing_relationships,

          (
            SELECT COUNT(*)
            FROM party_relationships
            WHERE tenant_id = ?
              AND to_party_id = ?
              AND status <> 'ARCHIVED'
          ) AS incoming_relationships
        `,
        [
          tenantId,
          partyId,

          tenantId,
          partyId,

          tenantId,
          partyId,

          tenantId,
          partyId,

          tenantId,
          partyId,

          tenantId,
          partyId,

          tenantId,
          partyId,

          tenantId,
          partyId,

          tenantId,
          partyId,

          tenantId,
          partyId,

          tenantId,
          partyId,
        ],
      );

    const addresses =
      normalizeCount(row?.addresses);

    const contacts =
      normalizeCount(row?.contacts);

    const bankAccounts =
      normalizeCount(
        row?.bank_accounts,
      );

    const taxRegistrations =
      normalizeCount(
        row?.tax_registrations,
      );

    const documents =
      normalizeCount(row?.documents);

    const attachments =
      normalizeCount(row?.attachments);

    const notes =
      normalizeCount(row?.notes);

    const communications =
      normalizeCount(
        row?.communications,
      );

    const timelineEvents =
      normalizeCount(
        row?.timeline_events,
      );

    const outgoingRelationships =
      normalizeCount(
        row?.outgoing_relationships,
      );

    const incomingRelationships =
      normalizeCount(
        row?.incoming_relationships,
      );

    return {
      addresses,
      contacts,
      bankAccounts,
      taxRegistrations,
      documents,
      attachments,
      notes,
      communications,
      timelineEvents,
      outgoingRelationships,
      incomingRelationships,

      total:
        addresses +
        contacts +
        bankAccounts +
        taxRegistrations +
        documents +
        attachments +
        notes +
        communications +
        timelineEvents +
        outgoingRelationships +
        incomingRelationships,
    };
  }

  async archive(record: {
    tenantId: string;
    id: string;
    version: number;
    userId: string | null;
    now: string;
  }): Promise<PartyEntity> {
    return this.updateStatus({
      tenantId: record.tenantId,
      id: record.id,
      version: record.version,
      status: "ARCHIVED",
      userId: record.userId,
      now: record.now,
    });
  }
}