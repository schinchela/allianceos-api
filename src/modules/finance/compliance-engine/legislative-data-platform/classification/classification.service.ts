import type {
  ClassificationResolutionRequest,
  ClassificationResolutionResult,
} from "./classification.types";

export class ClassificationService {
  resolve(
    request: ClassificationResolutionRequest,
  ): ClassificationResolutionResult {
    const normalizedCode =
      request.code?.trim() || null;

    if (normalizedCode) {
      return {
        matched: true,
        classificationSystem: request.classificationSystem,
        code: normalizedCode,
        description: request.description ?? null,
        confidence: 100,
        source: "INPUT_CODE",
        explanation:
          "Classification code was supplied directly in the transaction.",
        metadata: {
          countryCode: request.countryCode,
          lawCode: request.lawCode,
          lawVersion: request.lawVersion,
          transactionDate: request.transactionDate ?? null,
        },
      };
    }

    return {
      matched: false,
      classificationSystem: request.classificationSystem,
      code: null,
      description: request.description ?? null,
      confidence: 0,
      source: "UNRESOLVED",
      explanation:
        "No classification code was supplied and no catalogue match was found.",
      metadata: {
        countryCode: request.countryCode,
        lawCode: request.lawCode,
        lawVersion: request.lawVersion,
        transactionDate: request.transactionDate ?? null,
      },
    };
  }
}