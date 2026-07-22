import type {
  IndiaGstRateDeterminationAdapter,
  IndiaGstRateDeterminationRequest,
  IndiaGstRateDeterminationResponse,
} from "./indiaGstRateDetermination.adapter";
import type {
  IndiaGstRateService,
} from "../services/indiaGstRate.service";

export class DefaultIndiaGstRateDeterminationAdapter
  implements IndiaGstRateDeterminationAdapter {
  constructor(
    private readonly service:
      IndiaGstRateService,
  ) {}

  async determine(
    request:
      IndiaGstRateDeterminationRequest,
  ): Promise<IndiaGstRateDeterminationResponse> {
    const determination =
      await this.service.determineRate({
        classificationSystem:
          request.classificationSystem,
        classificationCode:
          request.classificationCode,
        effectiveOn:
          request.effectiveOn,
        ...(request.description
          ? {
              description:
                request.description,
            }
          : {}),
        ...(request.supplyType
          ? {
              supplyType:
                request.supplyType,
            }
          : {}),
        ...(request.reverseCharge !==
        undefined
          ? {
              reverseCharge:
                request.reverseCharge,
            }
          : {}),
        includeWildcardCandidates:
          request
            .includeWildcardCandidates !==
          false,
        ...(request.facts
          ? {
              facts:
                request.facts,
            }
          : {}),
      });

    return {
      requestId:
        request.requestId ?? null,
      sourceModule:
        request.sourceModule ?? null,
      sourceDocumentType:
        request.sourceDocumentType ??
        null,
      sourceDocumentId:
        request.sourceDocumentId ??
        null,
      sourceLineId:
        request.sourceLineId ?? null,
      determination,
    };
  }
}
