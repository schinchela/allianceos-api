import type {
  IndiaGstRateDeterminationAdapter,
  IndiaGstRateDeterminationRequest,
} from "../../india-gst-rate-engine/adapters/indiaGstRateDetermination.adapter";
import type {
  IndiaGstRateCandidate,
  IndiaGstProvisionalRate,
} from "../../india-gst-rate-engine/types/indiaGstRate.types";
import type {
  TaxDeterminationProvider,
} from "../contracts/taxDetermination.provider";
import type {
  TaxDeterminationCandidate,
  TaxDeterminationRequest,
  TaxDeterminationResult,
} from "../contracts/taxDetermination.types";

export class IndiaGstTaxDeterminationProvider
  implements TaxDeterminationProvider {
  readonly providerCode =
    "INDIA_GST";
  readonly jurisdictionCode =
    "IN";
  readonly taxRegimeCode =
    "GST";

  constructor(
    private readonly adapter:
      IndiaGstRateDeterminationAdapter,
  ) {}

  supports(
    request: TaxDeterminationRequest,
  ): boolean {
    return (
      request.jurisdictionCode
        .trim()
        .toUpperCase() === "IN" &&
      request.taxRegimeCode
        .trim()
        .toUpperCase() === "GST" &&
      ["HSN", "SAC"].includes(
        request.classificationSystem
          .trim()
          .toUpperCase(),
      )
    );
  }

  async determine(
    request: TaxDeterminationRequest,
  ): Promise<TaxDeterminationResult> {
    const gstRequest:
      IndiaGstRateDeterminationRequest = {
      requestId: request.requestId,
      sourceModule:
        request.sourceModule,
      sourceDocumentType:
        request.sourceDocumentType,
      sourceDocumentId:
        request.sourceDocumentId,
      sourceLineId:
        request.sourceLineId,
      classificationSystem:
        request.classificationSystem
          .trim()
          .toUpperCase() as
          | "HSN"
          | "SAC",
      classificationCode:
        request.classificationCode,
      description:
        request.description,
      effectiveOn:
        request.effectiveOn,
      supplyType:
        mapSupplyType(
          request.supplyType,
        ),
      reverseCharge:
        request.reverseCharge,
      facts:
        request.facts as
          | IndiaGstRateDeterminationRequest["facts"]
          | undefined,
    };

    const response =
      await this.adapter.determine(
        gstRequest,
      );
    const determination =
      response.determination;
    const selected =
      determination.selected
        ? mapSelected(
            determination.selected,
          )
        : null;
    const provisional =
      determination.provisionalRate
        ? mapProvisional(
            determination
              .provisionalRate,
          )
        : null;

    return {
      status:
        determination.status ===
          "DETERMINED"
          ? "DETERMINED"
          : determination.status,
      requestId:
        response.requestId,
      sourceModule:
        response.sourceModule,
      sourceDocumentType:
        response.sourceDocumentType,
      sourceDocumentId:
        response.sourceDocumentId,
      sourceLineId:
        response.sourceLineId,
      jurisdictionCode: "IN",
      taxRegimeCode: "GST",
      effectiveOn:
        determination.effectiveOn,
      selected,
      provisional,
      candidates:
        determination.candidates.map(
          mapSelected,
        ),
      warnings:
        determination.warnings,
      missingFacts:
        determination.missingFacts,
      explanation:
        determination.explanation,
    };
  }
}

function mapSupplyType(
  value:
    | TaxDeterminationRequest["supplyType"]
    | undefined,
):
  | "INTRA_STATE"
  | "INTER_STATE"
  | "UNION_TERRITORY"
  | undefined {
  if (
    value === "INTRA_STATE" ||
    value === "INTER_STATE" ||
    value === "UNION_TERRITORY"
  ) {
    return value;
  }

  return undefined;
}

function mapSelected(
  candidate:
    IndiaGstRateCandidate,
): TaxDeterminationCandidate {
  return {
    classificationCode:
      candidate.classificationCode,
    description:
      candidate
        .notificationEntryDescription,
    rateBreakup: {
      totalRate:
        candidate.totalGstRate,
      components: [
        {
          componentCode: "CGST",
          rate: candidate.cgstRate,
        },
        {
          componentCode: "SGST",
          rate: candidate.sgstRate,
        },
        {
          componentCode: "IGST",
          rate: candidate.igstRate,
        },
        {
          componentCode: "UTGST",
          rate: candidate.utgstRate,
        },
      ],
      cessRate:
        candidate.cessRate,
      cessAmount:
        candidate.cessAmount,
    },
    provenance: {
      providerCode:
        "INDIA_GST",
      activationId:
        candidate.activationId,
      notificationNumber:
        candidate.notificationNumber,
      notificationDate:
        candidate.notificationDate,
      notificationSerialNumber:
        candidate
          .notificationSerialNumber,
      scheduleCode:
        candidate.scheduleCode,
      scheduleName:
        candidate.scheduleName,
      sourceRecordId:
        candidate.sourceRecordId,
      effectiveFrom:
        candidate.effectiveFrom,
      effectiveTo:
        candidate.effectiveTo,
    },
    provisional: false,
    unresolvedReasons:
      candidate
        .unresolvedConditionReasons,
  };
}

function mapProvisional(
  candidate:
    IndiaGstProvisionalRate,
): TaxDeterminationCandidate {
  return {
    classificationCode:
      candidate.classificationCode,
    description:
      candidate
        .notificationEntryDescription,
    rateBreakup: {
      totalRate:
        candidate.totalGstRate,
      components: [
        {
          componentCode: "CGST",
          rate: candidate.cgstRate,
        },
        {
          componentCode: "SGST",
          rate: candidate.sgstRate,
        },
        {
          componentCode: "IGST",
          rate: candidate.igstRate,
        },
        {
          componentCode: "UTGST",
          rate: candidate.utgstRate,
        },
      ],
      cessRate:
        candidate.cessRate,
      cessAmount:
        candidate.cessAmount,
    },
    provenance: {
      providerCode:
        "INDIA_GST",
      notificationNumber:
        candidate.notificationNumber,
      notificationDate:
        candidate.notificationDate,
      notificationSerialNumber:
        candidate
          .notificationSerialNumber,
      scheduleCode:
        candidate.scheduleCode,
      scheduleName:
        candidate.scheduleName,
      sourceRecordId:
        candidate.sourceRecordId,
      effectiveFrom:
        candidate.effectiveFrom,
      effectiveTo:
        candidate.effectiveTo,
    },
    provisional: true,
    confidence:
      candidate.confidence,
    unresolvedReasons:
      candidate
        .unresolvedConditionReasons,
  };
}
