/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * eligibility.bootstrap.ts
 *
 * Package:
 * DTX-037
 */

import {
  StrategyRegistry,
} from "../../shared";

import {
  EligibilityEngine,
} from "./eligibility.engine";

import type {
  EligibilityStrategy,
} from "./eligibility.strategy";

import {
  BasicEligibilityStrategy,
  CertificateEligibilityStrategy,
  ExemptionEligibilityStrategy,
  PanEligibilityStrategy,
  TanEligibilityStrategy,
} from "./strategies";

const registry =
  new StrategyRegistry<string, EligibilityStrategy>();

registry.register(
  "BASIC",
  new BasicEligibilityStrategy(),
);

registry.register(
  "EXEMPTION",
  new ExemptionEligibilityStrategy(),
);

registry.register(
  "PAN",
  new PanEligibilityStrategy(),
);

registry.register(
  "TAN",
  new TanEligibilityStrategy(),
);

registry.register(
  "CERTIFICATE",
  new CertificateEligibilityStrategy(),
);

export const eligibilityEngine =
  new EligibilityEngine(registry);