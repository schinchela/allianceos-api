import type {
  DirectTaxThresholdResult,
  DirectTaxWithholdingContext,
} from "../entities";

export class DirectTaxThresholdEngine {
  evaluate(
    context: DirectTaxWithholdingContext,
  ): DirectTaxThresholdResult {
    const definition = context.threshold;

    const transactionAmount =
      context.transactionAmount;

    const aggregateAmount =
      context.aggregateFinancialYearAmount;

    const singleThreshold =
      definition.singleTransactionThreshold;

    const aggregateThreshold =
      definition.aggregateFinancialYearThreshold;

    let thresholdCrossed = false;

    let thresholdAmount: number | null = null;

    let reason =
      "Threshold not applicable.";

    switch (definition.thresholdType) {
      case "NONE":
        break;

      case "SINGLE_TRANSACTION":
        thresholdAmount =
          singleThreshold;

        thresholdCrossed =
          singleThreshold !== null &&
          transactionAmount >=
            singleThreshold;

        reason = thresholdCrossed
          ? "Single transaction threshold exceeded."
          : "Single transaction threshold not reached.";
        break;

      case "AGGREGATE_FINANCIAL_YEAR":
        thresholdAmount =
          aggregateThreshold;

        thresholdCrossed =
          aggregateThreshold !== null &&
          aggregateAmount >=
            aggregateThreshold;

        reason = thresholdCrossed
          ? "Aggregate financial year threshold exceeded."
          : "Aggregate financial year threshold not reached.";
        break;

      case "SINGLE_OR_AGGREGATE":
        thresholdAmount =
          aggregateThreshold ??
          singleThreshold;

        thresholdCrossed =
          (singleThreshold !== null &&
            transactionAmount >=
              singleThreshold) ||
          (aggregateThreshold !== null &&
            aggregateAmount >=
              aggregateThreshold);

        reason = thresholdCrossed
          ? "Single or aggregate threshold exceeded."
          : "Threshold not reached.";
        break;

      case "CUSTOM":
        reason =
          "Custom threshold evaluation not implemented.";
        break;
    }

    return {
      applicable:
        definition.thresholdType !==
        "NONE",

      status: thresholdCrossed
        ? "THRESHOLD_CROSSED"
        : "BELOW_THRESHOLD",

      thresholdType:
        definition.thresholdType,

      thresholdSatisfied:
        thresholdCrossed,

      thresholdCrossed,

      thresholdAmount,

      aggregateAmount,

      currentTransactionAmount:
        transactionAmount,

      amountSubjectToTax:
        thresholdCrossed
          ? transactionAmount
          : 0,

      amountAboveThreshold:
        thresholdCrossed &&
        thresholdAmount !== null
          ? Math.max(
              0,
              transactionAmount -
                thresholdAmount,
            )
          : 0,

      currencyCode:
        definition.currencyCode,

      reason,

      metadata: {
        sectionReference:
          context.sectionReference,

        paymentNatureCode:
          context.paymentNatureCode,

        withholdingCode:
          context.withholdingCode,
      },
    };
  }
}