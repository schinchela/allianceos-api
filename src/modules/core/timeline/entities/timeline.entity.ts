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

export type TimelineStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

export interface TimelineEntity {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  eventType: string;
  eventTitle: string;
  eventDescription: string | null;
  eventDate: string;
  referenceType: string | null;
  referenceId: string | null;
  status: TimelineStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface TimelineRow {
  id: string;
  tenant_id: string;
  owner_type: CoreOwnerType;
  owner_id: string;
  event_type: string;
  event_title: string;
  event_description: string | null;
  event_date: string;
  reference_type: string | null;
  reference_id: string | null;
  status: TimelineStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export function mapTimelineRow(row: TimelineRow): TimelineEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    eventType: row.event_type,
    eventTitle: row.event_title,
    eventDescription: row.event_description,
    eventDate: row.event_date,
    referenceType: row.reference_type,
    referenceId: row.reference_id,
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}