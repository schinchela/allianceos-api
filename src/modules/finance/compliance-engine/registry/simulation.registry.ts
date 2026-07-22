import type {
  ComplianceCountryCode,
  ComplianceDomain,
} from "../entities";

export type ComplianceSimulationStatus =
  | "DRAFT"
  | "ACTIVE"
  | "ARCHIVED";

export interface ComplianceSimulationPack {
  simulationCode: string;
  simulationName: string;
  countryCode: ComplianceCountryCode;
  lawCode: string;
  baseLawVersion: string;
  simulationLawVersion: string;
  domain: ComplianceDomain;
  status: ComplianceSimulationStatus;
  effectiveFrom: string;
  effectiveTo?: string | null;
  description?: string;
  metadata?: Record<string, unknown>;
}

export class ComplianceSimulationRegistry {
  private readonly simulations = new Map<string, ComplianceSimulationPack>();

  register(simulation: ComplianceSimulationPack): void {
    this.simulations.set(simulation.simulationCode, simulation);
  }

  get(simulationCode: string): ComplianceSimulationPack | null {
    return this.simulations.get(simulationCode) ?? null;
  }

  list(params?: {
    countryCode?: ComplianceCountryCode;
    lawCode?: string;
    domain?: ComplianceDomain;
    status?: ComplianceSimulationStatus;
  }): ComplianceSimulationPack[] {
    return [...this.simulations.values()].filter((simulation) => {
      if (params?.countryCode && simulation.countryCode !== params.countryCode) return false;
      if (params?.lawCode && simulation.lawCode !== params.lawCode) return false;
      if (params?.domain && simulation.domain !== params.domain) return false;
      if (params?.status && simulation.status !== params.status) return false;
      return true;
    });
  }
}

export const complianceSimulationRegistry =
  new ComplianceSimulationRegistry();