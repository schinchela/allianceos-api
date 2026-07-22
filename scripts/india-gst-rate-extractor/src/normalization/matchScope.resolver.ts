import type {
  IndiaGstClassificationExpression,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import type {
  IndiaGstNormalizedMatchScope,
} from "../contracts/indiaGstNormalizedImportRecord.types.js";

export const INDIA_GST_ANY_CHAPTER_CODE =
  "*";

export function resolveMatchScope(
  code: string,
  expression:
    IndiaGstClassificationExpression,
): IndiaGstNormalizedMatchScope {
  if (
    code ===
      INDIA_GST_ANY_CHAPTER_CODE ||
    expression.expressionType ===
      "ANY_CHAPTER"
  ) {
    return "ANY_CHAPTER";
  }

  if (
    expression.expressionType ===
    "CODE_WITH_EXCEPTIONS"
  ) {
    return "PREFIX";
  }

  switch (code.length) {
    case 2:
      return "CHAPTER";
    case 4:
      return "HEADING";
    case 6:
      return "SUBHEADING";
    case 8:
      return "TARIFF_ITEM";
    default:
      return "EXACT";
  }
}
