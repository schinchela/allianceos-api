export type CoreOwnerType =
  | "ASSOCIATION"
  | "PARTY"
  | "COMPANY"
  | "BRANCH"
  | "EMPLOYEE"
  | "MEMBER"
  | "CUSTOMER"
  | "VENDOR"
  | "PROJECT"
  | "WAREHOUSE"
  | "ASSET";

export type NoteVisibility = "INTERNAL" | "PRIVATE" | "PUBLIC";

export type NoteStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

export interface NoteEntity {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  noteTitle: string | null;
  noteBody: string;
  noteType: string;
  visibility: NoteVisibility;
  pinned: boolean;
  status: NoteStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface NoteRow {
  id: string;
  tenant_id: string;
  owner_type: CoreOwnerType;
  owner_id: string;
  note_title: string | null;
  note_body: string;
  note_type: string;
  visibility: NoteVisibility;
  pinned: number;
  status: NoteStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export function mapNoteRow(row: NoteRow): NoteEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    noteTitle: row.note_title,
    noteBody: row.note_body,
    noteType: row.note_type,
    visibility: row.visibility,
    pinned: row.pinned === 1,
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}