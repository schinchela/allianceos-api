export interface BusinessEvent {
  id: string;

  engine: string;

  type: string;

  documentType: string;

  documentId: string;

  occurredAt: string;

  payload?: Record<string, unknown>;
}