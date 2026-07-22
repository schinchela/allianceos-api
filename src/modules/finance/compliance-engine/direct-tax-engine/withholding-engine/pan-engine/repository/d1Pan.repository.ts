import type {
  DirectTaxPanDefinition,
} from "../entities";

import type {
  DirectTaxPanQuery,
  DirectTaxPanRepository,
} from "./pan.repository";

export class D1DirectTaxPanRepository
  implements DirectTaxPanRepository
{
  constructor(
    private readonly db: D1Database,
  ) {}

  async resolvePan(
    query: DirectTaxPanQuery,
  ): Promise<DirectTaxPanDefinition | null> {
    void this.db;

    const pan =
      query.pan?.trim().toUpperCase() ?? null;

    if (!pan) {
      return {
        pan: null,
        status: "NOT_AVAILABLE",
        resident: true,
        minimumRatePercent: 20,
        section206AAApplicable: true,
        section206ABApplicable: false,
        metadata: {
          source: "placeholder",
        },
      };
    }

    return {
      pan,
      status: "VALID",
      resident: true,
      minimumRatePercent: 20,
      section206AAApplicable: true,
      section206ABApplicable: false,
      metadata: {
        source: "placeholder",
      },
    };
  }
}