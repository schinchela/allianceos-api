import {
  IndiaGstRateCsvAdapter,
} from "./indiaGstRateCsv.adapter";

import {
  IndiaGstRateJsonAdapter,
} from "./indiaGstRateJson.adapter";

import type {
  IndiaGstRateSourceAdapter,
  IndiaGstRateSourceFormat,
  IndiaGstRateSourceParseInput,
  IndiaGstRateSourceParseResult,
} from "./indiaGstRateSourceAdapter.types";

export class IndiaGstRateSourceService {
  private readonly adapters =
    new Map<
      IndiaGstRateSourceFormat,
      IndiaGstRateSourceAdapter
    >();

  constructor(
    adapters: IndiaGstRateSourceAdapter[] = [
      new IndiaGstRateCsvAdapter(),
      new IndiaGstRateJsonAdapter(),
    ],
  ) {
    for (const adapter of adapters) {
      this.adapters.set(
        adapter.format,
        adapter,
      );
    }
  }

  parse(
    format: IndiaGstRateSourceFormat,
    input: IndiaGstRateSourceParseInput,
  ): IndiaGstRateSourceParseResult {
    const adapter =
      this.adapters.get(format);

    if (!adapter) {
      return {
        valid: false,
        sourceRowCount: 0,
        acceptedRowCount: 0,
        rejectedRowCount: 0,
        issues: [
          {
            severity: "ERROR",
            code: "SOURCE_FORMAT_UNSUPPORTED",
            message:
              `No India GST rate source adapter is registered for ${format}.`,
          },
        ],
        dataset: null,
        rejectedRecords: [],
      };
    }

    return adapter.parse(input);
  }
}
