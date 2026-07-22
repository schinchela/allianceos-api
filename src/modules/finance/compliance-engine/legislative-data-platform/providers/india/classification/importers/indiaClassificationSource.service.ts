import {
  IndiaClassificationCsvAdapter,
} from "./indiaClassificationCsv.adapter";

import {
  IndiaClassificationJsonAdapter,
} from "./indiaClassificationJson.adapter";

import type {
  IndiaClassificationSourceAdapter,
  IndiaClassificationSourceFormat,
  IndiaClassificationSourceParseInput,
  IndiaClassificationSourceParseResult,
} from "./indiaClassificationSourceAdapter.types";

export class IndiaClassificationSourceService {
  private readonly adapters =
    new Map<
      IndiaClassificationSourceFormat,
      IndiaClassificationSourceAdapter
    >();

  constructor(
    adapters: IndiaClassificationSourceAdapter[] = [
      new IndiaClassificationCsvAdapter(),
      new IndiaClassificationJsonAdapter(),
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
    format: IndiaClassificationSourceFormat,
    input: IndiaClassificationSourceParseInput,
  ): IndiaClassificationSourceParseResult {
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
              `No India classification source adapter is registered for ${format}.`,
          },
        ],
        dataset: null,
        rejectedRecords: [],
      };
    }

    return adapter.parse(input);
  }
}
