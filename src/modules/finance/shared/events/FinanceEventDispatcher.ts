import type { FinanceEvent } from "./FinanceEvent";

export type FinanceEventHandler<T = unknown> = (
  event: FinanceEvent<T>,
) => Promise<void> | void;

export class FinanceEventDispatcher {
  private readonly handlers = new Map<string, FinanceEventHandler[]>();

  register<T>(
    eventType: string,
    handler: FinanceEventHandler<T>,
  ): void {
    const handlers = this.handlers.get(eventType) ?? [];
    handlers.push(handler as FinanceEventHandler);
    this.handlers.set(eventType, handlers);
  }

  async dispatch<T>(event: FinanceEvent<T>): Promise<void> {
    const handlers = this.handlers.get(event.type);

    if (!handlers || handlers.length === 0) {
      return;
    }

    for (const handler of handlers) {
      await handler(event);
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}

export const financeEventDispatcher = new FinanceEventDispatcher();