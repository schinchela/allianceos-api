import type {
  IndiaGstNotificationType,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";

export interface NotificationMetadataInput {
  notificationNumber: string;
  notificationDate: string;
  notificationType: IndiaGstNotificationType;
  effectiveFrom: string;
}

export interface ExtractedNotificationMetadata
  extends NotificationMetadataInput {
  detectedReferences: string[];
}

export function extractNotificationMetadata(
  fullText: string,
  input: NotificationMetadataInput,
): ExtractedNotificationMetadata {
  const detectedReferences = [
    ...fullText.matchAll(
      /Notification\s+No\.?\s+[^\n,;]+/giu,
    ),
  ]
    .map((match) => match[0].trim())
    .slice(0, 50);

  return {
    ...input,
    detectedReferences: [
      ...new Set(detectedReferences),
    ],
  };
}
