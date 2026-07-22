import type {
  D1Database,
} from "@cloudflare/workers-types";

import {
  createPartyReferenceProvider as createCorePartyReferenceProvider,
} from "../../modules/core/party/reference/partyReferenceProvider";

import {
  createFinanceCurrencyReferenceProvider,
} from "../../modules/finance/currency-master";

import {
  createFinancePaymentMethodReferenceProvider,
} from "../../modules/finance/payment-methods";

import {
  createFinanceSettlementAccountReferenceProvider,
} from "../../modules/finance/settlement-accounts";

import {
  createFinanceReasonCodeReferenceProvider,
} from "../../modules/finance/reason-codes";

import {
  createFinanceChargeAdjustmentTypeReferenceProvider,
} from "../../modules/finance/charge-adjustment-types";

import {
  createFinanceSettlementToleranceRuleReferenceProvider,
} from "../../modules/finance/settlement-tolerance-rules";

import {
  referenceProviderRegistry as coreReferenceProviderRegistry,
} from "../../modules/core/reference/services/referenceProviderRegistry";

import {
  registerCountryEngine,
} from "../country/registerCountryEngine";

import {
  registerEngines,
} from "../sdk/engine-sdk";

import {
  createLedgerReferenceProvider,
} from "../services/reference/providers/ledger.provider";

import {
  createPartyReferenceProvider as createPlatformPartyReferenceProvider,
} from "../services/reference/providers/party.provider";

import {
  referenceProviderRegistry as platformReferenceProviderRegistry,
} from "../services/reference/referenceProviderRegistry";

let initialized = false;

export function bootstrapPlatform(
  db: D1Database,
): void {
  if (initialized) {
    return;
  }

  /*
   * Engine SDK
   */
  registerEngines();
  registerCountryEngine();

  /*
   * Canonical Core reference providers.
   *
   * These providers are consumed by:
   * /core/reference/*
   */
  if (
    !coreReferenceProviderRegistry.has(
      "party",
    )
  ) {
    coreReferenceProviderRegistry.register(
      createCorePartyReferenceProvider(
        db,
      ),
    );
  }

  if (
    !coreReferenceProviderRegistry.has(
      "finance.currency",
    )
  ) {
    coreReferenceProviderRegistry.register(
      createFinanceCurrencyReferenceProvider(
        db,
      ),
    );
  }

  if (
    !coreReferenceProviderRegistry.has(
      "finance.payment-method",
    )
  ) {
    coreReferenceProviderRegistry.register(
      createFinancePaymentMethodReferenceProvider(
        db,
      ),
    );
  }

  if (
    !coreReferenceProviderRegistry.has(
      "finance.settlement-account",
    )
  ) {
    coreReferenceProviderRegistry.register(
      createFinanceSettlementAccountReferenceProvider(
        db,
      ),
    );
  }

  if (
    !coreReferenceProviderRegistry.has(
      "finance.reason-code",
    )
  ) {
    coreReferenceProviderRegistry.register(
      createFinanceReasonCodeReferenceProvider(
        db,
      ),
    );
  }

  if (
    !coreReferenceProviderRegistry.has(
      "finance.charge-adjustment-type",
    )
  ) {
    coreReferenceProviderRegistry.register(
      createFinanceChargeAdjustmentTypeReferenceProvider(
        db,
      ),
    );
  }

  if (
    !coreReferenceProviderRegistry.has(
      "finance.settlement-tolerance-rule",
    )
  ) {
    coreReferenceProviderRegistry.register(
      createFinanceSettlementToleranceRuleReferenceProvider(
        db,
      ),
    );
  }

  /*
   * Legacy Platform reference providers.
   *
   * Retained temporarily for existing Platform
   * SDK consumers. The Party implementation now
   * delegates to the canonical Core repository.
   */
  if (
    !platformReferenceProviderRegistry.has(
      "party",
    )
  ) {
    platformReferenceProviderRegistry.register(
      createPlatformPartyReferenceProvider(
        db,
      ),
    );
  }

  if (
    !platformReferenceProviderRegistry.has(
      "ledger",
    )
  ) {
    platformReferenceProviderRegistry.register(
      createLedgerReferenceProvider(
        db,
      ),
    );
  }

  initialized = true;
}