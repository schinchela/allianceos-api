/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * financeEventCatalog.ts
 *
 * Package:
 * FIN-VCH-001
 */

import {
  financeVoucherManifests,
} from "../manifests";

import type {
  FinanceEventDefinition,
} from "./financeEvent.types";

export function listFinanceEvents(): FinanceEventDefinition[] {
  return financeVoucherManifests.map((manifest) => ({
    eventCode: manifest.eventCode,
    eventName: manifest.eventName,
    domain: manifest.domain,
    category: manifest.category,
    description: manifest.description,
    enabled: manifest.enabled,
    metadata: manifest.metadata,
  }));
}

export function findFinanceEvent(
  eventCode: string,
): FinanceEventDefinition | undefined {
  return listFinanceEvents().find(
    (event) => event.eventCode === eventCode,
  );
}