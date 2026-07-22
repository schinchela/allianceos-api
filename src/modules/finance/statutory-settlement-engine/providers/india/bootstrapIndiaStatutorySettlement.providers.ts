import {
  statutorySettlementProviderRegistry,
} from "..";

import {
  IndiaBocwSettlementProvider,
} from "./bocw";

import {
  IndiaDirectTaxTcsSettlementProvider,
} from "./direct-tax-tcs";

import {
  IndiaDirectTaxTdsSettlementProvider,
} from "./direct-tax-tds";

import {
  IndiaEpfSettlementProvider,
} from "./epf";

import {
  IndiaEsiSettlementProvider,
} from "./esi";

import {
  IndiaGstSettlementProvider,
} from "./gst";

import {
  IndiaLabourWelfareFundSettlementProvider,
} from "./labour-welfare-fund";

import {
  IndiaProfessionalTaxSettlementProvider,
} from "./professional-tax";

let bootstrapped = false;

export function bootstrapIndiaStatutorySettlementProviders(): void {
  if (bootstrapped) {
    return;
  }

  statutorySettlementProviderRegistry.register(
    new IndiaDirectTaxTdsSettlementProvider(),
  );

  statutorySettlementProviderRegistry.register(
    new IndiaDirectTaxTcsSettlementProvider(),
  );

  statutorySettlementProviderRegistry.register(
    new IndiaGstSettlementProvider(),
  );

  statutorySettlementProviderRegistry.register(
    new IndiaEpfSettlementProvider(),
  );

  statutorySettlementProviderRegistry.register(
    new IndiaEsiSettlementProvider(),
  );

  statutorySettlementProviderRegistry.register(
    new IndiaProfessionalTaxSettlementProvider(),
  );

  statutorySettlementProviderRegistry.register(
    new IndiaLabourWelfareFundSettlementProvider(),
  );

  statutorySettlementProviderRegistry.register(
    new IndiaBocwSettlementProvider(),
  );

  bootstrapped = true;
}