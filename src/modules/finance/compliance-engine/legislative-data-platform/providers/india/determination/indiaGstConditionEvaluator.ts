export interface IndiaGstConditionEvaluationResult {
  conditional: boolean;
  matched: boolean | null;
  reasons: string[];
}

function comparePrimitive(
  actual: unknown,
  expected: unknown,
): boolean {
  if (Array.isArray(expected)) {
    return expected.some(
      (candidate) =>
        comparePrimitive(
          actual,
          candidate,
        ),
    );
  }

  return actual === expected;
}

export function evaluateIndiaGstConditions(
  input: {
    conditionExpression:
      | Record<string, unknown>
      | null;
    requiredConditions:
      | Record<string, unknown>
      | null;
    excludedConditions:
      | Record<string, unknown>
      | null;
    context:
      | Record<string, unknown>
      | null
      | undefined;
  },
): IndiaGstConditionEvaluationResult {
  const conditional =
    Boolean(input.conditionExpression) ||
    Boolean(input.requiredConditions) ||
    Boolean(input.excludedConditions);

  if (!conditional) {
    return {
      conditional: false,
      matched: true,
      reasons: [],
    };
  }

  if (!input.context) {
    return {
      conditional: true,
      matched: null,
      reasons: [
        "Condition context was not supplied.",
      ],
    };
  }

  const reasons: string[] = [];

  if (input.requiredConditions) {
    for (
      const [
        key,
        expected,
      ] of Object.entries(
        input.requiredConditions,
      )
    ) {
      const actual = input.context[key];

      if (
        !comparePrimitive(
          actual,
          expected,
        )
      ) {
        reasons.push(
          `Required condition '${key}' was not satisfied.`,
        );
      }
    }
  }

  if (input.excludedConditions) {
    for (
      const [
        key,
        excluded,
      ] of Object.entries(
        input.excludedConditions,
      )
    ) {
      const actual = input.context[key];

      if (
        comparePrimitive(
          actual,
          excluded,
        )
      ) {
        reasons.push(
          `Excluded condition '${key}' was present.`,
        );
      }
    }
  }

  if (input.conditionExpression) {
    for (
      const [
        key,
        expected,
      ] of Object.entries(
        input.conditionExpression,
      )
    ) {
      const actual = input.context[key];

      if (
        !comparePrimitive(
          actual,
          expected,
        )
      ) {
        reasons.push(
          `Condition expression '${key}' was not satisfied.`,
        );
      }
    }
  }

  return {
    conditional: true,
    matched: reasons.length === 0,
    reasons,
  };
}
