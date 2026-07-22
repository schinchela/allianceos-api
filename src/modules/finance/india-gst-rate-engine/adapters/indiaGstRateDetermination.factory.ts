import {
  IndiaGstRateRepository,
} from "../repositories/indiaGstRate.repository";
import {
  IndiaGstRateService,
} from "../services/indiaGstRate.service";
import {
  DefaultIndiaGstRateDeterminationAdapter,
} from "./defaultIndiaGstRateDetermination.adapter";
import type {
  IndiaGstRateDeterminationAdapter,
} from "./indiaGstRateDetermination.adapter";

export function createIndiaGstRateDeterminationAdapter(
  db: D1Database,
): IndiaGstRateDeterminationAdapter {
  const repository =
    new IndiaGstRateRepository(db);
  const service =
    new IndiaGstRateService(
      repository,
    );

  return new DefaultIndiaGstRateDeterminationAdapter(
    service,
  );
}
