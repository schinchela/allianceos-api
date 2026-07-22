import assert from "node:assert/strict";
import test from "node:test";
import {
  parseClassificationExpression,
} from "../src/classification/classificationExpression.parser.js";

test(
  "parses multiple classification codes",
  () => {
    const result =
      parseClassificationExpression(
        "0202, 0203, 0204",
      );

    assert.equal(
      result.expression.expressionType,
      "MULTIPLE_CODES",
    );
    assert.deepEqual(
      result.expression.includedCodes,
      ["0202", "0203", "0204"],
    );
  },
);

test(
  "preserves exclusion expressions",
  () => {
    const result =
      parseClassificationExpression(
        "0910 other than 0910 11 10, 0910 30 10",
      );

    assert.equal(
      result.expression.expressionType,
      "CODE_WITH_EXCEPTIONS",
    );
    assert.deepEqual(
      result.expression.includedCodes,
      ["0910"],
    );
    assert.deepEqual(
      result.expression.excludedCodes,
      ["09101110", "09103010"],
    );
  },
);

test("parses chapter code", () => {
  const result =
    parseClassificationExpression("07");

  assert.equal(
    result.expression.expressionType,
    "CHAPTER",
  );
  assert.deepEqual(
    result.expression.includedCodes,
    ["07"],
  );
});
