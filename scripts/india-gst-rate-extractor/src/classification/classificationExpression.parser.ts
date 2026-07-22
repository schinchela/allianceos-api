import type {
  IndiaGstClassificationExpression,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import {
  isPlausibleClassificationCode,
  normalizeIndiaGstCode,
} from "./classificationExpression.normalizer.js";
import type {
  IndiaGstClassificationParseResult,
} from "./classificationExpression.types.js";

const CODE_PATTERN =
  /(?<!\d)(\d{2}(?:\s?\d{2}){0,3})(?!\d)/gu;

const EXCLUSION_MARKER =
  /\b(?:except|excluding|other\s+than)\b/iu;

const ANY_CHAPTER_PATTERN =
  /\b(?:any|all)\s+chapter(?:s)?\b/iu;

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

export function parseClassificationExpression(
  rawValue: string,
): IndiaGstClassificationParseResult {
  const rawClassificationExpression =
    rawValue.trim();

  const matches = [
    ...rawClassificationExpression.matchAll(
      CODE_PATTERN,
    ),
  ];

  const allCodes = unique(
    matches
      .map((match) =>
        normalizeIndiaGstCode(match[1] ?? ""),
      )
      .filter(isPlausibleClassificationCode),
  );

  const hasExclusion =
    EXCLUSION_MARKER.test(
      rawClassificationExpression,
    );

  let includedCodes = [...allCodes];
  let excludedCodes: string[] = [];

  if (hasExclusion && allCodes.length > 1) {
    includedCodes = [allCodes[0]!];
    excludedCodes = allCodes.slice(1);
  }

  let expressionType:
    IndiaGstClassificationExpression["expressionType"];

  if (
    ANY_CHAPTER_PATTERN.test(
      rawClassificationExpression,
    )
  ) {
    expressionType = "ANY_CHAPTER";
  } else if (allCodes.length === 0) {
    expressionType = "DESCRIPTION_ONLY";
  } else if (hasExclusion) {
    expressionType = "CODE_WITH_EXCEPTIONS";
  } else if (
    /\bor\b/iu.test(rawClassificationExpression) &&
    allCodes.length > 1
  ) {
    expressionType = "ALTERNATIVE_CODES";
  } else if (allCodes.length > 1) {
    expressionType = "MULTIPLE_CODES";
  } else if (allCodes[0]?.length === 2) {
    expressionType = "CHAPTER";
  } else {
    expressionType = "SINGLE_CODE";
  }

  const warnings: string[] = [];

  if (
    expressionType === "DESCRIPTION_ONLY" ||
    expressionType === "ANY_CHAPTER"
  ) {
    warnings.push(
      "Expression cannot be represented as a simple classification code.",
    );
  }

  if (
    expressionType === "CODE_WITH_EXCEPTIONS"
  ) {
    warnings.push(
      "Exception expression requires manual legal review before activation.",
    );
  }

  const expression: IndiaGstClassificationExpression =
    {
      rawClassificationExpression,
      expressionType,
      normalizedClassificationCodes:
        allCodes,
      includedCodes,
      excludedCodes,
      descriptionRestriction:
        rawClassificationExpression || null,
      unresolvedExpressionParts:
        warnings.length > 0
          ? [rawClassificationExpression]
          : [],
    };

  return {
    expression,
    confidence:
      warnings.length === 0 ? "HIGH" : "LOW",
    warnings,
  };
}
