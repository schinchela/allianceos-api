import type {
  ServicesPlaceOfSupplyRuleProvider,
} from "./shared/types";

import { CrossBorderOidarRule } from "./rules/crossBorderOidar.rule";
import { CrossBorderBankingRule } from "./rules/crossBorderBanking.rule";
import { CrossBorderIntermediaryRule } from "./rules/crossBorderIntermediary.rule";
import { CrossBorderTransportHireRule } from "./rules/crossBorderTransportHire.rule";
import { CrossBorderMultipleLocationRule } from "./rules/crossBorderMultipleLocation.rule";
import { CrossBorderEventRule } from "./rules/crossBorderEvent.rule";
import { CrossBorderImmovablePropertyRule } from "./rules/crossBorderImmovableProperty.rule";
import { CrossBorderPerformanceRule } from "./rules/crossBorderPerformance.rule";
import { CrossBorderOnboardServiceRule } from "./rules/crossBorderOnboardService.rule";
import { CrossBorderPassengerTransportRule } from "./rules/crossBorderPassengerTransport.rule";
import { CrossBorderGoodsTransportRule } from "./rules/crossBorderGoodsTransport.rule";
import { CrossBorderGeneralRule } from "./rules/crossBorderGeneral.rule";

import { ImmovablePropertyRule } from "./rules/immovableProperty.rule";
import { RestaurantRule } from "./rules/restaurant.rule";
import { TrainingRule } from "./rules/training.rule";
import { AdmissionRule } from "./rules/admission.rule";
import { EventOrganisationRule } from "./rules/eventOrganisation.rule";
import { GoodsTransportRule } from "./rules/goodsTransport.rule";
import { PassengerTransportRule } from "./rules/passengerTransport.rule";
import { OnboardServiceRule } from "./rules/onboardService.rule";
import { TelecomRule } from "./rules/telecom.rule";
import { BankingRule } from "./rules/banking.rule";
import { InsuranceRule } from "./rules/insurance.rule";
import { GovernmentAdvertisementRule } from "./rules/governmentAdvertisement.rule";
import { GeneralDomesticRule } from "./rules/generalDomestic.rule";

export const servicesRuleRegistry: ServicesPlaceOfSupplyRuleProvider[] = [
  new CrossBorderOidarRule(),
  new CrossBorderBankingRule(),
  new CrossBorderIntermediaryRule(),
  new CrossBorderTransportHireRule(),
  new CrossBorderMultipleLocationRule(),
  new CrossBorderEventRule(),
  new CrossBorderImmovablePropertyRule(),
  new CrossBorderPerformanceRule(),
  new CrossBorderOnboardServiceRule(),
  new CrossBorderPassengerTransportRule(),
  new CrossBorderGoodsTransportRule(),
  new CrossBorderGeneralRule(),

  new ImmovablePropertyRule(),
  new RestaurantRule(),
  new TrainingRule(),
  new AdmissionRule(),
  new EventOrganisationRule(),
  new GoodsTransportRule(),
  new PassengerTransportRule(),
  new OnboardServiceRule(),
  new TelecomRule(),
  new BankingRule(),
  new InsuranceRule(),
  new GovernmentAdvertisementRule(),

  new GeneralDomesticRule(),
];

export function getServicesRules(): ServicesPlaceOfSupplyRuleProvider[] {
  return [...servicesRuleRegistry].sort(
    (a, b) => b.priority - a.priority,
  );
}