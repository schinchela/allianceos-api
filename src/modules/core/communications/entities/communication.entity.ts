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

export type CommunicationDirection = "INBOUND" | "OUTBOUND";

export type CommunicationType =
  | "EMAIL"
  | "SMS"
  | "PHONE"
  | "WHATSAPP"
  | "LETTER"
  | "MEETING"
  | "OTHER";

export type CommunicationStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "ARCHIVED";

export interface CommunicationEntity {
  id: string;
  tenantId: string;

  ownerType: CoreOwnerType;
  ownerId: string;

  communicationType: CommunicationType;
  subject: string | null;

  direction: CommunicationDirection;

  senderName: string | null;
  senderEmail: string | null;
  senderPhone: string | null;

  recipientName: string | null;
  recipientEmail: string | null;
  recipientPhone: string | null;

  communicationDate: string;

  referenceType: string | null;
  referenceId: string | null;

  remarks: string | null;

  status: CommunicationStatus;

  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface CommunicationRow {
  id: string;
  tenant_id: string;

  owner_type: CoreOwnerType;
  owner_id: string;

  communication_type: CommunicationType;
  subject: string | null;

  direction: CommunicationDirection;

  sender_name: string | null;
  sender_email: string | null;
  sender_phone: string | null;

  recipient_name: string | null;
  recipient_email: string |null;
  recipient_phone: string | null;

  communication_date: string;

  reference_type: string | null;
  reference_id: string | null;

  remarks: string | null;

  status: CommunicationStatus;

  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export function mapCommunicationRow(
  row: CommunicationRow,
): CommunicationEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,

    ownerType: row.owner_type,
    ownerId: row.owner_id,

    communicationType: row.communication_type,
    subject: row.subject,

    direction: row.direction,

    senderName: row.sender_name,
    senderEmail: row.sender_email,
    senderPhone: row.sender_phone,

    recipientName: row.recipient_name,
    recipientEmail: row.recipient_email,
    recipientPhone: row.recipient_phone,

    communicationDate: row.communication_date,

    referenceType: row.reference_type,
    referenceId: row.reference_id,

    remarks: row.remarks,

    status: row.status,

    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}