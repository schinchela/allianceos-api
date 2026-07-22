import type {
  IndiaGstCandidateResolution,
  IndiaGstRateCandidate,
  IndiaGstRateDeterminationInput,
} from "../types/indiaGstRate.types";

export interface IndiaGstResolvedCandidate
  extends IndiaGstRateCandidate {
  factResolution: {
    applicability:
      | "APPLIES"
      | "DOES_NOT_APPLY"
      | "UNRESOLVED";
    source:
      | "EXPLICIT_CANDIDATE_RESOLUTION"
      | "STRUCTURED_FACTS"
      | "NONE";
    reasons: string[];
    missingFacts: string[];
  };
}

type GenericFacts =
  Record<string, unknown>;

type DeliveryServiceCategory =
  | "POSTAL_SERVICE"
  | "COURIER_SERVICE"
  | "LOCAL_DELIVERY_SERVICE"
  | "OTHER_DELIVERY_SERVICE";

const DELIVERY_SERVICE_SOURCE_RECORDS =
  new Map<string, DeliveryServiceCategory>([
    [
      "gst2025_15_S12_i",
      "POSTAL_SERVICE",
    ],
    [
      "gst2025_15_S12_ii",
      "COURIER_SERVICE",
    ],
    [
      "gst2025_15_S12_iii",
      "LOCAL_DELIVERY_SERVICE",
    ],
    [
      "gst2025_15_S12_iv",
      "OTHER_DELIVERY_SERVICE",
    ],
  ]);

function explicitResolution(
  input: IndiaGstRateDeterminationInput,
  candidate: IndiaGstRateCandidate,
): IndiaGstCandidateResolution | undefined {
  return input.facts
    ?.candidateResolutions
    ?.find(
      (item) =>
        item.sourceRecordId ===
        candidate.sourceRecordId,
    );
}

function normalizeCategory(
  value: unknown,
): DeliveryServiceCategory | null {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    return null;
  }

  const normalized =
    value
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/gu, "_");

  switch (normalized) {
    case "POSTAL":
    case "POSTAL_SERVICE":
    case "POSTAL_SERVICES":
      return "POSTAL_SERVICE";

    case "COURIER":
    case "COURIER_SERVICE":
    case "COURIER_SERVICES":
      return "COURIER_SERVICE";

    case "LOCAL_DELIVERY":
    case "LOCAL_DELIVERY_SERVICE":
    case "LOCAL_DELIVERY_SERVICES":
      return "LOCAL_DELIVERY_SERVICE";

    case "OTHER_DELIVERY":
    case "OTHER_DELIVERY_SERVICE":
    case "OTHER_DELIVERY_SERVICES":
      return "OTHER_DELIVERY_SERVICE";

    default:
      return null;
  }
}

function readDeliveryServiceCategory(
  input: IndiaGstRateDeterminationInput,
): DeliveryServiceCategory | null {
  const facts =
    (input.facts ?? {}) as GenericFacts;

  const explicitCategory =
    normalizeCategory(
      facts.serviceCategory,
    );

  if (explicitCategory) {
    return explicitCategory;
  }

  if (
    facts.POSTAL_SERVICE === true ||
    facts.postalService === true
  ) {
    return "POSTAL_SERVICE";
  }

  if (
    facts.COURIER_SERVICE === true ||
    facts.courierService === true
  ) {
    return "COURIER_SERVICE";
  }

  if (
    facts.LOCAL_DELIVERY_SERVICE ===
      true ||
    facts.localDeliveryService ===
      true
  ) {
    return "LOCAL_DELIVERY_SERVICE";
  }

  if (
    facts.OTHER_DELIVERY_SERVICE ===
      true ||
    facts.otherDeliveryService ===
      true
  ) {
    return "OTHER_DELIVERY_SERVICE";
  }

  return null;
}

function readBooleanFact(
  input: IndiaGstRateDeterminationInput,
  names: string[],
): boolean | undefined {
  const facts =
    (input.facts ?? {}) as GenericFacts;

  for (const name of names) {
    const value = facts[name];

    if (typeof value === "boolean") {
      return value;
    }
  }

  return undefined;
}

function resolveNotification16InsuranceExemptions(
  input: IndiaGstRateDeterminationInput,
  candidate: IndiaGstRateCandidate,
): IndiaGstResolvedCandidate["factResolution"] | null {
  const supportedSourceRecordIds =
    new Set([
      "gst2025_16_S36C",
      "gst2025_16_S36D",
      "gst2025_16_S36E",
    ]);

  if (
    !supportedSourceRecordIds.has(
      candidate.sourceRecordId,
    )
  ) {
    return null;
  }

  const insuranceTypeLife =
    readBooleanFact(
      input,
      [
        "INSURANCE_TYPE_LIFE",
        "insuranceTypeLife",
      ],
    );

  const insuranceTypeHealth =
    readBooleanFact(
      input,
      [
        "INSURANCE_TYPE_HEALTH",
        "insuranceTypeHealth",
      ],
    );

  const insuredNotGroup =
    readBooleanFact(
      input,
      [
        "INSURED_NOT_GROUP",
        "insuredNotGroup",
      ],
    );

  const reinsuranceOf36COr36D =
    readBooleanFact(
      input,
      [
        "REINSURANCE_OF_36C_OR_36D",
        "reinsuranceOf36COr36D",
      ],
    );

  if (
    candidate.sourceRecordId ===
    "gst2025_16_S36C"
  ) {
    const missingFacts: string[] = [];

    if (
      insuranceTypeLife === undefined
    ) {
      missingFacts.push(
        "facts.INSURANCE_TYPE_LIFE",
      );
    }

    if (
      insuredNotGroup === undefined
    ) {
      missingFacts.push(
        "facts.INSURED_NOT_GROUP",
      );
    }

    if (missingFacts.length > 0) {
      return {
        applicability: "UNRESOLVED",
        source: "STRUCTURED_FACTS",
        reasons: [
          "Notification 16/2025 serial 36C life-insurance exemption facts are incomplete.",
        ],
        missingFacts,
      };
    }

    if (
      insuranceTypeLife !== true ||
      insuredNotGroup !== true
    ) {
      return {
        applicability:
          "DOES_NOT_APPLY",
        source: "STRUCTURED_FACTS",
        reasons: [
          "The supplied insurance facts do not satisfy Notification 16/2025 serial 36C.",
        ],
        missingFacts: [],
      };
    }

    return {
      applicability: "APPLIES",
      source: "STRUCTURED_FACTS",
      reasons: [
        "The supplied facts identify individual/family non-group life insurance covered by Notification 16/2025 serial 36C.",
      ],
      missingFacts: [],
    };
  }

  if (
    candidate.sourceRecordId ===
    "gst2025_16_S36D"
  ) {
    const missingFacts: string[] = [];

    if (
      insuranceTypeHealth ===
      undefined
    ) {
      missingFacts.push(
        "facts.INSURANCE_TYPE_HEALTH",
      );
    }

    if (
      insuredNotGroup === undefined
    ) {
      missingFacts.push(
        "facts.INSURED_NOT_GROUP",
      );
    }

    if (missingFacts.length > 0) {
      return {
        applicability: "UNRESOLVED",
        source: "STRUCTURED_FACTS",
        reasons: [
          "Notification 16/2025 serial 36D health-insurance exemption facts are incomplete.",
        ],
        missingFacts,
      };
    }

    if (
      insuranceTypeHealth !== true ||
      insuredNotGroup !== true
    ) {
      return {
        applicability:
          "DOES_NOT_APPLY",
        source: "STRUCTURED_FACTS",
        reasons: [
          "The supplied insurance facts do not satisfy Notification 16/2025 serial 36D.",
        ],
        missingFacts: [],
      };
    }

    return {
      applicability: "APPLIES",
      source: "STRUCTURED_FACTS",
      reasons: [
        "The supplied facts identify individual/family non-group health insurance covered by Notification 16/2025 serial 36D.",
      ],
      missingFacts: [],
    };
  }

  if (
    reinsuranceOf36COr36D ===
    undefined
  ) {
    return {
      applicability: "UNRESOLVED",
      source: "STRUCTURED_FACTS",
      reasons: [
        "Notification 16/2025 serial 36E reinsurance facts are incomplete.",
      ],
      missingFacts: [
        "facts.REINSURANCE_OF_36C_OR_36D",
      ],
    };
  }

  if (
    reinsuranceOf36COr36D !== true
  ) {
    return {
      applicability:
        "DOES_NOT_APPLY",
      source: "STRUCTURED_FACTS",
      reasons: [
        "The supplied service is not reinsurance of services covered by serial 36C or 36D.",
      ],
      missingFacts: [],
    };
  }

  return {
    applicability: "APPLIES",
    source: "STRUCTURED_FACTS",
    reasons: [
      "The supplied facts identify reinsurance of services covered by Notification 16/2025 serial 36C or 36D.",
    ],
    missingFacts: [],
  };
}

function resolveNotification17LocalDeliveryEco(
  input: IndiaGstRateDeterminationInput,
  candidate: IndiaGstRateCandidate,
): IndiaGstResolvedCandidate["factResolution"] | null {
  if (
    candidate.sourceRecordId !==
    "gst2025_17_LOCAL_DELIVERY_ECO"
  ) {
    return null;
  }

  const serviceCategory =
    readDeliveryServiceCategory(input);

  const suppliedThroughEco =
    readBooleanFact(
      input,
      [
        "SUPPLIED_BY_OR_THROUGH_ECO",
        "suppliedByOrThroughEco",
      ],
    );

  const supplierLiableForRegistration =
    readBooleanFact(
      input,
      [
        "UNDERLYING_SUPPLIER_LIABLE_FOR_SECTION_22_1_REGISTRATION",
        "underlyingSupplierLiableForSection221Registration",
      ],
    );

  const missingFacts: string[] = [];

  if (!serviceCategory) {
    missingFacts.push(
      "facts.serviceCategory",
    );
  }

  if (
    suppliedThroughEco === undefined
  ) {
    missingFacts.push(
      "facts.SUPPLIED_BY_OR_THROUGH_ECO",
    );
  }

  if (
    supplierLiableForRegistration ===
    undefined
  ) {
    missingFacts.push(
      "facts.UNDERLYING_SUPPLIER_LIABLE_FOR_SECTION_22_1_REGISTRATION",
    );
  }

  if (missingFacts.length > 0) {
    return {
      applicability: "UNRESOLVED",
      source: "STRUCTURED_FACTS",
      reasons: [
        "Notification 17/2025 section 9(5) applicability facts are incomplete.",
      ],
      missingFacts,
    };
  }

  if (
    serviceCategory !==
    "LOCAL_DELIVERY_SERVICE"
  ) {
    return {
      applicability:
        "DOES_NOT_APPLY",
      source: "STRUCTURED_FACTS",
      reasons: [
        "Notification 17/2025 section 9(5) applies only to the configured local-delivery service category.",
      ],
      missingFacts: [],
    };
  }

  if (suppliedThroughEco !== true) {
    return {
      applicability:
        "DOES_NOT_APPLY",
      source: "STRUCTURED_FACTS",
      reasons: [
        "The local-delivery service was not supplied by or through an electronic commerce operator.",
      ],
      missingFacts: [],
    };
  }

  if (
    supplierLiableForRegistration !==
    false
  ) {
    return {
      applicability:
        "DOES_NOT_APPLY",
      source: "STRUCTURED_FACTS",
      reasons: [
        "The underlying supplier is liable for registration under section 22(1), so the configured section 9(5) entry does not apply.",
      ],
      missingFacts: [],
    };
  }

  return {
    applicability: "APPLIES",
    source: "STRUCTURED_FACTS",
    reasons: [
      "Local-delivery service supplied through an electronic commerce operator by an underlying supplier not liable for section 22(1) registration.",
    ],
    missingFacts: [],
  };
}

function resolveNotification15Serial12(
  input: IndiaGstRateDeterminationInput,
  candidate: IndiaGstRateCandidate,
): IndiaGstResolvedCandidate["factResolution"] | null {
  const expectedCategory =
    DELIVERY_SERVICE_SOURCE_RECORDS.get(
      candidate.sourceRecordId,
    );

  if (!expectedCategory) {
    return null;
  }

  const actualCategory =
    readDeliveryServiceCategory(input);

  const suppliedThroughEco =
    readBooleanFact(
      input,
      [
        "SUPPLIED_BY_OR_THROUGH_ECO",
        "suppliedByOrThroughEco",
      ],
    );

  const supplierLiableForRegistration =
    readBooleanFact(
      input,
      [
        "UNDERLYING_SUPPLIER_LIABLE_FOR_SECTION_22_1_REGISTRATION",
        "underlyingSupplierLiableForSection221Registration",
      ],
    );

  if (
    expectedCategory ===
      "LOCAL_DELIVERY_SERVICE" &&
    actualCategory ===
      "LOCAL_DELIVERY_SERVICE" &&
    suppliedThroughEco === true &&
    supplierLiableForRegistration ===
      false
  ) {
    return {
      applicability:
        "DOES_NOT_APPLY",
      source: "STRUCTURED_FACTS",
      reasons: [
        "The local-delivery transaction is governed by the configured Notification 17/2025 section 9(5) ECO liability entry.",
      ],
      missingFacts: [],
    };
  }

  if (!actualCategory) {
    return {
      applicability: "UNRESOLVED",
      source: "STRUCTURED_FACTS",
      reasons: [
        "Notification 15/2025 serial 12 contains multiple delivery-service entries under SAC 9968.",
      ],
      missingFacts: [
        "facts.serviceCategory",
      ],
    };
  }

  if (
    actualCategory !== expectedCategory
  ) {
    return {
      applicability:
        "DOES_NOT_APPLY",
      source: "STRUCTURED_FACTS",
      reasons: [
        `The supplied delivery-service category is ${actualCategory}, not ${expectedCategory}.`,
      ],
      missingFacts: [],
    };
  }

  return {
    applicability: "APPLIES",
    source: "STRUCTURED_FACTS",
    reasons: [
      `The supplied delivery-service category matches ${expectedCategory}.`,
    ],
    missingFacts: [],
  };
}

function resolveHeading3004(
  input: IndiaGstRateDeterminationInput,
  candidate: IndiaGstRateCandidate,
): IndiaGstResolvedCandidate["factResolution"] | null {
  if (
    candidate.classificationCode !==
      "3004" ||
    candidate
      .notificationSerialNumber !==
      "234"
  ) {
    return null;
  }

  const facts =
    input.facts?.medicine;

  const missingFacts: string[] = [];

  if (
    facts
      ?.therapeuticOrProphylacticUse ===
    undefined
  ) {
    missingFacts.push(
      "facts.medicine.therapeuticOrProphylacticUse",
    );
  }

  if (
    facts?.putUpInMeasuredDoses ===
      undefined &&
    facts?.putUpForRetailSale ===
      undefined
  ) {
    missingFacts.push(
      "facts.medicine.putUpInMeasuredDoses or facts.medicine.putUpForRetailSale",
    );
  }

  if (
    facts?.heading3002 === undefined
  ) {
    missingFacts.push(
      "facts.medicine.heading3002",
    );
  }

  if (
    facts?.heading3005 === undefined
  ) {
    missingFacts.push(
      "facts.medicine.heading3005",
    );
  }

  if (
    facts?.heading3006 === undefined
  ) {
    missingFacts.push(
      "facts.medicine.heading3006",
    );
  }

  if (
    missingFacts.length > 0
  ) {
    return {
      applicability: "UNRESOLVED",
      source: "STRUCTURED_FACTS",
      reasons: [
        "Heading 3004 statutory conditions are incomplete.",
      ],
      missingFacts,
    };
  }

  if (
    facts?.heading3002 === true ||
    facts?.heading3005 === true ||
    facts?.heading3006 === true
  ) {
    return {
      applicability:
        "DOES_NOT_APPLY",
      source: "STRUCTURED_FACTS",
      reasons: [
        "The goods fall under an expressly excluded heading.",
      ],
      missingFacts: [],
    };
  }

  if (
    facts
      ?.therapeuticOrProphylacticUse !==
    true
  ) {
    return {
      applicability:
        "DOES_NOT_APPLY",
      source: "STRUCTURED_FACTS",
      reasons: [
        "The goods are not for therapeutic or prophylactic use.",
      ],
      missingFacts: [],
    };
  }

  if (
    facts?.putUpInMeasuredDoses !==
      true &&
    facts?.putUpForRetailSale !==
      true
  ) {
    return {
      applicability:
        "DOES_NOT_APPLY",
      source: "STRUCTURED_FACTS",
      reasons: [
        "The goods are neither in measured doses nor packed for retail sale.",
      ],
      missingFacts: [],
    };
  }

  return {
    applicability: "APPLIES",
    source: "STRUCTURED_FACTS",
    reasons: [
      "The supplied medicine facts satisfy the Heading 3004 conditions.",
    ],
    missingFacts: [],
  };
}

function resolveSerial226(
  input: IndiaGstRateDeterminationInput,
  candidate: IndiaGstRateCandidate,
): IndiaGstResolvedCandidate["factResolution"] | null {
  if (
    candidate
      .notificationSerialNumber !==
    "226"
  ) {
    return null;
  }

  const covered =
    input.facts
      ?.medicine
      ?.coveredByNilRateSerial113;

  if (covered === undefined) {
    return {
      applicability: "UNRESOLVED",
      source: "STRUCTURED_FACTS",
      reasons: [
        "The cross-reference to nil-rate serial 113 has not been resolved.",
      ],
      missingFacts: [
        "facts.medicine.coveredByNilRateSerial113",
      ],
    };
  }

  return covered
    ? {
        applicability:
          "DOES_NOT_APPLY",
        source: "STRUCTURED_FACTS",
        reasons: [
          "The goods are covered by nil-rate serial 113 and are excluded from this taxable entry.",
        ],
        missingFacts: [],
      }
    : {
        applicability: "APPLIES",
        source: "STRUCTURED_FACTS",
        reasons: [
          "The goods are not covered by nil-rate serial 113.",
        ],
        missingFacts: [],
      };
}

export function resolveIndiaGstCandidateFacts(
  input: IndiaGstRateDeterminationInput,
  candidate: IndiaGstRateCandidate,
): IndiaGstResolvedCandidate {
  const explicit =
    explicitResolution(
      input,
      candidate,
    );

  if (explicit) {
    return {
      ...candidate,
      unresolvedConditions: false,
      unresolvedConditionReasons: [],
      factResolution: {
        applicability:
          explicit.applicability,
        source:
          "EXPLICIT_CANDIDATE_RESOLUTION",
        reasons: [
          explicit.reason,
        ],
        missingFacts: [],
      },
    };
  }

  const structured =
    resolveNotification16InsuranceExemptions(
      input,
      candidate,
    ) ??
    resolveNotification17LocalDeliveryEco(
      input,
      candidate,
    ) ??
    resolveNotification15Serial12(
      input,
      candidate,
    ) ??
    resolveHeading3004(
      input,
      candidate,
    ) ??
    resolveSerial226(
      input,
      candidate,
    );

  if (structured) {
    return {
      ...candidate,
      unresolvedConditions:
        structured.applicability ===
        "UNRESOLVED",
      unresolvedConditionReasons:
        structured.applicability ===
        "UNRESOLVED"
          ? structured.reasons
          : [],
      factResolution:
        structured,
    };
  }

  return {
    ...candidate,
    factResolution: {
      applicability:
        candidate.unresolvedConditions
          ? "UNRESOLVED"
          : "APPLIES",
      source: "NONE",
      reasons:
        candidate
          .unresolvedConditionReasons,
      missingFacts: [],
    },
  };
}

export function resolveIndiaGstCandidates(
  input: IndiaGstRateDeterminationInput,
  candidates: IndiaGstRateCandidate[],
): IndiaGstResolvedCandidate[] {
  return candidates.map(
    (candidate) =>
      resolveIndiaGstCandidateFacts(
        input,
        candidate,
      ),
  );
}


function factApplicabilityRank(
  candidate: IndiaGstResolvedCandidate,
): number {
  switch (
    candidate.factResolution
      ?.applicability
  ) {
    case "APPLIES":
      return 3;

    case "UNRESOLVED":
      return 2;

    case "DOES_NOT_APPLY":
      return 1;

    default:
      return 0;
  }
}

/**
 * Preserve legal-match ranking while preferring a candidate that is already
 * known to apply over another candidate at the same legal-match rank whose
 * conditions remain unresolved.
 */
export function orderIndiaGstResolvedCandidates(
  candidates:
    IndiaGstResolvedCandidate[],
): IndiaGstResolvedCandidate[] {
  return [...candidates].sort(
    (left, right) => {
      if (
        left.matchRank !==
        right.matchRank
      ) {
        return (
          right.matchRank -
          left.matchRank
        );
      }

      const applicabilityDifference =
        factApplicabilityRank(right) -
        factApplicabilityRank(left);

      if (
        applicabilityDifference !== 0
      ) {
        return applicabilityDifference;
      }

      return (
        left.recordSequence -
        right.recordSequence
      );
    },
  );
}
