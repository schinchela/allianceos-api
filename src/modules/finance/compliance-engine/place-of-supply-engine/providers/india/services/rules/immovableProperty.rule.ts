import type {
  PlaceOfSupplyContext,
  TaxType,
} from "../../../../entities";

import {
  determineDomesticTaxTypes,
  determineInterState,
  determineIntraState,
} from "../shared/helpers";

import type {
  DecisionTraceStep,
  ServicesPlaceOfSupplyRuleProvider,
  ServicesRuleDecision,
} from "../shared/types";

export class ImmovablePropertyRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "IMMOVABLE_PROPERTY" as const;

  readonly priority = 950;

  applies(context: PlaceOfSupplyContext): boolean {
    if (context.supplyType !== "SERVICES") {
      return false;
    }

    const category =
      (context as PlaceOfSupplyContext & {
        serviceCategory?: string | null;
      }).serviceCategory ?? null;

    if (!category) {
      return false;
    }

    return [
      "ARCHITECT",
      "INTERIOR_DECORATOR",
      "SURVEYOR",
      "ENGINEER",
      "ESTATE_AGENT",
      "PROPERTY_MANAGEMENT",
      "HOTEL",
      "INN",
      "GUEST_HOUSE",
      "CLUB",
      "CAMPSITE",
      "HOUSE_BOAT",
      "LODGING",
      "ACCOMMODATION",
      "LEASE",
      "LICENSE",
      "RENT",
      "PROPERTY_RIGHT",
      "IMMOVABLE_PROPERTY",
    ].includes(category);
  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {

    const property =
      context.immovablePropertyLocation;

      this.validatePropertyLocation(context);

    if (!property) {
      throw new Error(
        "Immovable property location is required for Section 12(3).",
      );
    }

    const supplierState =
      context.supplier.stateCode;

    const placeState =
      property.stateCode ?? null;

    const placeCountry =
      property.countryCode;

    const intraState =
      determineIntraState(
        supplierState,
        placeState,
        context.supplier.countryCode,
        placeCountry,
      );

    const interState =
      determineInterState(
        intraState,
      );

    const taxTypes =
      determineDomesticTaxTypes(
        interState,
      );

    const trace: DecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "IMMOVABLE_PROPERTY_SERVICE",
        message:
          "Service relates directly to immovable property.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_12_3",
        message:
          "Applied IGST Act Section 12(3).",
      },
      {
        step: 3,
        type: "FACT",
        code: "PROPERTY_LOCATION",
        message:
          `Property located in ${placeCountry}${
            placeState
              ? `-${placeState}`
              : ""
          }.`,
      },
    ];

    const explanation =
      this.buildExplanation(
        context,
      );

    return {
      matched: true,

      ruleCode: this.ruleCode,

      placeOfSupplyState:
        placeState,

      placeOfSupplyCountry:
        placeCountry,

      intraState,

      interState,

      taxTypes,

      explanation,

      trace: [...trace,...this.buildAdditionalTrace(context),],

      sectionReference:
        "IGST Act, Section 12(3)",

      notificationReference:
        null,

      reverseCharge: false,

      zeroRated: false,

      exportSupply: false,

      importSupply: false,

      sezSupply:
        context.isSezSupply,
    };
  }
    private buildExplanation(
    context: PlaceOfSupplyContext,
  ): string {
    const category = this.getServiceCategory(context);

    if (this.isAccommodationService(category)) {
      return (
        "Service is accommodation by hotel, inn, guest house, club, campsite, house boat, lodging house, or similar establishment. " +
        "Under IGST Act Section 12(3), the place of supply is the location of the immovable property."
      );
    }

    if (this.isPropertyProfessionalService(category)) {
      return (
        "Service is supplied by a professional directly connected with immovable property, such as architect, interior decorator, surveyor, engineer, estate agent, or property manager. " +
        "Under IGST Act Section 12(3), the place of supply is the location of the immovable property."
      );
    }

    if (this.isPropertyRightsService(category)) {
      return (
        "Service relates to grant of rights to use, lease, license, renting, or enjoyment of immovable property. " +
        "Under IGST Act Section 12(3), the place of supply is the location of the immovable property."
      );
    }

    return (
      "Service is directly related to immovable property. " +
      "Under IGST Act Section 12(3), the place of supply is the location of the immovable property."
    );
  }

  private getServiceCategory(
    context: PlaceOfSupplyContext,
  ): string | null {
    return (
      (context as PlaceOfSupplyContext & {
        serviceCategory?: string | null;
      }).serviceCategory ?? null
    );
  }

  private isAccommodationService(
    category: string | null,
  ): boolean {
    return [
      "HOTEL",
      "INN",
      "GUEST_HOUSE",
      "CLUB",
      "CAMPSITE",
      "HOUSE_BOAT",
      "LODGING",
      "ACCOMMODATION",
    ].includes(category ?? "");
  }

  private isPropertyProfessionalService(
    category: string | null,
  ): boolean {
    return [
      "ARCHITECT",
      "INTERIOR_DECORATOR",
      "SURVEYOR",
      "ENGINEER",
      "ESTATE_AGENT",
      "PROPERTY_MANAGEMENT",
    ].includes(category ?? "");
  }

  private isPropertyRightsService(
    category: string | null,
  ): boolean {
    return [
      "LEASE",
      "LICENSE",
      "RENT",
      "PROPERTY_RIGHT",
    ].includes(category ?? "");
  }
    private validatePropertyLocation(
    context: PlaceOfSupplyContext,
  ): void {
    if (!context.immovablePropertyLocation) {
      throw new Error(
        "Immovable property location is mandatory for Section 12(3).",
      );
    }

    if (!context.immovablePropertyLocation.countryCode) {
      throw new Error(
        "Property country is mandatory for Section 12(3).",
      );
    }
  }

  private isPropertyOutsideIndia(
    context: PlaceOfSupplyContext,
  ): boolean {
    return (
      context.immovablePropertyLocation?.countryCode !== "IN"
    );
  }

  private isCommercialProperty(
    context: PlaceOfSupplyContext,
  ): boolean {
    return this.getMetadataString(
      context,
      "propertyType",
    ) === "COMMERCIAL";
  }

  private isResidentialProperty(
    context: PlaceOfSupplyContext,
  ): boolean {
    return this.getMetadataString(
      context,
      "propertyType",
    ) === "RESIDENTIAL";
  }

  private getMetadata(
    context: PlaceOfSupplyContext,
  ): Record<string, unknown> {
    return (
      (context as PlaceOfSupplyContext & {
        metadata?: Record<string, unknown>;
      }).metadata ?? {}
    );
  }

  private getMetadataString(
    context: PlaceOfSupplyContext,
    key: string,
  ): string | null {
    const value = this.getMetadata(context)[key];

    return typeof value === "string" && value.trim()
      ? value
      : null;
  }

  private buildAdditionalTrace(
    context: PlaceOfSupplyContext,
  ): DecisionTraceStep[] {

    const trace: DecisionTraceStep[] = [];

    if (context.isSezSupply) {
      trace.push({
        step: 4,
        type: "FACT",
        code: "SEZ_PROPERTY",
        message:
          "Property/service relates to SEZ.",
      });
    }

    if (this.isCommercialProperty(context)) {
      trace.push({
        step: 5,
        type: "FACT",
        code: "COMMERCIAL_PROPERTY",
        message:
          "Commercial immovable property identified.",
      });
    }

    if (this.isResidentialProperty(context)) {
      trace.push({
        step: 5,
        type: "FACT",
        code: "RESIDENTIAL_PROPERTY",
        message:
          "Residential immovable property identified.",
      });
    }

    if (this.isPropertyOutsideIndia(context)) {
      trace.push({
        step: 6,
        type: "WARNING",
        code: "PROPERTY_OUTSIDE_INDIA",
        message:
          "Immovable property is located outside India. Verify applicability of Section 13 where appropriate.",
      });
    }

    return trace;
  }
}