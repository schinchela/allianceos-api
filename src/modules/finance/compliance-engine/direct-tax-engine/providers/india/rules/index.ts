/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * rules/index.ts
 *
 * Package:
 * DTX-026
 */

import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import {
  complianceRuleRegistry,
  type ComplianceRule,
} from "../../../../registry";

import type {
  DirectTaxPipelineContext,
} from "../../../entities";

import {
  commissionInsuranceRule,
} from "./commission.insurance.rule";

import {
  commissionOtherRule,
} from "./commission.other.rule";

import {
  contractIndividualHufRule,
} from "./contract.individualHuf.rule";

import {
  contractOtherRule,
} from "./contract.other.rule";

import {
  dividendRule,
} from "./dividend.rule";

import {
  interestOnSecuritiesRule,
} from "./interest.securities.rule";

import {
  interestOtherRule,
} from "./interest.other.rule";

import {
  directorRemunerationRule,
} from "./professional.director.rule";

import {
  professionalServicesRule,
} from "./professional.services.rule";

import {
  technicalServicesRule,
} from "./professional.technical.rule";

import {
  rentMachineryRule,
} from "./rent.machinery.rule";

import {
  rentOtherRule,
} from "./rent.other.rule";

import {
  salaryRule,
} from "./salary.rule";

export interface DirectTaxRuleResult {
  matched: boolean;
  metadata: Record<string, unknown>;
  explanation: string[];
  legalBasis: string[];
  trace: unknown[];
}

export interface DirectTaxExecutableRule {
  readonly metadata: ComplianceRule;

  applies(
    input: ComplianceCalculationInput,
    pipeline: DirectTaxPipelineContext,
  ): boolean;

  determine(
    input: ComplianceCalculationInput,
    pipeline: DirectTaxPipelineContext,
  ): DirectTaxRuleResult;
}

export function getRules(): DirectTaxExecutableRule[] {
  return [
    professionalServicesRule,
    technicalServicesRule,
    directorRemunerationRule,
    contractIndividualHufRule,
    contractOtherRule,
    rentMachineryRule,
    rentOtherRule,
    interestOnSecuritiesRule,
    interestOtherRule,
    commissionInsuranceRule,
    commissionOtherRule,
    dividendRule,
    salaryRule,
  ].sort(
    (left, right) =>
      right.metadata.priority -
      left.metadata.priority,
  );
}

export function registerIndiaDirectTaxRules(): void {
  for (const rule of getRules()) {
    complianceRuleRegistry.register(
      rule.metadata,
    );
  }
}

export function getRuleMetadata(): ComplianceRule[] {
  return getRules().map(
    (rule) => rule.metadata,
  );
}