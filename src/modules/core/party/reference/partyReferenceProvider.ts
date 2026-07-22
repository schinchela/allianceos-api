import type {
  D1Database,
} from "@cloudflare/workers-types";

import type {
  ReferenceItem,
} from "../../reference/entities/reference.entity";

import type {
  ReferenceProvider,
} from "../../reference/services/referenceProviderRegistry";

import {
  PartyRepository,
} from "../repository/party.repository";

const DEFAULT_REFERENCE_LIMIT = 20;
const MAX_REFERENCE_LIMIT = 50;

function normalizeLimit(
  limit: number,
): number {
  if (
    !Number.isInteger(limit) ||
    limit <= 0
  ) {
    return DEFAULT_REFERENCE_LIMIT;
  }

  return Math.min(
    limit,
    MAX_REFERENCE_LIMIT,
  );
}

export function createPartyReferenceProvider(
  db: D1Database,
): ReferenceProvider {
  const repository =
    new PartyRepository(db);

  return {
    key: "party",

    label: "Party",

    description:
      "Search active canonical Party Master records.",

    engineKey: "party",

    canCreate: true,

    createRoute: "/core/party",

    async search(
      tenantId: string,
      query: string,
      limit: number,
    ): Promise<ReferenceItem[]> {
      const parties =
        await repository.listActiveReferences(
          tenantId,
          query.trim() || null,
          normalizeLimit(limit),
        );

      return parties.map(
        (party): ReferenceItem => ({
          id: party.id,

          title:
            party.displayName,

          subtitle:
            party.partyCode,

          badge:
            party.partyKind ===
            "ORGANIZATION"
              ? "Organization"
              : "Individual",

          metadata: {
            partyCode:
              party.partyCode,

            legalName:
              party.legalName,

            partyKind:
              party.partyKind,

            status:
              party.status,

            version:
              party.version,
          },
        }),
      );
    },

    async getById(
      tenantId: string,
      id: string,
    ): Promise<ReferenceItem | null> {
      const normalizedId =
        id.trim();

      if (!normalizedId) {
        return null;
      }

      const party =
        await repository.findById(
          tenantId,
          normalizedId,
        );

      if (
        !party ||
        party.status !== "ACTIVE"
      ) {
        return null;
      }

      return {
        id: party.id,

        title:
          party.displayName,

        subtitle:
          party.partyCode,

        badge:
          party.partyKind ===
          "ORGANIZATION"
            ? "Organization"
            : "Individual",

        metadata: {
          partyCode:
            party.partyCode,

          legalName:
            party.legalName,

          partyKind:
            party.partyKind,

          status:
            party.status,

          version:
            party.version,
        },
      };
    },
  };
}