import type {
  AdjustmentNoteKind,
  OriginalDocumentReference,
} from "../entities/noteAdjustment.types";

export interface NoteAdjustmentSnapshotInput {
  noteKind: AdjustmentNoteKind;
  originalDocument: OriginalDocumentReference;
  reasonCodeId?: string | null;
  taxableAmount: number;
  taxAmount: number;
  grossAmount: number;
  components?: Array<{
    componentCode: "CGST" | "SGST" | "IGST" | "UTGST" | "CESS";
    rate: number;
    amount: number;
  }>;
  metadata?: Record<string, unknown>;
}

export class NoteAdjustmentSnapshotService {
  static create(input: NoteAdjustmentSnapshotInput): string {
    return JSON.stringify({
      schemaVersion: "FINANCE-NOTE-ADJUSTMENT-1.0",
      noteKind: input.noteKind,
      originalDocument: input.originalDocument,
      reasonCodeId: input.reasonCodeId ?? null,
      taxableAmount: input.taxableAmount,
      taxAmount: input.taxAmount,
      grossAmount: input.grossAmount,
      components: input.components ?? [],
      metadata: input.metadata ?? {},
      createdAt: new Date().toISOString(),
    });
  }
}
