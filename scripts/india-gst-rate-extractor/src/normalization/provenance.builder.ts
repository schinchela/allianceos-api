import type {
  IndiaGstNormalizedRecordMetadata,
} from "../contracts/indiaGstNormalizedImportRecord.types.js";
import type {
  IndiaGstStatutorySourceRecord,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";

export function buildNormalizedProvenance(
  source: IndiaGstStatutorySourceRecord,
  canonicalSourceFile: string,
  canonicalSourceRecordIndex: number,
  expansionIndex: number,
  expansionCount: number,
): IndiaGstNormalizedRecordMetadata {
  return {
    sourceRecordId: source.sourceRecordId,
    sourceFile:
      source.sourceDocument.sourceFile,
    sourceFileChecksumSha256:
      source.sourceDocument
        .sourceFileChecksumSha256,
    sourcePage:
      source.sourceDocument.sourcePage,
    ...(source.sourceDocument.sourcePageEnd
      ? {
          sourcePageEnd:
            source.sourceDocument
              .sourcePageEnd,
        }
      : {}),
    ...(source.sourceDocument.sourceTable
      ? {
          sourceTable:
            source.sourceDocument
              .sourceTable,
        }
      : {}),
    ...(source.sourceDocument
      .sourceRowSequence
      ? {
          sourceRowSequence:
            source.sourceDocument
              .sourceRowSequence,
        }
      : {}),
    sourceAuthority:
      source.sourceDocument.sourceAuthority,
    sourceTier:
      source.sourceDocument.sourceTier,
    verificationStatus:
      source.sourceDocument
        .verificationStatus,
    notificationType:
      source.notification.notificationType,
    statutoryLayer:
      source.statutoryLayer,
    rawClassificationExpression:
      source.classificationExpression
        .rawClassificationExpression,
    normalizedClassificationCodes:
      source.classificationExpression
        .normalizedClassificationCodes,
    includedCodes:
      source.classificationExpression
        .includedCodes,
    excludedCodes:
      source.classificationExpression
        .excludedCodes,
    ...(source.classificationExpression
      .descriptionRestriction !== undefined
      ? {
          descriptionRestriction:
            source.classificationExpression
              .descriptionRestriction,
        }
      : {}),
    ...(source.classificationExpression
      .unresolvedExpressionParts !== undefined
      ? {
          unresolvedExpressionParts:
            source.classificationExpression
              .unresolvedExpressionParts,
        }
      : {}),
    extractionMethod:
      source.extraction.extractionMethod,
    extractionConfidence:
      source.extraction
        .extractionConfidence,
    extractorVersion:
      source.extraction.extractorVersion,
    manualReviewRequired:
      source.extraction
        .manualReviewRequired,
    manualReviewReasons:
      source.extraction
        .manualReviewReasons,
    automaticActivationAllowed:
      !source.extraction
        .manualReviewRequired &&
      source.legalConditions
        .machineResolvable,
    ...(source.extraction.extractionNotes !==
    undefined
      ? {
          extractionNotes:
            source.extraction.extractionNotes,
        }
      : {}),
    expansionIndex,
    expansionCount,
    canonicalSourceFile,
    canonicalSourceRecordIndex,
    ...(source.sourceDocument.sourceUrl
      ? {
          sourceUrl:
            source.sourceDocument.sourceUrl,
        }
      : {}),
    ...(source.sourceDocument.retrievedAt
      ? {
          retrievedAt:
            source.sourceDocument
              .retrievedAt,
        }
      : {}),
    ...(source.notification
      .corrigendumReferences !== undefined
      ? {
          corrigendumReferences:
            source.notification
              .corrigendumReferences,
        }
      : {}),
    ...(source.notification
      .supersedesReferences !== undefined
      ? {
          supersedesReferences:
            source.notification
              .supersedesReferences,
        }
      : {}),
    ...(source.notification
      .amendmentReferences !== undefined
      ? {
          amendmentReferences:
            source.notification
              .amendmentReferences,
        }
      : {}),
  };
}
