import { AnalyticsEngine } from "../engines/analytics.engine";
import { ComparisonEngine } from "../engines/comparison.engine";
import { StatementEngine } from "../engines/statement.engine";

export class StatementEngineService {
  readonly analytics = AnalyticsEngine;
  readonly comparison = ComparisonEngine;
  readonly statement = StatementEngine;
}

export const statementEngineService = new StatementEngineService();