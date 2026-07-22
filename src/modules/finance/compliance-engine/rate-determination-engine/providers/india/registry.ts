import type {
  IndiaRateRuleProvider,
} from "./shared/types";

import { ExemptRule } from "./rules/exempt.rule";
import { NilRatedRule } from "./rules/nilRated.rule";
import { NonGstRule } from "./rules/nonGst.rule";
import { ClassificationRule } from "./rules/classification.rule";
import { NotificationResolverRule } from "./rules/notificationResolver.rule";
import { NotificationEvaluationRule } from "./rules/notificationEvaluation.rule";
import { RateSelectionRule } from "./rules/rateSelection.rule";
import { CompositionRule } from "./rules/composition.rule";
import { CessRule } from "./rules/cess.rule";

const rules: IndiaRateRuleProvider[] = [
  new NonGstRule(),
  new ExemptRule(),
  new NilRatedRule(),
  new ClassificationRule(),
  new NotificationResolverRule(),
  new NotificationEvaluationRule(),
  new CompositionRule(),
  new CessRule(),
  new RateSelectionRule(),
];

export function registerRule(
  rule: IndiaRateRuleProvider,
): void {
  rules.push(rule);
}

export function getRules(): IndiaRateRuleProvider[] {
  return [...rules].sort(
    (a, b) => b.priority - a.priority,
  );
}