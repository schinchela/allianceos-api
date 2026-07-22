import type {
  IndiaGstLegalConditions,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";

const CONDITION_PATTERNS = [
  /\bprovided\s+that\b/iu,
  /\bsubject\s+to\b/iu,
  /\bwhen\s+supplied\b/iu,
  /\bfor\s+use\s+in\b/iu,
  /\bpre-packaged\s+and\s+labelled\b/iu,
  /\bother\s+than\b/iu,
  /\bexcluding\b/iu,
  /\bexcept\b/iu,
];

export function parseLegalConditions(
  description: string,
): IndiaGstLegalConditions {
  const conditionDetected =
    CONDITION_PATTERNS.some((pattern) =>
      pattern.test(description),
    );

  return {
    rawConditionText:
      conditionDetected ? description : null,
    requiredConditions: conditionDetected
      ? [
          {
            type: "DESCRIPTION_RESTRICTION",
            text: description,
          },
        ]
      : [],
    excludedConditions: [],
    conditionExpression: conditionDetected
      ? {
          operator: "MANUAL_REVIEW",
          sourceText: description,
        }
      : null,
    machineResolvable: !conditionDetected,
  };
}
