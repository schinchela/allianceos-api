import type {
  IndiaGstSourceCorrection,
} from "../contracts/indiaGstSourceCorrection.types.js";

export const GST_09_2025_CTR_SOURCE_CORRECTIONS:
  IndiaGstSourceCorrection[] = [
    {
      correctionId:
        "09-2025-CTR-SCHEDULE-I-226-NOTIFICATION-REFERENCE",
      selector: {
        scheduleCode: "SCHEDULE_I",
        notificationSerialNumber:
          "226",
      },
      expectation: {
        rawClassificationExpression:
          "30 or any Chapter",
        descriptionContains:
          "All Drugs and medicines",
        sourcePage: 10,
      },
      patch: {
        notificationEntryDescription:
          "All Drugs and medicines including their salts and esters and diagnostic test kits; formulations manufactured from bulk drugs [other than those specified at nil at S. No. 113 of notification No. 10/2025-Central Tax (Rate) dated 17th September, 2025]",
        rawSourceText:
          "226. 30 or any Chapter All Drugs and medicines including their salts and esters and diagnostic test kits; formulations manufactured from bulk drugs [other than those specified at nil at S. No. 113 of notification No. 10/2025-Central Tax (Rate) dated 17th September, 2025]",
        extractionMethod:
          "MANUAL_TRANSCRIPTION",
        extractionConfidence:
          "HIGH",
        verificationStatus:
          "MANUALLY_VERIFIED",
        manualReviewRequired: true,
        manualReviewReasons: [
          "Description-driven mixed classification expression requires legal condition review.",
          "Cross-reference to the nil-rate notification must be evaluated during determination.",
        ],
        extractionNotes: [
          "Corrected against the official CBIC PDF, page 10.",
        ],
        metadata: {
          correctedAgainstOfficialPdf:
            true,
          officialPdfPage: 10,
        },
      },
      authority:
        "Central Board of Indirect Taxes and Customs",
      authorityReference:
        "Notification No. 09/2025-Central Tax (Rate), Schedule I, S. No. 226",
      reason:
        "Correct malformed notification number/date text produced by PDF extraction.",
    },
    {
      correctionId:
        "09-2025-CTR-SCHEDULE-I-514-NOTIFICATION-REFERENCE",
      selector: {
        scheduleCode: "SCHEDULE_I",
        notificationSerialNumber:
          "514",
      },
      expectation: {
        rawClassificationExpression:
          "9804",
        descriptionContains:
          "All drugs or medicines",
        sourcePage: 21,
      },
      patch: {
        notificationEntryDescription:
          "All drugs or medicines including their salts and esters and diagnostic test kits and formulations intended for personal use [other than those specified at nil at S. No. 113 of Notification No. 10/2025-Central Tax (Rate) dated 17th September, 2025]",
        rawSourceText:
          "514. 9804 All drugs or medicines including their salts and esters and diagnostic test kits and formulations intended for personal use [other than those specified at nil at S. No. 113 of Notification No. 10/2025-Central Tax (Rate) dated 17th September, 2025]",
        extractionMethod:
          "MANUAL_TRANSCRIPTION",
        extractionConfidence:
          "HIGH",
        verificationStatus:
          "MANUALLY_VERIFIED",
        manualReviewRequired: true,
        manualReviewReasons: [
          "Description contains a statutory nil-rate exclusion that requires determination-layer support.",
        ],
        extractionNotes: [
          "Corrected against the official CBIC PDF, page 21.",
        ],
        metadata: {
          correctedAgainstOfficialPdf:
            true,
          officialPdfPage: 21,
        },
      },
      authority:
        "Central Board of Indirect Taxes and Customs",
      authorityReference:
        "Notification No. 09/2025-Central Tax (Rate), Schedule I, S. No. 514",
      reason:
        "Correct malformed notification number/date text produced by PDF extraction.",
    },
    {
      correctionId:
        "09-2025-CTR-SCHEDULE-I-516-ROW-BOUNDARY",
      selector: {
        scheduleCode: "SCHEDULE_I",
        notificationSerialNumber:
          "516",
      },
      expectation: {
        rawClassificationExpression:
          "Any chapter",
        descriptionContains:
          "Biomass briquettes",
        sourcePage: 21,
      },
      patch: {
        notificationEntryDescription:
          "Biomass briquettes or solid bio fuel pellets",
        rawSourceText:
          "516. Any chapter Biomass briquettes or solid bio fuel pellets",
        sourcePageEnd: null,
        extractionMethod:
          "MANUAL_TRANSCRIPTION",
        extractionConfidence:
          "HIGH",
        verificationStatus:
          "MANUALLY_VERIFIED",
        manualReviewRequired: true,
        manualReviewReasons: [
          "Any Chapter wildcard rule requires explicit description-based legal review.",
        ],
        extractionNotes: [
          "Separated S. No. 516 from the following List 1 material.",
          "List 1 belongs to S. No. 478 and is not part of S. No. 516.",
          "Corrected against the official CBIC PDF, pages 21-22.",
        ],
        metadata: {
          correctedAgainstOfficialPdf:
            true,
          officialPdfPage: 21,
          detachedFollowingList:
            "List 1 [See S. No. 478 of Schedule I]",
        },
      },
      authority:
        "Central Board of Indirect Taxes and Customs",
      authorityReference:
        "Notification No. 09/2025-Central Tax (Rate), Schedule I, S. No. 516",
      reason:
        "Correct a PDF row-boundary error that merged separate List 1 material into S. No. 516.",
    },
  ];
