import { IndiaGstAdapter, registerIndiaGstRules } from "../adapters/india";
import { complianceAdapterRegistry } from "./complianceAdapter.registry";

let bootstrapped = false;

export function bootstrapComplianceRegistry(): void {
  if (bootstrapped) return;

  registerIndiaGstRules();
  complianceAdapterRegistry.register(new IndiaGstAdapter());

  bootstrapped = true;
}