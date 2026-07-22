import { complianceSimulationRegistry } from "./simulation.registry";

complianceSimulationRegistry.register({
  simulationCode: "INDIA_GST_RATE_CHANGE_SIMULATION",
  simulationName: "India GST Rate Change Simulation",
  countryCode: "IN",
  lawCode: "INDIA_GST",
  baseLawVersion: "2017",
  simulationLawVersion: "SIM_GST_RATE_CHANGE",
  domain: "INDIRECT_TAX",
  status: "DRAFT",
  effectiveFrom: "2026-07-04",
  effectiveTo: null,
  description:
    "Sandbox simulation pack for modelling proposed GST rate changes without affecting live compliance calculations.",
  metadata: {
    purpose: "WHAT_IF_ANALYSIS",
  },
});