import type {
  RecordSettlementLifecycleEventInput,
} from "../entities";

import {
  SettlementLifecycleRepository,
} from "../repositories";

export class SettlementLifecycleService {
  constructor(
    private readonly repository: SettlementLifecycleRepository,
  ) {}

  async complete(
    input: Omit<
      RecordSettlementLifecycleEventInput,
      "eventType"
    >,
  ): Promise<void> {
    await this.repository.record({
      ...input,
      eventType: "SETTLEMENT_COMPLETED",
    });
  }

  async rollback(
    input: Omit<
      RecordSettlementLifecycleEventInput,
      "eventType"
    >,
  ): Promise<void> {
    await this.repository.record({
      ...input,
      eventType: "SETTLEMENT_ROLLED_BACK",
    });
  }
}