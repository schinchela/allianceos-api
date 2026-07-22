import type {
  D1Database,
} from "@cloudflare/workers-types";

import type {
  ReferenceItem,
  ReferenceProvider,
} from "../../../sdk/platform-sdk/reference";

import {
  PartyRepository,
} from "../../../../modules/core/party/repository/party.repository";

const DEFAULT_REFERENCE_LIMIT = 20;
const MAX_REFERENCE_LIMIT = 50;

function normalizeLimit(
  limit: number | undefined,
): number {
  if (
    limit === undefined ||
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
    manifest: {
      key: "party",
      label: "Party",

      description:
        "Reference Provider for the canonical Party Engine.",

      engineKey: "party",

      canCreate: true,

      createRoute:
        "/core/party",
    },

    async search({
      tenantId,
      query,
      limit,
    }): Promise<ReferenceItem[]> {
      const parties =
        await repository.listActiveReferences(
          tenantId,
          query.trim() || null,
          normalizeLimit(limit),
        );

      return parties.map(
        (
          party,
        ): ReferenceItem => ({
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