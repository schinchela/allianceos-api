import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../../shared/http/httpError";

import type {
  CreatePartyDto,
  PartyListQueryDto,
  PartyListResultDto,
  PartyReferenceDto,
  UpdatePartyDto,
} from "../dto/party.dto";

import type {
  PartyEntity,
  PartyStatus,
} from "../entities/party.entity";

import {
  PartyRepository,
  type PartyDependencyCounts,
} from "../repository/party.repository";

export interface ArchivePartyResult {
  party: PartyEntity;
  dependencies: PartyDependencyCounts;
}

export class PartyService {
  private readonly repository: PartyRepository;

  constructor(db: D1Database) {
    this.repository =
      new PartyRepository(db);
  }

  async list(
    tenantId: string,
    query: PartyListQueryDto,
  ): Promise<PartyListResultDto> {
    return this.repository.list(
      tenantId,
      query,
    );
  }

  async listActiveReferences(
    tenantId: string,
    options: {
      search: string | null;
      limit: number;
    },
  ): Promise<PartyReferenceDto[]> {
    const parties =
      await this.repository.listActiveReferences(
        tenantId,
        options.search,
        options.limit,
      );

    return parties.map((party) => ({
      id: party.id,
      code: party.partyCode,
      label: party.displayName,

      partyKind: party.partyKind,
      status: party.status,

      version: party.version,
    }));
  }

  async getById(
    tenantId: string,
    id: string,
  ): Promise<PartyEntity> {
    const normalizedId = id.trim();

    if (!normalizedId) {
      throw new ValidationError(
        "Party ID is required.",
        {
          code:
            "PARTY_ID_REQUIRED",
          details: {
            field: "partyId",
          },
        },
      );
    }

    const party =
      await this.repository.findById(
        tenantId,
        normalizedId,
      );

    if (!party) {
      throw new NotFoundError(
        "Party not found.",
        {
          code:
            "PARTY_NOT_FOUND",
          details: {
            partyId: normalizedId,
          },
        },
      );
    }

    return party;
  }

  async getDependencyCounts(
    tenantId: string,
    id: string,
  ): Promise<PartyDependencyCounts> {
    await this.getById(
      tenantId,
      id,
    );

    return this.repository.getDependencyCounts(
      tenantId,
      id,
    );
  }

  async create(record: {
    id: string;
    tenantId: string;
    dto: CreatePartyDto;
    userId: string | null;
    now: string;
  }): Promise<PartyEntity> {
    const existing =
      await this.repository.findByCode(
        record.tenantId,
        record.dto.partyCode,
      );

    if (existing) {
      throw new ConflictError(
        `Party code '${record.dto.partyCode}' already exists.`,
        {
          code:
            "PARTY_CODE_DUPLICATE",
          details: {
            field: "partyCode",
            partyCode:
              record.dto.partyCode,
            existingPartyId:
              existing.id,
          },
        },
      );
    }

    return this.repository.create(
      record,
    );
  }

  async update(record: {
    tenantId: string;
    id: string;
    dto: UpdatePartyDto;
    userId: string | null;
    now: string;
  }): Promise<PartyEntity> {
    const existing =
      await this.getById(
        record.tenantId,
        record.id,
      );

    this.assertVersion(
      existing,
      record.dto.version,
    );

    if (
      existing.status === "ARCHIVED"
    ) {
      throw new ConflictError(
        "An archived party cannot be modified.",
        {
          code:
            "PARTY_ARCHIVED_IMMUTABLE",
          details: {
            partyId: existing.id,
            status: existing.status,
          },
        },
      );
    }

    if (
      record.dto.status ===
      "ARCHIVED"
    ) {
      throw new ValidationError(
        "Use the Party archive operation to archive a party.",
        {
          code:
            "PARTY_ARCHIVE_OPERATION_REQUIRED",
          details: {
            field: "status",
          },
        },
      );
    }

    if (
      record.dto.partyCode &&
      record.dto.partyCode !==
        existing.partyCode
    ) {
      const duplicate =
        await this.repository.findByCodeExcludingId(
          record.tenantId,
          record.dto.partyCode,
          record.id,
        );

      if (duplicate) {
        throw new ConflictError(
          `Party code '${record.dto.partyCode}' already exists.`,
          {
            code:
              "PARTY_CODE_DUPLICATE",
            details: {
              field: "partyCode",
              partyCode:
                record.dto.partyCode,
              existingPartyId:
                duplicate.id,
            },
          },
        );
      }
    }

    if (
      record.dto.status &&
      record.dto.status !==
        existing.status
    ) {
      this.assertLifecycleTransition(
        existing.status,
        record.dto.status,
      );
    }

    return this.repository.update(
      record,
    );
  }

  async changeStatus(record: {
    tenantId: string;
    id: string;
    version: number;
    status: Exclude<
      PartyStatus,
      "ARCHIVED"
    >;
    userId: string | null;
    now: string;
  }): Promise<PartyEntity> {
    const existing =
      await this.getById(
        record.tenantId,
        record.id,
      );

    this.assertVersion(
      existing,
      record.version,
    );

    if (
      existing.status === "ARCHIVED"
    ) {
      throw new ConflictError(
        "An archived party cannot be reactivated or modified.",
        {
          code:
            "PARTY_ARCHIVED_IMMUTABLE",
          details: {
            partyId: existing.id,
            status: existing.status,
          },
        },
      );
    }

    this.assertLifecycleTransition(
      existing.status,
      record.status,
    );

    if (
      existing.status === record.status
    ) {
      return existing;
    }

    return this.repository.updateStatus({
      tenantId: record.tenantId,
      id: record.id,
      version: record.version,
      status: record.status,
      userId: record.userId,
      now: record.now,
    });
  }

  async archive(record: {
    tenantId: string;
    id: string;
    version: number;
    userId: string | null;
    now: string;
  }): Promise<ArchivePartyResult> {
    const existing =
      await this.getById(
        record.tenantId,
        record.id,
      );

    this.assertVersion(
      existing,
      record.version,
    );

    if (
      existing.status === "ARCHIVED"
    ) {
      throw new ConflictError(
        "The party is already archived.",
        {
          code:
            "PARTY_ALREADY_ARCHIVED",
          details: {
            partyId: existing.id,
          },
        },
      );
    }

    const dependencies =
      await this.repository.getDependencyCounts(
        record.tenantId,
        record.id,
      );

    /*
     * Dependencies intentionally do not prevent archival.
     *
     * Parties are referenced by historical Finance,
     * tax, settlement and reporting records. Archival
     * preserves the canonical identity while removing
     * the party from active operational selection.
     */
    const party =
      await this.repository.archive(
        record,
      );

    return {
      party,
      dependencies,
    };
  }

  private assertVersion(
    party: PartyEntity,
    suppliedVersion: number,
  ): void {
    if (
      party.version !== suppliedVersion
    ) {
      throw new ConflictError(
        "The party was changed by another request. Refresh the record and try again.",
        {
          code:
            "PARTY_VERSION_CONFLICT",
          details: {
            partyId: party.id,
            suppliedVersion,
            currentVersion:
              party.version,
          },
        },
      );
    }
  }

  private assertLifecycleTransition(
    currentStatus: PartyStatus,
    requestedStatus: PartyStatus,
  ): void {
    if (
      requestedStatus ===
      "ARCHIVED"
    ) {
      throw new ValidationError(
        "Use the Party archive operation to archive a party.",
        {
          code:
            "PARTY_ARCHIVE_OPERATION_REQUIRED",
          details: {
            field: "status",
          },
        },
      );
    }

    if (
      currentStatus ===
      "ARCHIVED"
    ) {
      throw new ConflictError(
        "An archived party cannot transition to another status.",
        {
          code:
            "PARTY_ARCHIVED_IMMUTABLE",
          details: {
            currentStatus,
            requestedStatus,
          },
        },
      );
    }

    const allowedTransitions: Record<
      Exclude<
        PartyStatus,
        "ARCHIVED"
      >,
      readonly Exclude<
        PartyStatus,
        "ARCHIVED"
      >[]
    > = {
      ACTIVE: [
        "ACTIVE",
        "INACTIVE",
        "BLOCKED",
      ],

      INACTIVE: [
        "INACTIVE",
        "ACTIVE",
        "BLOCKED",
      ],

      BLOCKED: [
        "BLOCKED",
        "ACTIVE",
        "INACTIVE",
      ],
    };

    const transitions =
      allowedTransitions[
        currentStatus as Exclude<
          PartyStatus,
          "ARCHIVED"
        >
      ];

    if (
      !transitions.includes(
        requestedStatus as Exclude<
          PartyStatus,
          "ARCHIVED"
        >,
      )
    ) {
      throw new ConflictError(
        `Party status cannot change from ${currentStatus} to ${requestedStatus}.`,
        {
          code:
            "PARTY_STATUS_TRANSITION_INVALID",
          details: {
            currentStatus,
            requestedStatus,
          },
        },
      );
    }
  }
}