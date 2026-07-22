import type {
  IndiaGstRateCandidate,
  IndiaGstRateDeterminationInput,
  IndiaGstRateSearchItem,
} from "../types/indiaGstRate.types";

const STOP_WORDS = new Set([
  "and",
  "or",
  "the",
  "of",
  "for",
  "to",
  "in",
  "with",
  "without",
  "other",
  "than",
  "all",
  "including",
  "goods",
  "chapter",
  "any",
]);

function tokens(
  value: string | null | undefined,
): string[] {
  if (!value) {
    return [];
  }

  return [
    ...new Set(
      value
        .toLowerCase()
        .replace(
          /[^a-z0-9]+/gu,
          " ",
        )
        .split(/\s+/u)
        .filter(
          (token) =>
            token.length >= 3 &&
            !STOP_WORDS.has(token),
        ),
    ),
  ];
}

function descriptionScore(
  input: string | undefined,
  candidate:
    IndiaGstRateSearchItem,
): number {
  const queryTokens = tokens(input);

  if (queryTokens.length === 0) {
    return 0;
  }

  const candidateTokens =
    new Set(
      tokens(
        candidate
          .notificationEntryDescription,
      ),
    );
  const matched =
    queryTokens.filter(
      (token) =>
        candidateTokens.has(token),
    ).length;

  return Math.round(
    (matched /
      queryTokens.length) *
      100,
  );
}

function specificity(
  candidate:
    IndiaGstRateSearchItem,
): number {
  if (
    candidate.classificationCode ===
    "*"
  ) {
    return 0;
  }

  return candidate
    .classificationCode
    .replace(/\D/gu, "")
    .length;
}

function classificationRank(
  inputCode: string,
  candidate:
    IndiaGstRateSearchItem,
): {
  rank: number;
  reason: string;
} {
  if (
    candidate.classificationCode ===
    inputCode
  ) {
    return {
      rank: 10_000,
      reason:
        "Exact classification-code match.",
    };
  }

  if (
    candidate.classificationCode ===
    "*"
  ) {
    return {
      rank: 500,
      reason:
        "Any Chapter wildcard candidate.",
    };
  }

  if (
    inputCode.startsWith(
      candidate.classificationCode,
    )
  ) {
    const candidateSpecificity =
      specificity(candidate);

    return {
      rank:
        1_000 +
        candidateSpecificity *
          1_000,
      reason:
        `${candidate.matchScope} classification fallback match.`,
    };
  }

  return {
    rank: 0,
    reason:
      "Classification did not match.",
  };
}

function conditionReasons(
  candidate:
    IndiaGstRateSearchItem,
  input:
    IndiaGstRateDeterminationInput,
): string[] {
  const metadata =
    candidate.metadata as
      | Record<string, unknown>
      | null;
  const reasons: string[] = [];
  const manualRequired =
    metadata?.manualReviewRequired ===
    true;
  const rawReasons =
    metadata?.manualReviewReasons;

  if (manualRequired) {
    reasons.push(
      "The statutory source record requires legal review.",
    );
  }

  if (Array.isArray(rawReasons)) {
    for (const reason of rawReasons) {
      if (
        typeof reason ===
          "string" &&
        reason.trim()
      ) {
        reasons.push(
          reason.trim(),
        );
      }
    }
  }

  if (
    candidate.classificationCode ===
      "*" &&
    !input.description?.trim()
  ) {
    reasons.push(
      "Description is required to resolve an Any Chapter rule.",
    );
  }

  if (
    candidate.classificationCode ===
      "*" &&
    descriptionScore(
      input.description,
      candidate,
    ) < 50
  ) {
    reasons.push(
      "Description does not match the wildcard rule strongly enough for automatic determination.",
    );
  }

  return [
    ...new Set(reasons),
  ];
}

function isBroadFallback(
  inputCode: string,
  candidate:
    IndiaGstRateSearchItem,
): boolean {
  if (
    candidate.classificationCode ===
      "*" ||
    candidate.classificationCode ===
      inputCode
  ) {
    return false;
  }

  return (
    specificity(candidate) <= 2 &&
    inputCode.startsWith(
      candidate.classificationCode,
    )
  );
}

function isCandidateRelevant(
  input:
    IndiaGstRateDeterminationInput,
  candidate:
    IndiaGstRateSearchItem,
  description: number,
): boolean {
  if (
    candidate.classificationCode ===
    input.classificationCode
  ) {
    return true;
  }

  if (
    candidate.classificationCode ===
    "*"
  ) {
    return (
      Boolean(
        input.description?.trim(),
      ) &&
      description >= 50
    );
  }

  if (
    isBroadFallback(
      input.classificationCode,
      candidate,
    )
  ) {
    if (
      !input.description?.trim()
    ) {
      return true;
    }

    return description >= 25;
  }

  return input.classificationCode
    .startsWith(
      candidate.classificationCode,
    );
}

export function rankIndiaGstCandidates(
  input:
    IndiaGstRateDeterminationInput,
  records:
    IndiaGstRateSearchItem[],
): IndiaGstRateCandidate[] {
  return records
    .map((candidate) => {
      const classification =
        classificationRank(
          input.classificationCode,
          candidate,
        );
      const description =
        descriptionScore(
          input.description,
          candidate,
        );
      const unresolvedConditionReasons =
        conditionReasons(
          candidate,
          input,
        );
      const wildcardPenalty =
        candidate
          .classificationCode ===
        "*"
          ? 250
          : 0;
      const unresolvedPenalty =
        unresolvedConditionReasons
          .length > 0
          ? 100
          : 0;

      return {
        ...candidate,
        matchRank:
          classification.rank +
          description -
          wildcardPenalty -
          unresolvedPenalty,
        matchReason:
          classification.reason,
        classificationSpecificity:
          specificity(candidate),
        descriptionScore:
          description,
        unresolvedConditions:
          unresolvedConditionReasons
            .length > 0,
        unresolvedConditionReasons,
      };
    })
    .filter(
      (candidate) =>
        candidate.matchRank > 0 &&
        isCandidateRelevant(
          input,
          candidate,
          candidate
            .descriptionScore,
        ),
    )
    .sort(
      (left, right) =>
        right.matchRank -
          left.matchRank ||
        right
          .classificationSpecificity -
          left
            .classificationSpecificity ||
        left.recordSequence -
          right.recordSequence,
    );
}
